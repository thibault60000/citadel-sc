import { hop } from '../trade/plan'
import { num } from '../ui'
import { t } from '@/i18n/runtime'
import type {
  ComponentClass,
  ComponentType,
  KitItem,
  Loop,
  PlayActivity,
  PlayCatalog,
  PlayMission,
  PlayPart,
  PlayShip,
  Point,
  Pos,
  ShipNeed,
  Spot,
  Start,
  StockPart,
} from './types'

// the planner: pure functions over the catalog, run in the browser on every click

export const LOOP_HOLDS = [8, 32, 64, 120, 192, 288]
const holdBucket = (cargo: number) => [...LOOP_HOLDS].reverse().find((h) => h <= cargo) ?? null

export const PART_LABEL: Record<ComponentType, string> = {
  shield: 'Bouclier',
  power: 'Générateur',
  cooler: 'Refroidisseur',
  quantum: 'Moteur quantique',
}
export const CLASS_LABEL: Record<ComponentClass, string> = {
  military: 'militaire',
  civilian: 'civil',
  industrial: 'industriel',
  stealth: 'furtif',
  competition: 'compétition',
}

// how hard a contract may be; beginner keeps the easy and unrated ones
export const LEVELS = [
  { id: 'beginner', label: 'Débutant', max: 2 },
  { id: 'experienced', label: 'Confirmé', max: 4 },
  { id: 'veteran', label: 'Vétéran', max: 6 },
] as const
export type Level = (typeof LEVELS)[number]['id']

// rough minutes on site: land, walk to the counter, spawn the ship
const COUNTER = 5
const SHIP_OUT = 3
const INSTALL = 10
// minutes for a contract in another system (jump, then travel)
const OTHER_SYSTEM = 30

export interface Near {
  spot: Spot
  point: Point
  minutes: number
}

function nearest(spots: Spot[], from: Pos, points: Record<string, Point>): Near | null {
  let best: Near | null = null
  for (const spot of spots) {
    const point = points[spot.at]
    if (!point) continue
    const minutes = hop(from, point.pos)
    if (!best || minutes < best.minutes || (minutes === best.minutes && spot.price < best.spot.price)) best = { spot, point, minutes }
  }
  return best
}

function fits(ship: PlayShip, need: ShipNeed): boolean {
  if (need.any || need.slugs?.includes(ship.slug)) return true
  if (need.cargo && ship.cargo < need.cargo) return false
  if (!need.careers && !need.role) return true
  return Boolean((ship.career && need.careers?.includes(ship.career)) || (need.role && ship.role && new RegExp(need.role, 'i').test(ship.role)))
}

export interface ShipChoice {
  ship: PlayShip
  source: 'owned' | 'rent' | 'buy'
  near: Near | null
}

// hangar ships first, then the editorial picks, rented (or bought) as close as possible
function shipOptions(need: ShipNeed, cat: PlayCatalog, hangar: string[], from: Pos): ShipChoice[] {
  const rank = (s: PlayShip) => {
    const i = need.picks.indexOf(s.slug)
    return i < 0 ? need.picks.length : i
  }
  const owned = cat.ships
    .filter((s) => hangar.includes(s.slug) && fits(s, need))
    .sort((a, b) => rank(a) - rank(b) || (need.any ? (a.size ?? 9) - (b.size ?? 9) : b.cargo - a.cargo))
    .map((ship): ShipChoice => ({ ship, source: 'owned', near: null }))
  const rent: { c: ShipChoice; score: number }[] = []
  const buy: { c: ShipChoice; score: number }[] = []
  need.picks.forEach((slug, i) => {
    const ship = cat.ships.find((s) => s.slug === slug)
    if (!ship || owned.some((o) => o.ship.slug === slug)) return
    const r = nearest(ship.rent, from, cat.points)
    const b = r ? null : nearest(ship.buy, from, cat.points)
    // the editorial order counts, but a counter next door beats a better ship across the system
    if (r) rent.push({ c: { ship, source: 'rent', near: r }, score: r.minutes + i * 4 })
    else if (b) buy.push({ c: { ship, source: 'buy', near: b }, score: b.minutes + i * 4 })
  })
  const by = (x: { score: number }, y: { score: number }) => x.score - y.score
  return [...owned, ...rent.sort(by).map((x) => x.c), ...buy.sort(by).map((x) => x.c)]
}

