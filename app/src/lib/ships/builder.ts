// server side, for the part swaps of a ship page (/api/<lang>/build/<slug>)
import { cartOffers } from '../cart/offers'
import { blueprintHref } from '../links'
import { components, portMount, portPart, portTurret, shipBays, shipImage, shipPorts, shipRig, turretShops } from '../data'
import type { PartType, ShipComponent } from '../play/types'
import type { BuildBay, BuildData, BuildPart, BuildSlot, BuildTurret } from './build'
import type { LoadoutItem, Ship } from './types'
import { isPartPort, slotMounts, slotRange, slotSubs, type ShipPort, type SlotMount } from './ports'
import { byChoice, findPart, fits as fitsSlot, MAIN_STAT, oncePerName, SLOT_TYPE } from './upgrades'

function part(c: ShipComponent): BuildPart {
  return {
    slug: c.slug,
    name: c.name,
    type: c.type,
    size: c.size,
    maker: c.maker,
    grade: c.grade,
    class: c.class,
    image: c.image ?? null,
    stats: c.stats ?? {},
    ...(portPart(c.uuid)?.pw ? { pw: portPart(c.uuid)!.pw } : {}),
    offers: cartOffers(c.shops.map((s) => ({ place: s.place, system: s.system, price: s.price, shop: s.shop }))),
    ...(blueprintHref(c.name) ? { plan: blueprintHref(c.name)! } : {}),
  }
}

// every part a port accepts is offered, sold or not. Parts nobody can get (the Storm's Reign-3 at 2 000 dps in a size 3,
// npc Vanduul guns, event editions) are tagged "non vendu" and sorted last by byChoice (upgrades.ts)

const mountsOf = (ports: ShipPort[]): { mounts?: SlotMount[] } => {
  const mounts = slotMounts(ports, portMount)
  return mounts.length ? { mounts } : {}
}

const WHERE: [RegExp, string][] = [
  [/nose/i, 'nose'],
  [/center|centre/i, 'center'],
]

// turrets a ship can take where it ships without one (PortBay in ports.ts); a turret with no gun to offer is left out
function baysOf(ship: Ship, all: ShipComponent[], parts: Record<string, BuildPart>): BuildBay[] {
  const byUuid = new Map(all.filter((c) => c.uuid).map((c) => [c.uuid as string, c]))
  const out: BuildBay[] = []
  for (const bay of shipBays(ship.className)) {
    const turrets: BuildTurret[] = []
    for (const uuid of bay.turrets) {
      const tu = portTurret(uuid)
      if (!tu) continue
      const guns: BuildTurret['guns'] = []
      for (const g of tu.guns) {
        const scope = { lo: g.min || g.max, hi: g.max, subs: g.sub ?? [] }
        const it: LoadoutItem = { name: '', size: g.max, grade: null, class: null, count: 1, uuid: null }
        const stock = g.item ? byUuid.get(g.item) : undefined
        const options = oncePerName(all.filter((c) => fitsSlot(c, 'gun', it, ship, undefined, scope)).sort(byChoice('dps', ship.kind)), stock)
        if (stock && !options.includes(stock) && fitsSlot(stock, 'gun', it, ship, undefined, scope)) options.unshift(stock)
        if (!options.length) break
        for (const c of options) parts[c.slug] ??= part(c)
        guns.push({ size: g.max, count: g.n, stock: (stock && options.includes(stock) ? stock : options[0]).slug, options: options.map((c) => c.slug) })
      }
      if (guns.length !== tu.guns.length) continue
      const offers = cartOffers(turretShops(uuid).map((s) => ({ place: s.place, system: s.system, price: s.price, shop: s.shop ?? undefined })))
      turrets.push({ uuid, name: tu.name, size: tu.size, sub: tu.sub, offers, guns })
    }
    if (!turrets.length) continue
    // sold first, then the cheapest, then by name
    turrets.sort(
      (a, b) => Number(!a.offers.length) - Number(!b.offers.length) || (a.offers[0]?.price ?? 0) - (b.offers[0]?.price ?? 0) || a.name.localeCompare(b.name),
    )
    out.push({
      port: bay.port,
      where: WHERE.find(([re]) => re.test(bay.port))?.[1] ?? bay.port,
      size: bay.size,
      stock: bay.stock ?? (bay.held ? '' : null),
      turrets,
    })
  }
  return out
}

