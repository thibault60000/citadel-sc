'use client'

import { useSyncExternalStore } from 'react'
import { currentLang } from '@/i18n/runtime'
import { track } from '@/lib/analytics/client'
import { partOf, splitOf, type Bays, type BuildData, type Picks } from './build'
import { readQuery, shareQuery } from './build-link'
import { themePicks, type GunKind, type ThemeKey } from './build-themes'
import type { PartView } from './upgrades'

// the build shown on a ship page, from its « Changer » window or a recommended build, shared by three blocks (the
// cards, the power panel and the window). The URL holds it (the share link of lib/ships/build-link.ts), so a copied link
// or a « Ma flotte » build opens the very same ship

export interface ShipBuild {
  // every slot of the ship and what fits it, asked on the first swap (/api/<lang>/build/<slug>)
  d: BuildData | null
  // slot index -> part slug, where it differs from the stock one
  picks: Picks
  theme: ThemeKey | null
  weapon: GunKind | null
  // parts the build does not hold (mining and salvage heads, a slot only the window has), keyed by the window's slot
  // id; shown on the page, left out of the link
  extra: Record<string, PartView>
  // turrets added where the ship leaves the factory without one, and their guns (in the link too)
  bays: Bays
  // set when opened from « Ma flotte » (?f=), the fleet ship the build is saved to
  fleetId: string | null
}

const EMPTY: ShipBuild = { d: null, picks: {}, theme: null, weapon: null, extra: {}, bays: {}, fleetId: null }
const bySlug = new Map<string, ShipBuild>()
const listeners = new Set<() => void>()
// the share link's own keys, the rest of the address is left alone
const KEYS = ['p', 't', 'w', 'b', 'm', 'f']

function update(slug: string, next: (b: ShipBuild) => ShipBuild) {
  const b = next(bySlug.get(slug) ?? EMPTY)
  bySlug.set(slug, b)
  for (const l of listeners) l()
  if (!b.d) return
  const q = new URLSearchParams(window.location.search)
  for (const k of KEYS) q.delete(k)
  const mine = [shareQuery(b.d, b.picks, b.theme, b.weapon, b.bays), b.fleetId ? `f=${encodeURIComponent(b.fleetId)}` : ''].filter(Boolean).join('&')
  const rest = q.toString()
  const search = [rest, mine].filter(Boolean).join('&')
  const url = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
  if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(window.history.state, '', url)
}

export function useShipBuild(slug: string): ShipBuild {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => bySlug.get(slug) ?? EMPTY,
    () => EMPTY,
  )
}

const loading = new Map<string, Promise<BuildData | null>>()
export function loadBuild(slug: string): Promise<BuildData | null> {
  const had = bySlug.get(slug)?.d
  if (had) return Promise.resolve(had)
  if (!loading.has(slug))
    loading.set(
      slug,
      fetch(`/api/${currentLang()}/build/${encodeURIComponent(slug)}`)
        .then((r) => (r.ok ? (r.json() as Promise<BuildData>) : null))
        .catch(() => null)
        .then((d) => {
          // a passing refusal is not kept, so the next swap asks again
          if (!d) loading.delete(slug)
          else bySlug.set(slug, { ...(bySlug.get(slug) ?? EMPTY), d })
          return d
        }),
    )
  return loading.get(slug)!
}

// read once the page is in the browser
export async function readBuild(slug: string) {
  const q = new URLSearchParams(window.location.search)
  if (!KEYS.some((k) => q.has(k))) return
  const d = await loadBuild(slug)
  if (!d) return
  const { picks, base, weapon, bays } = readQuery(d, q)
  update(slug, (b) => ({ ...b, d, picks, theme: base, weapon: weapon ?? null, bays: bays ?? {}, fleetId: q.get('f') }))
}

// a part chosen in the window goes in the build's slot when it takes the part, else shows on its own; `unit` is
// one mount of a split slot, the others keep theirs
export async function choosePart(slug: string, at: { id: string; slot: number | null; unit?: number | null }, part: PartView, stock: string | null) {
  const back = part.slug === stock
  track('part_swapped', { ship: slug, slot: at.id, part: back ? 'stock' : part.slug })
  const d = at.slot != null ? await loadBuild(slug) : null
  const held = d && at.slot != null && d.slots[at.slot]?.options.includes(part.slug)
  update(slug, (b) => {
    const picks = { ...b.picks }
    const extra = { ...b.extra }
    const split = at.slot != null ? splitOf(picks, at.slot) : null
    if (split && at.unit != null && held && at.unit < split.length) {
      picks[at.slot!] = split.map((x, u) => (u === at.unit ? part.slug : x))
      return { ...b, d: d ?? b.d, picks }
    }
    delete extra[at.id]
    if (at.slot != null) delete picks[at.slot]
    if (!back) {
      if (held) picks[at.slot!] = part.slug
      else extra[at.id] = part
    }
    return { ...b, d: d ?? b.d, picks, extra }
  })
}