export interface Upgrade {
  type: ComponentType
  stock: StockPart
  part: PlayPart
  near: Near | null
  cost: number
}

const GRADE: Record<string, number> = { A: 4, B: 3, C: 2, D: 1 }

// the best part sold for each slot the activity cares about, when it beats what the ship has;
// a part only sold in another system loses half a grade
function upgradesFor(ship: PlayShip, need: ShipNeed, cat: PlayCatalog, from: Pos): Upgrade[] {
  const score = (grade: string | null, cls: ComponentClass | null) => {
    const i = cls ? need.cls.indexOf(cls) : -1
    return (GRADE[grade ?? ''] ?? 0) * 10 + (i < 0 ? 0 : need.cls.length - i)
  }
  const out: Upgrade[] = []
  for (const type of need.parts) {
    for (const stock of ship.parts.filter((p) => p.type === type)) {
      const floor = score(stock.grade, stock.cls)
      let best: { u: Upgrade; s: number } | null = null
      for (const part of cat.parts) {
        if (part.type !== type || part.size !== stock.size) continue
        const near = nearest(part.shops, from, cat.points)
        const s = score(part.grade, part.cls) - (near && near.point.system !== from.system ? 5 : 0)
        if (s <= floor) continue
        const u = { type, stock, part, near, cost: (near?.spot.price ?? 0) * stock.count }
        if (!best || s > best.s || (s === best.s && (u.near?.minutes ?? 99) < (best.u.near?.minutes ?? 99))) best = { u, s }
      }
      if (best) out.push(best.u)
    }
  }
  return out
}

export interface Step {
  label: string
  minutes: number
  detail?: string
  href?: string | null
  kind: 'prep' | 'run' | 'free'
}

export interface SessionPlan {
  ship: ShipChoice | null
  ships: ShipChoice[]
  // contracts in the order they are played, consecutive repeats grouped
  runs: { mission: PlayMission; count: number }[]
  ranked: PlayMission[]
  loop: Loop | null
  loops: Loop[]
  upgrades: Upgrade[]
  kit: { item: KitItem; near: Near | null }[]
  steps: Step[]
  budget: number
  used: number
  gain: number
  points: number
  tiers: number
  // rental and gear, paid before the session pays
  cost: number
  warnings: string[]
}

const perMinute = (m: PlayMission, overhead: number, event: boolean) => (event ? (m.points ?? 0) : (m.reward ?? 0)) / (m.minutes + overhead)
// in the page's language (src/lib/ui.ts)
export const fmt = (n: number) => num(n)

interface PlanInput {
  cat: PlayCatalog
  start: Start
  budget: number
  hangar: string[]
  level: Level
  ship?: string | null
}