export function buildData(ship: Ship): BuildData {
  const raw: { type: PartType; it: LoadoutItem }[] = [
    ...ship.weapons.map((it) => ({ type: 'gun' as PartType, it })),
    ...ship.components.flatMap((g) => (SLOT_TYPE[g.type] ? g.items.map((it) => ({ type: SLOT_TYPE[g.type], it })) : [])),
    // racks last, so share links made before missiles existed keep their slot indexes
    ...ship.missiles.map((it) => ({ type: 'missile' as PartType, it })),
  ]
  const all = components().components
  const parts: Record<string, BuildPart> = {}
  const slots: BuildSlot[] = []
  const fixed = new Map<string, { type: PartType; slug: string; count: number; mounts?: SlotMount[] }>()
  // tool ports are swapped through their own catalogues (upgrades.ts)
  const ports = shipPorts(ship.className).filter(isPartPort)
  // ports holding a part the loadout does not list are handled after the loop
  const listed = new Set(raw.filter(({ it }) => it.size).map(({ type, it }) => `${type}|${it.uuid ?? ''}`))
  for (const { type, it } of raw) {
    if (!it.size) continue
    const stock = findPart(type, it)
    // locked ports (capital ship parts) are not swappable, the others set the slot's sizes and sub types.
    // a ship missing from the files keeps the old rule
    const mine = it.uuid ? ports.filter((p) => p.cat === type && p.item === it.uuid) : []
    const total = it.count || 1
    const locked = Math.min(
      total,
      mine.filter((p) => !p.editable).reduce((a, p) => a + p.n, 0),
    )
    const editable = total - locked
    // a part no slot holds still counts in the ship's totals
    const fix = (n: number, held: ShipPort[]) => {
      if (!n || !stock) return
      const had = fixed.get(stock.slug)
      if (had) had.count += n
      else fixed.set(stock.slug, { type, slug: stock.slug, count: n, ...mountsOf(held) })
      parts[stock.slug] ??= part(stock)
    }
    fix(
      locked,
      mine.filter((p) => !p.editable),
    )
    if (!editable) continue
    const open = mine.filter((p) => p.editable)
    const range = slotRange(open, it.size)
    const scope = range ? { ...range, subs: slotSubs(open) } : null
    // the same stock part listed twice in the game file makes one slot
    const twin = slots.find((s) => s.type === type && s.size === it.size && stock && s.stock === stock.slug)
    if (twin) {
      twin.count += editable
      continue
    }
    const main = MAIN_STAT[type]
    const options = oncePerName(all.filter((c) => fitsSlot(c, type, it, ship, stock, scope)).sort(byChoice(main, ship.kind)), stock)
    if (stock && !options.includes(stock)) options.unshift(stock)
    // a single option makes no slot, but the part still counts
    if (options.length < 2) {
      fix(editable, open)
      continue
    }
    for (const c of options) parts[c.slug] ??= part(c)
    slots.push({ type, size: it.size, count: editable, stock: stock?.slug ?? null, options: options.map((c) => c.slug), ...mountsOf(open) })
  }
  // ports whose part the loadout does not list (a placeholder, a temporary capital ship part) still take parts.
  // they come last because share links count slots from the start
  const byUuid = new Map(all.filter((c) => c.uuid).map((c) => [c.uuid as string, c]))
  const groups = new Map<string, typeof ports>()
  for (const p of ports) {
    if (!p.item || listed.has(`${p.cat}|${p.item}`)) continue
    groups.set(`${p.cat}|${p.item}`, [...(groups.get(`${p.cat}|${p.item}`) ?? []), p])
  }
  for (const [, group] of groups) {
    const open = group.filter((p) => p.editable)
    const range = slotRange(open, 0)
    if (!open.length || !range) continue
    const type = group[0].cat
    const stock = byUuid.get(group[0].item as string)
    const size = stock?.size ?? Math.max(...open.map((p) => p.max))
    const scope = { lo: Math.min(...open.map((p) => p.min || p.max)), hi: Math.max(...open.map((p) => p.max)), subs: slotSubs(open) }
    const main = MAIN_STAT[type]
    const options = all
      .filter((c) => fitsSlot(c, type, { name: stock?.name ?? '', size, grade: null, class: null, count: 1, uuid: null }, ship, stock, scope))
      .sort(byChoice(main, ship.kind))
    const seen = new Set<string>()
    const list = options.filter((c) => !seen.has(c.name) && seen.add(c.name))
    if (stock && !list.includes(stock)) list.unshift(stock)
    // a single option makes no slot, but a known part still counts
    if (list.length < 2) {
      if (stock) {
        const n = group.reduce((a, p) => a + p.n, 0)
        const had = fixed.get(stock.slug)
        if (had) had.count += n
        else fixed.set(stock.slug, { type, slug: stock.slug, count: n, ...mountsOf(group) })
        parts[stock.slug] ??= part(stock)
      }
      continue
    }
    for (const c of list) parts[c.slug] ??= part(c)
    slots.push({ type, size, count: open.reduce((a, p) => a + p.n, 0), stock: stock?.slug ?? null, options: list.map((c) => c.slug), ...mountsOf(open) })
  }
  const rig = shipRig(ship.className)
  const bays = ship.kind === 'ship' ? baysOf(ship, all, parts) : []
  return {
    slug: ship.slug,
    name: ship.name,
    image: shipImage(ship) ?? null,
    ship: {
      size: ship.size,
      cargo: ship.cargo,
      career: ship.career,
      role: ship.role,
      power: ship.power ?? null,
      ...(rig?.pools ? { pools: rig.pools } : {}),
      ...(rig?.parts?.length ? { rig: rig.parts } : {}),
      ...(ship.speed
        ? {
            modes: {
              scm: {
                speed: ship.speed.scm,
                boost: ship.speed.boost,
                to: ship.speed.toScm,
                stop: ship.speed.scmToZero ?? null,
                em: ship.signature?.emIdle ?? null,
              },
              nav: { speed: ship.speed.max, boost: null, to: ship.speed.toMax ?? null, stop: ship.speed.maxToZero ?? null, em: ship.signature?.em ?? null },
            },
          }
        : {}),
      ...(ship.speed || ship.agility
        ? {
            flight: {
              scm: ship.speed?.scm ?? null,
              max: ship.speed?.max ?? null,
              pitch: ship.agility?.pitch ?? null,
              yaw: ship.agility?.yaw ?? null,
              roll: ship.agility?.roll ?? null,
            },
          }
        : {}),
    },
    slots,
    ...(bays.length ? { bays } : {}),
    ...(fixed.size ? { fixed: [...fixed.values()] } : {}),
    parts,
    shipOffers: cartOffers(ship.buy.map((b) => ({ place: b.place, system: b.system, price: b.price }))),
  }
}