// one hardpoint back to its stock part (`unit` is one mount of a split slot)
export function resetPart(slug: string, at: { id: string | null; slot: number | null; unit?: number | null }) {
  track('part_swapped', { ship: slug, slot: at.id ?? `s${at.slot}`, part: 'stock' })
  update(slug, (b) => {
    const picks = { ...b.picks }
    const extra = { ...b.extra }
    const split = at.slot != null ? splitOf(picks, at.slot) : null
    const stock = at.slot != null ? b.d?.slots[at.slot]?.stock : null
    if (split && at.unit != null && stock) {
      picks[at.slot!] = split.map((x, u) => (u === at.unit ? stock : x))
      return { ...b, picks }
    }
    if (at.slot != null) delete picks[at.slot]
    if (at.id) delete extra[at.id]
    return { ...b, picks, extra }
  })
}

// null for the stock ship; combat builds can narrow to one kind of gun
export async function applyPreset(slug: string, theme: ThemeKey | null, weapon: GunKind | null = null) {
  if (!theme) return update(slug, (b) => ({ ...b, picks: {}, theme: null, weapon: null, extra: {}, bays: {} }))
  const d = await loadBuild(slug)
  if (!d) return
  track('build_preset_applied', { ship: slug, preset: weapon ? `${theme}:${weapon}` : theme })
  update(slug, (b) => ({ ...b, d, picks: themePicks(d, theme, weapon), theme, weapon }))
}

// a turret mounted in a ship bay, with its stock guns (null puts the bay back as from the factory)
export async function mountTurret(slug: string, bay: number, turret: string | null) {
  const d = await loadBuild(slug)
  if (!d) return
  track('turret_mounted', { ship: slug, bay, turret: turret ?? 'stock' })
  update(slug, (b) => {
    const bays = { ...b.bays }
    if (turret && d.bays?.[bay]?.turrets.some((x) => x.uuid === turret)) bays[bay] = { t: turret }
    else delete bays[bay]
    return { ...b, d, bays }
  })
}

// one row of an added turret's guns (null for the turret's stock gun)
export async function chooseTurretGun(slug: string, bay: number, row: number, gun: string | null) {
  const d = await loadBuild(slug)
  if (!d) return
  update(slug, (b) => {
    const pick = b.bays[bay]
    const tu = pick && d.bays?.[bay]?.turrets.find((x) => x.uuid === pick.t)
    if (!tu?.guns[row]) return b
    const g = { ...pick.g }
    if (!gun || gun === tu.guns[row].stock || !tu.guns[row].options.includes(gun)) delete g[row]
    else g[row] = gun
    return { ...b, d, bays: { ...b.bays, [bay]: Object.keys(g).length ? { t: pick.t, g } : { t: pick.t } } }
  })
}

// « Dissocier » shows and changes a slot of several alike parts (four guns on gimbals) mount by mount, each mount
// starting with the part the slot holds now
export async function splitSlot(slug: string, slot: number) {
  const d = await loadBuild(slug)
  const s = d?.slots[slot]
  if (!d || !s || s.count < 2) return
  track('slot_split', { ship: slug, slot })
  update(slug, (b) => {
    if (splitOf(b.picks, slot)) return b
    const now = partOf(d, d.slots, b.picks, slot)?.slug ?? s.stock
    if (!now) return b
    return { ...b, d, picks: { ...b.picks, [slot]: Array.from({ length: s.count }, () => now) } }
  })
}

// « Regrouper » puts one part on every mount again, the one most mounts carry (the first mount's on a tie)
export function joinSlot(slug: string, slot: number) {
  update(slug, (b) => {
    const split = splitOf(b.picks, slot)
    if (!split) return b
    const tally = new Map<string, number>()
    for (const x of split) tally.set(x, (tally.get(x) ?? 0) + 1)
    const keep = [...tally].reduce((a, x) => (x[1] > a[1] ? x : a))[0]
    const picks = { ...b.picks }
    if (keep === b.d?.slots[slot]?.stock) delete picks[slot]
    else picks[slot] = keep
    return { ...b, picks }
  })
}
