// server side: the cards of a ship page's loadout (components/ship-fit/)
import type { FitCard, FitGroup } from '../../components/ship-fit/types'
import type { StatIcon } from '../../components/stat-glyph'
import { miningGear, portMount, portPart, shipPorts, shipRig } from '../data'
import { blueprintHref, gearHref, miningHref, partHref } from '../links'
import type { PartType } from '../play/types'
import { compact, nb, num, plural } from '../ui'
import { t } from '../../i18n/runtime'
import type { BuildData } from './build'
import { advisedTheme, GUN_KINDS, gunKinds, THEMES, themeFit, type GunKind, type ThemeKey } from './build-themes'
import { buildData } from './builder'
import { slotMounts, type ShipPort } from './ports'
import type { LoadoutItem, Ship } from './types'
import { SLOT_TYPE, findPart, slotId, upgradesFor, type Slot } from './upgrades'
import { HP_UNIT } from './fit-units'
import { compareItem, compareRef } from '../compare/build'
import { itemMenu, type ItemMenuData } from '../item-menu'

// comparator kind by page path
const PAGE_KIND: Record<string, string> = { components: 'part', gear: 'gear', 'mining/gear': 'mining' }

type Kind = 'gun' | 'missile' | 'mining' | 'salvage' | 'module' | 'tractor' | 'other'

const TOOL_ICON: Record<Kind, StatIcon> = {
  gun: 'dps',
  missile: 'missile',
  mining: 'ore',
  salvage: 'salvage',
  module: 'salvage',
  tractor: 'tractor',
  other: 'dims',
}
const UNIT = HP_UNIT
// in the order of the in-game power screen
const PARTS: { type: string; kind: string; icon: StatIcon }[] = [
  { type: 'Générateurs', kind: 'power', icon: 'boost' },
  { type: 'Boucliers', kind: 'shield', icon: 'shield' },
  { type: 'Refroidisseurs', kind: 'cooler', icon: 'cooler' },
  { type: 'Moteur quantique', kind: 'quantum', icon: 'quantum' },
  { type: 'Module de saut', kind: 'jump', icon: 'quantum' },
  { type: 'Radar', kind: 'radar', icon: 'cs' },
  { type: 'Support de vie', kind: 'life', icon: 'crew' },
]
// most mounts a split slot shows one by one
const SPLIT_MAX = 12
// parts the power grid counts (power.ts)
const POWERED = new Set<PartType>(['gun', 'shield', 'cooler', 'radar', 'quantum', 'power'])

// a recommended build from the page's menu (build.ts), worked out on the server
export interface FitPreset {
  key: ThemeKey
  label: string
  ok: boolean
  why?: string
  advised: boolean
}

// a hull port that can take a turret (BuildBay in build.ts), as its card shows it before the build is fetched
export interface FitBay {
  // index in the build's bays
  i: number
  where: string
  size: number
  // '' for a part the files do not name, null for an empty port
  stock: string | null
  turrets: { uuid: string; name: string; size: number; guns: string; price: number | null }[]
}

interface ShipFitData {
  loadout: FitGroup[]
  bays: FitBay[]
  parts: FitGroup[]
  grid: BuildData | null
  // empty when nothing on the ship can change, then no menu
  presets: FitPreset[]
  // gun kinds a combat build can be narrowed to
  kinds: { key: GunKind; label: string }[]
}