export function planSession(a: PlayActivity, { cat, start, budget, hangar, level, ship: wanted }: PlanInput): SessionPlan {
  const event = Boolean(a.event)
  const warnings: string[] = []
  const steps: Step[] = []
  let cost = 0
  let at: Pos = start.pos

  // ------------------------------------------------------------------- kit
  // what is sold where you stand is bought before taking the ship, the rest on the way
  const kit = a.kit.map((item) => ({ item, near: nearest(item.shops, start.pos, cat.points) }))
  const buyKit = (from: Pos, items: KitItem[]) => {
    const stops = new Map<string, { near: Near; items: KitItem[] }>()
    for (const item of items) {
      const near = nearest(item.shops, from, cat.points)
      if (near) stops.set(near.spot.at, { near, items: [...(stops.get(near.spot.at)?.items ?? []), item] })
    }
    for (const { near, items: here } of [...stops.values()].sort((x, y) => x.near.minutes - y.near.minutes)) {
      steps.push({
        label: t('Équipement à {place} (si tu ne l’as pas)', { place: near.point.name }),
        minutes: hop(at, near.point.pos) + COUNTER,
        detail: here.map((i) => i.name).join(', '),
        href: near.point.href,
        kind: 'prep',
      })
      cost += here.reduce((s, i) => s + (nearest(i.shops, from, cat.points)?.spot.price ?? 0), 0)
      at = near.point.pos
    }
  }
  const onSite = a.buyKit ? kit.filter((k) => k.near && k.near.minutes === 0).map((k) => k.item) : []
  const later = a.buyKit ? kit.filter((k) => k.near && k.near.minutes > 0).map((k) => k.item) : []
  buyKit(start.pos, onSite)

  // ------------------------------------------------------------------ ship
  const options =
    a.mode === 'loadout'
      ? cat.ships.filter((s) => hangar.includes(s.slug)).map((ship): ShipChoice => ({ ship, source: 'owned', near: null }))
      : shipOptions(a.need, cat, hangar, start.pos)
  const ship = (wanted ? options.find((o) => o.ship.slug === wanted) : undefined) ?? options[0] ?? null
  if (!ship) {
    warnings.push(
      a.mode === 'loadout'
        ? t('Coche au moins un vaisseau dans ton hangar pour préparer son loadout.')
        : t('Aucun vaisseau adapté n’est en location ni en vente : il faut le posséder.'),
    )
  } else if (ship.source === 'owned' || !ship.near) {
    steps.push({ label: t('Sortir ton {ship}', { ship: ship.ship.name }), minutes: SHIP_OUT, kind: 'prep' })
  } else {
    const rent = ship.source === 'rent'
    steps.push({
      label: rent
        ? t('Louer un {ship} à {place}', { ship: ship.ship.name, place: ship.near.point.name })
        : t('Acheter un {ship} à {place}', { ship: ship.ship.name, place: ship.near.point.name }),
      minutes: hop(at, ship.near.point.pos) + COUNTER,
      detail: `${fmt(ship.near.spot.price)} aUEC${rent ? ` ${t('/ jour')}` : ''}`,
      href: ship.near.point.href,
      kind: 'prep',
    })
    cost += ship.near.spot.price
    at = ship.near.point.pos
  }
  buyKit(at, later)

  let left = budget - steps.reduce((s, x) => s + x.minutes, 0)
  const runs: SessionPlan['runs'] = []
  let gain = 0
  let points = 0
  let ranked: PlayMission[] = []
  let loop: Loop | null = null
  let loops: Loop[] = []
  let upgrades: Upgrade[] = []

  if (a.mode === 'missions') {
    const max = LEVELS.find((l) => l.id === level)?.max ?? 6
    // only cargo activities check the hold: mined ore and salvage go to their own bins
    const hold = a.need.cargo ? (ship?.ship.cargo ?? 0) : Infinity
    const doable = a.missions.filter((m) => m.minutes > 0 && m.level <= max)
    if (a.missions.length && !doable.length) warnings.push(t('Aucun contrat de ce niveau : essaie le niveau au-dessus.'))
    let pool = doable.filter((m) => !m.systems.length || m.systems.includes(start.system))
    if (!pool.length && doable.length) {
      pool = doable
      warnings.push(t('Pas de contrat de ce type dans {system} : compte un saut de système.', { system: start.system }))
      steps.push({ label: t('Saut vers le système des contrats'), minutes: OTHER_SYSTEM, kind: 'prep' })
      left -= OTHER_SYSTEM
    }
    const usable = pool.filter((m) => m.scu <= hold)
    if (pool.length && !usable.length) warnings.push(t('Les contrats demandent plus de soute que ce vaisseau : choisis-en un plus grand.'))
    ranked = usable.slice().sort((x, y) => perMinute(y, a.overhead, event) - perMinute(x, a.overhead, event))
    // greedy: the best contract unlocked so far, until the time runs out (or the track is full)
    for (let i = 0; i < 80; i++) {
      if (a.event && points >= a.event.cap) break
      const m = ranked.find((x) => (x.required ?? 0) <= points && x.minutes + a.overhead <= left)
      if (!m) break
      left -= m.minutes + a.overhead
      points += m.points ?? 0
      gain += m.reward ?? 0
      const last = runs[runs.length - 1]
      if (last?.mission.id === m.id) last.count++
      else runs.push({ mission: m, count: 1 })
    }
    for (const r of runs)
      steps.push({
        label: `${r.count} × ${r.mission.title}`,
        minutes: r.count * (r.mission.minutes + a.overhead),
        detail: [
          event ? t('+{n} points', { n: fmt(r.count * (r.mission.points ?? 0)) }) : null,
          r.mission.reward ? `+${fmt(r.count * r.mission.reward)} aUEC` : null,
        ]
          .filter(Boolean)
          .join(' · '),
        href: r.mission.href,
        kind: 'run',
      })
    if (!runs.length && usable.length) warnings.push(t('Pas assez de temps pour un contrat complet après la préparation.'))
  } else if (a.mode === 'loop') {
    const bucket = holdBucket(ship?.ship.cargo ?? 0)
    loops = bucket ? (a.loops?.[`${start.key}|${bucket}`] ?? []) : []
    loop = loops[0] ?? null
    if (!loop) warnings.push(bucket ? t('Aucune boucle rentable trouvée autour de toi.') : t('Il faut au moins 8 SCU de soute pour commercer.'))
    else {
      // the first run starts from here, the next ones fly back to the pickup; the stock does not refill in between
      const fit = left >= loop.minutes ? 1 + Math.floor((left - loop.minutes) / Math.max(1, loop.again)) : 0
      const n = Math.min(fit, loop.trips)
      if (n > 0) {
        const minutes = loop.minutes + (n - 1) * loop.again
        steps.push({
          label: `${n} × ${loop.label}`,
          minutes,
          detail: [`+${fmt(n * loop.reward)} aUEC`, n > 1 ? t('retours à vide compris') : null].filter(Boolean).join(' · '),
          href: loop.href,
          kind: 'run',
        })
        left -= minutes
        gain += n * loop.reward
      }
      if (fit > n)
        warnings.push(
          n > 1
            ? t('Le stock au départ ou la demande à l’arrivée ne suffit que pour {n} allers : change ensuite de marchandise ou de terminal.', { n })
            : t('Le stock au départ ou la demande à l’arrivée ne suffit que pour {n} aller : change ensuite de marchandise ou de terminal.', { n }),
        )
      warnings.push(t('Mise de départ : {cost} aUEC pour remplir la soute.', { cost: fmt(loop.cost) }))
    }
  } else if (a.mode === 'loadout' && ship) {
    upgrades = upgradesFor(ship.ship, a.need, cat, start.pos)
    // the shopping tour, always the nearest shop next
    const stops = new Map<string, { near: Near; items: Upgrade[] }>()
    for (const u of upgrades) if (u.near) stops.set(u.near.spot.at, { near: u.near, items: [...(stops.get(u.near.spot.at)?.items ?? []), u] })
    let todo = [...stops.values()]
    while (todo.length) {
      const next = todo.sort((x, y) => hop(at, x.near.point.pos) - hop(at, y.near.point.pos))[0]
      const minutes = hop(at, next.near.point.pos) + COUNTER
      steps.push({
        label: t('Acheter à {place}', { place: next.near.point.name }),
        minutes,
        detail: next.items.map((u) => `${t(PART_LABEL[u.type])} ${u.part.name}`).join(', '),
        href: next.near.point.href,
        kind: 'prep',
      })
      cost += next.items.reduce((s, u) => s + u.cost, 0)
      left -= minutes
      at = next.near.point.pos
      todo = todo.filter((x) => x !== next)
    }
    if (upgrades.length) {
      steps.push({ label: t('Installer au hangar'), minutes: INSTALL, kind: 'prep' })
      left -= INSTALL
    } else warnings.push(t('Rien de mieux en boutique pour ce vaisseau : ses composants sont déjà au niveau.'))
  }

  if (a.mode !== 'loadout' && ship) upgrades = upgradesFor(ship.ship, a.need, cat, start.pos)
  if (left > 0 && (a.mode === 'free' || (a.mode !== 'loadout' && left >= 10)))
    steps.push({ label: a.mode === 'free' ? t('Sur le terrain') : t('Temps libre (revente, imprévus)'), minutes: left, kind: 'free' })
  if (left < 0) warnings.push(t('La préparation dépasse le temps choisi : prends plus de temps ou un vaisseau déjà au hangar.'))

  const used = steps.reduce((s, x) => s + x.minutes, 0)
  const tiers = a.event ? a.event.tiers.filter((x) => points >= x).length : 0
  return { ship, ships: options, runs, ranked, loop, loops, upgrades, kit, steps, budget, used, gain, points, tiers, cost, warnings }
}