export function shipFit(s: Ship): ShipFitData {
  const slots = upgradesFor(s)
  const slotOf = (type: string, it: LoadoutItem) => slots.find((x) => x.id === slotId(type, it))
  // mining heads match the stock head's name, else its size; salvage heads and modules match by name
  const headSlot = (it: LoadoutItem) =>
    slots.find((x) => (x.type === 'beam' || x.type === 'module') && x.stock?.name === it.name) ??
    slots.find((x) => x.type === 'mining' && x.stock?.name === it.name) ??
    slots.find((x) => x.type === 'mining' && x.stock?.size === it.size)
  const ports = shipPorts(s.className)
  const rig = shipRig(s.className)
  const mountsOf = (type: ShipPort['cat'], it: LoadoutItem) =>
    it.uuid
      ? slotMounts(
          ports.filter((p) => p.cat === type && p.item === it.uuid),
          portMount,
        )
      : []
  const drawOf = (it: LoadoutItem) => portPart(it.uuid)?.pw?.[1] ?? rig?.parts?.find((r) => r.name === it.name)?.pw?.[1]

  // same data the browser gets from /api/<lang>/build/<slug>; cards, swaps and share links name a slot by its index
  const data = s.kind === 'ship' ? buildData(s) : null
  // the stock ship's power grid, cut down to what the panel needs (stock parts only, no options)
  const full = s.power?.gen ? data : null
  const grid: BuildData | null = full
    ? (() => {
        const keep = new Set([...full.slots.map((x) => x.stock), ...(full.fixed ?? []).map((f) => f.slug)].filter((x): x is string => Boolean(x)))
        return {
          ...full,
          slots: full.slots.map((x) => ({ ...x, options: x.stock ? [x.stock] : [] })),
          parts: Object.fromEntries(
            Object.entries(full.parts)
              .filter(([k]) => keep.has(k))
              .map(([k, p]) => [k, { ...p, offers: [] }]),
          ),
          shipOffers: [],
        }
      })()
    : null
  // grid units of a stock part, from the slots and locked parts holding it
  const unitsOf = (type: PartType, it: LoadoutItem): FitCard['units'] => {
    if (!grid || !POWERED.has(type)) return []
    const slug = findPart(type, it)?.slug
    if (!slug) return []
    return [
      ...grid.slots.flatMap((x, i) => (x.type === type && x.stock === slug ? [{ key: `s${i}`, n: x.count || 1 }] : [])),
      ...(grid.fixed ?? []).flatMap((f, j) => (f.type === type && f.slug === slug ? [{ key: `f${j}`, n: f.count || 1 }] : [])),
    ]
  }
  const rigUnits = (kind: 'flight' | 'life', name: string): FitCard['units'] => {
    if (!grid) return []
    const j = (grid.ship.rig ?? []).findIndex((r) => r.kind === kind && r.name === name && r.pw)
    return j < 0 ? [] : [{ key: `r${j}`, n: grid.ship.rig![j].n || 1 }]
  }

  // null when the game locks the part or nothing else fits
  const buildSlot = (type: PartType, it: LoadoutItem): number | null => {
    const slug = data && it.size ? findPart(type, it)?.slug : undefined
    const i = slug ? data!.slots.findIndex((x) => x.type === type && x.size === it.size && x.stock === slug) : -1
    return i < 0 ? null : i
  }

  const href = (it: LoadoutItem, slot?: Slot) =>
    miningHref(it.name) ??
    (slot?.stock ? (slot.stock.href ?? `/components/${slot.stock.slug}`) : partHref(it.name)) ??
    blueprintHref(it.name) ??
    gearHref(it.name) ??
    null
  // the name's menu (components/item-menu.tsx), from the upgrade slot, else from the comparator's entry for the page
  // the name leads to
  const menuOf = (it: LoadoutItem, slot?: Slot): ItemMenuData | null => {
    const st = slot?.stock
    if (st) return itemMenu({ compare: st.compare ?? null, cart: st.cart, plan: st.plan ?? null })
    const page = href(it, slot)
    const m = page?.match(/^\/(components|gear|mining\/gear)\/([^/#?]+)$/)
    const item = m ? compareItem(`${PAGE_KIND[m[1]]}:${m[2]}`) : null
    const plan = blueprintHref(it.name)
    return itemMenu({ compare: item ? compareRef(item) : null, cart: item?.cart ? { ...item.cart, for: s.name } : null, plan: plan === page ? null : plan })
  }
  const pips = (pw: number | undefined): FitCard['stats'] =>
    pw ? [['boost', `${num(pw, pw % 1 ? 1 : 0)} ${plural(pw, 'pip')}`, t('Énergie consommée à pleine puissance')]] : []
  // a card for a slot of several alike parts can be split mount by mount (« Dissocier »), except missiles (counted by
  // the dozen on their racks) and cards sharing their slot with another
  const splits = (kind: string, build: number | null | undefined, n: number) =>
    kind !== 'missile' && build != null && n > 1 && n <= SPLIT_MAX && data?.slots[build]?.count === n
  const card = (
    it: LoadoutItem,
    o: { kind: string; slot?: Slot; build?: number | null; mounts?: FitCard['mounts']; stats?: FitCard['stats']; dps?: boolean; units?: FitCard['units'] },
  ): FitCard => ({
    id: `${o.kind}|${it.name}|${it.size}|${it.uuid ?? ''}`,
    name: t(it.name),
    href: href(it, o.slot),
    size: it.size,
    count: it.count || 1,
    grade: it.grade,
    cls: it.class ? t(it.class) : null,
    image: o.slot?.stock?.image ?? null,
    mounts: o.mounts ?? [],
    stats: o.stats ?? [],
    ...(o.dps && it.dps ? { dps: it.dps } : {}),
    upgrade: o.slot?.options.length ? { id: o.slot.id, count: o.slot.options.length } : null,
    slot: o.build ?? null,
    ...(splits(o.kind, o.build, it.count || 1) ? { split: true } : {}),
    units: o.units ?? [],
    menu: menuOf(it, o.slot),
  })
  const total = (kind: string, cards: FitCard[]) => {
    const n = cards.reduce((a, c) => a + c.count, 0)
    const [one, many] = UNIT[kind] ?? UNIT.part
    return nb(n, one, many)
  }
  const group = (kind: string, title: string, icon: StatIcon, cards: FitCard[], more?: FitGroup['more']): FitGroup => ({
    kind,
    title,
    icon,
    cards,
    total: total(kind, cards),
    ...(more ? { more } : {}),
  })

  // tools by what the game's ports say they are, else by name
  const toolOf = (it: LoadoutItem): Kind => {
    const cat = it.uuid ? ports.find((p) => p.item === it.uuid)?.cat : undefined
    if (cat === 'mining' || cat === 'salvage' || cat === 'module' || cat === 'tractor') return cat
    if (/mining/i.test(it.name)) return 'mining'
    if (/module/i.test(it.name)) return 'module'
    if (/salvage/i.test(it.name)) return 'salvage'
    if (/tractor/i.test(it.name)) return 'tractor'
    return 'other'
  }
  const tools = (kind: Kind) =>
    s.utility
      .filter((w) => toolOf(w) === kind)
      .map((w) => {
        const slot = miningHref(w.name) || kind === 'salvage' || kind === 'module' ? headSlot(w) : undefined
        return card(w, { kind, slot, mounts: mountsOf(kind === 'other' ? 'gun' : kind, w), stats: pips(drawOf(w)) })
      })
  const bombs = s.missiles.filter((m) => m.bomb).length
  const miner = miningGear().vehicles.find((v) => v.slug === s.slug)
  const guns = s.weapons.map((w) => {
    const slot = slotOf('gun', w)
    const range = slot?.stock?.stats.range
    return card(w, {
      kind: 'gun',
      slot,
      build: buildSlot('gun', w),
      mounts: mountsOf('gun', w),
      dps: true,
      units: unitsOf('gun', w),
      stats: [...pips(drawOf(w)), ...(range ? ([['range', `${num(range)} m`, t('Portée')]] as FitCard['stats']) : [])],
    })
  })
  const missiles = s.missiles.map((w) => {
    const slot = slotOf('missile', w)
    const st = slot?.stock?.stats
    return card(w, {
      kind: 'missile',
      slot,
      build: buildSlot('missile', w),
      mounts: mountsOf('missile', w),
      stats: [
        ...(st?.oDmg ? ([['missile', `${num(st.oDmg)} ${t('dégâts')}`, t('Dégâts')]] as FitCard['stats']) : []),
        ...(st?.oSpeed ? ([['speed', `${num(st.oSpeed)} m/s`, t('Vitesse')]] as FitCard['stats']) : []),
      ],
    })
  })
  const loadout = [
    group('gun', t('Canons'), TOOL_ICON.gun, guns),
    group('missile', bombs === s.missiles.length && bombs ? t('Bombes') : bombs ? t('Missiles et bombes') : t('Missiles'), TOOL_ICON.missile, missiles),
    group(
      'mining',
      t('Minage'),
      TOOL_ICON.mining,
      tools('mining'),
      miner ? { href: `/mining/gear#heads-s${miner.heads[0]?.size ?? 1}`, label: t('Changer de tête : comparer les têtes et modules de minage') } : undefined,
    ),
    group('salvage', t('Salvage'), TOOL_ICON.salvage, tools('salvage')),
    group('module', t('Modules de salvage'), TOOL_ICON.module, tools('module')),
    group('tractor', t('Rayons tracteurs'), TOOL_ICON.tractor, tools('tractor')),
    group('other', t('Outils'), TOOL_ICON.other, tools('other')),
  ].filter((g) => g.cards.length)

  // the figure each component is chosen for
  const keyStats = (type: PartType | undefined, slot: Slot | undefined): FitCard['stats'] => {
    const st = slot?.stock?.stats
    if (!st || !type) return []
    const out: FitCard['stats'] = []
    if (type === 'power' && st.segments) out.push(['boost', `${num(st.segments)} ${t('seg.')}`, t('Énergie produite')])
    if (type === 'cooler' && st.coolant) out.push(['cooler', `${num(st.coolant)} ${t('froid')}`, t('Refroidissement')])
    if (type === 'shield') {
      if (st.hp) out.push(['shield', `${num(st.hp)} ${t('PV')}`, t('Points de bouclier')])
      if (st.regen) out.push(['agility', `${num(st.regen)}/s`, t('Régénération')])
    }
    if (type === 'quantum') {
      if (st.qSpeed) out.push(['quantum', `${num(st.qSpeed, 1)} Mm/s`, t('Vitesse quantique')])
      if (st.qSpool) out.push(['spool', `${num(st.qSpool, 1)} s`, t('Mise en route')])
    }
    if (type === 'radar' && st.aimMax) out.push(['range', `${num(st.aimMax)} m`, t('Assistance de visée')])
    if (st.em) out.push(['em', compact(st.em), t('Signature EM')])
    return out
  }
  const parts: FitGroup[] = []
  for (const p of PARTS) {
    const g = s.components.find((c) => c.type === p.type)
    if (!g?.items.length) continue
    const type = SLOT_TYPE[p.type]
    const cards = g.items.map((it) => {
      const slot = type ? slotOf(type, it) : undefined
      return card(it, {
        kind: p.kind,
        slot,
        build: type ? buildSlot(type, it) : null,
        stats: [...(type === 'power' ? [] : pips(drawOf(it))), ...keyStats(type, slot)],
        units: type ? unitsOf(type, it) : p.kind === 'life' ? rigUnits('life', it.name) : [],
      })
    })
    parts.push(group(p.kind, t(p.type), p.icon, cards))
  }
  // the flight blade is not in the game's component list, but is on its power screen
  const blade = rig?.parts?.find((r) => r.kind === 'flight')
  if (blade) {
    const it: LoadoutItem = { name: blade.name, size: blade.size || null, grade: null, class: null, count: blade.n }
    const f = s.agility
    parts.push(
      group('flight', t('Contrôleur de vol'), 'speed', [
        card(it, {
          kind: 'flight',
          units: rigUnits('flight', blade.name),
          stats: [
            ...pips(blade.pw?.[1]),
            ...(s.speed?.scm ? ([['speed', `${num(s.speed.scm)} m/s`, t('Vitesse SCM')]] as FitCard['stats']) : []),
            ...(f?.pitch ? ([['agility', `${num(f.pitch)} °/s`, t('Tangage')]] as FitCard['stats']) : []),
          ],
        }),
      ]),
    )
  }
  const advised = data ? advisedTheme(data) : null
  const presets: FitPreset[] = data?.slots.length
    ? THEMES.map((th) => {
        const f = themeFit(data, th.key)
        return { key: th.key, label: t(th.label), ok: f.ok, ...(f.why ? { why: f.why } : {}), advised: advised === th.key }
      })
    : []
  const kinds = data ? gunKinds(data).map((key) => ({ key, label: t(GUN_KINDS.find((x) => x.key === key)!.label) })) : []
  const WHERE: Record<string, string> = { nose: t('Nez'), center: t('Centre') }
  const bays: FitBay[] = (data?.bays ?? []).map((b, i) => ({
    i,
    where: WHERE[b.where] ?? b.where,
    size: b.size,
    stock: b.stock,
    turrets: b.turrets.map((x) => ({
      uuid: x.uuid,
      name: x.name,
      size: x.size,
      guns: x.guns.map((g) => `${g.count}× S${g.size}`).join(' + '),
      price: x.offers[0]?.price ?? null,
    })),
  }))
  return { loadout, bays, parts, grid, presets, kinds }
}
