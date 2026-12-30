// plans the shopping run (a shop per item and the visit order) from the player's position
// travel times use the trade planner's rough hop model (same moon, same planet, other planet, other system)
import { hop } from '../trade/plan'
import type { Pos } from '../play/types'
import type { CartLine, CartOffer } from './types'

export type Mode = 'cheap' | 'balanced' | 'fast'

// aUEC per minute of the player's time, trading a cheaper shop against a shorter run
const TIME_VALUE: Record<Mode, number> = { cheap: 1, balanced: 15_000, fast: 50_000_000 }
export const MODE_LABEL: Record<Mode, string> = { cheap: 'Le moins cher', balanced: 'Équilibré', fast: 'Le plus rapide' }

// minutes to land, walk to the counter, buy and get back to the ship
const STOP = 6

interface PlanBuy {
  line: CartLine
  offer: CartOffer
  // paid above the cheapest shop for this item
  extra: number
}
interface PlanSell {
  line: CartLine
  offer: CartOffer
  revenue: number
}
export interface PlanStop {
  // `<system>/<place>`, plus `#vente` where trade loads are sold (it may also be a place bought from)
  at: string
  name: string
  system: string
  pos: Pos
  href: string | null
  // flight minutes from the previous stop or the start
  travel: number
  buys: PlanBuy[]
  sells?: PlanSell[]
  subtotal: number
}
export interface Plan {
  mode: Mode
  stops: PlanStop[]
  total: number
  minutes: number
  // trade loads only; profit is revenue minus cost
  revenue: number
  profit: number
  // items no shop sells (should not happen)
  missing: CartLine[]
}

type Assign = Map<string, CartOffer>

// open path through the stops: nearest neighbour then 2-opt, exact when there are few stops
function order(start: Pos, stops: CartOffer[]): CartOffer[] {
  if (stops.length <= 1) return stops
  const len = (path: CartOffer[]) => path.reduce((t, s, i) => t + hop(i ? path[i - 1].pos : start, s.pos), 0)
  if (stops.length <= 6) {
    let best = stops
    let bestLen = len(stops)
    const perm = (rest: CartOffer[], acc: CartOffer[], acl: number) => {
      if (acl >= bestLen) return
      if (!rest.length) {
        best = acc
        bestLen = acl
        return
      }
      for (let i = 0; i < rest.length; i += 1) {
        const next = rest[i]
        perm([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, next], acl + hop(acc.length ? acc[acc.length - 1].pos : start, next.pos))
      }
    }
    perm(stops, [], 0)
    return best
  }
  const left = [...stops]
  const path: CartOffer[] = []
  let at = start
  while (left.length) {
    let bi = 0
    for (let i = 1; i < left.length; i += 1) if (hop(at, left[i].pos) < hop(at, left[bi].pos)) bi = i
    const [n] = left.splice(bi, 1)
    path.push(n)
    at = n.pos
  }
  let improved = true
  let p = path
  while (improved) {
    improved = false
    for (let i = 0; i < p.length - 1; i += 1)
      for (let j = i + 1; j < p.length; j += 1) {
        const q = [...p.slice(0, i), ...p.slice(i, j + 1).reverse(), ...p.slice(j + 1)]
        if (len(q) < len(p)) {
          p = q
          improved = true
        }
      }
  }
  return p
}

function evaluate(lines: CartLine[], a: Assign, start: Pos, w: number) {
  const stops = new Map<string, CartOffer>()
  let price = 0
  for (const l of lines) {
    const o = a.get(l.key)
    if (!o) continue
    price += o.price * l.qty
    stops.set(o.at, o)
  }
  const path = order(start, [...stops.values()])
  const minutes = path.reduce((t, s, i) => t + hop(i ? path[i - 1].pos : start, s.pos) + STOP, 0)
  return { cost: price + w * minutes, price, minutes, path }
}

// a pinned shop is the only choice, otherwise every shop selling it
const choices = (l: CartLine) => {
  const pinned = l.pin ? l.offers.find((o) => o.at === l.pin) : undefined
  return pinned ? [pinned] : l.offers
}

// local search from a few starting guesses; moves one item to another shop, or gathers everything a shop sells
export function planRun(all: CartLine[], start: Pos, mode: Mode): Plan {
  const w = TIME_VALUE[mode]
  const lines = all.filter((l) => choices(l).length)
  const missing = all.filter((l) => !choices(l).length)
  const places = new Map<string, CartOffer>()
  for (const l of lines) for (const o of choices(l)) places.set(o.at, o)

  const inits: Assign[] = [
    new Map(lines.map((l) => [l.key, choices(l).reduce((b, o) => (o.price < b.price ? o : b))])),
    new Map(
      lines.map((l) => [
        l.key,
        choices(l).reduce((b, o) => (hop(start, o.pos) < hop(start, b.pos) || (hop(start, o.pos) === hop(start, b.pos) && o.price < b.price) ? o : b)),
      ]),
    ),
  ]
  let best: { a: Assign; e: ReturnType<typeof evaluate> } | null = null
  for (const init of inits) {
    let a = init
    let e = evaluate(lines, a, start, w)
    for (let round = 0; round < 40; round += 1) {
      let next: { a: Assign; e: typeof e } | null = null
      const consider = (b: Assign) => {
        const f = evaluate(lines, b, start, w)
        if (f.cost < (next?.e.cost ?? e.cost) - 1e-6) next = { a: b, e: f }
      }
      for (const l of lines)
        for (const o of choices(l)) {
          if (a.get(l.key)?.at === o.at) continue
          consider(new Map(a).set(l.key, o))
        }
      for (const at of places.keys()) {
        const b = new Map(a)
        let moved = false
        for (const l of lines) {
          const o = choices(l).find((x) => x.at === at)
          if (o && a.get(l.key)?.at !== at) {
            b.set(l.key, o)
            moved = true
          }
        }
        if (moved) consider(b)
      }
      if (!next) break
      a = (next as { a: Assign }).a
      e = (next as { e: typeof e }).e
    }
    if (!best || e.cost < best.e.cost) best = { a, e }
  }

  const stops: PlanStop[] = []
  if (best) {
    const { a, e } = best
    e.path.forEach((o, i) => {
      const buys = lines
        .filter((l) => a.get(l.key)?.at === o.at)
        .map((l) => {
          const offer = a.get(l.key)!
          const cheapest = Math.min(...l.offers.map((x) => x.price))
          return { line: l, offer, extra: (offer.price - cheapest) * l.qty }
        })
      stops.push({
        at: o.at,
        name: o.name,
        system: o.system,
        pos: o.pos,
        href: o.href,
        travel: hop(i ? e.path[i - 1].pos : start, o.pos),
        buys,
        subtotal: buys.reduce((t, b) => t + b.offer.price * b.line.qty, 0),
      })
    })
    // trade loads are sold after every purchase, terminals in the shortest order from the last stop
    let minutesAll = e.minutes
    let revenue = 0
    let tradeCost = 0
    const trades = lines.filter((l) => l.sell && a.get(l.key))
    const sellAt = new Map<string, CartOffer>()
    for (const l of trades) sellAt.set(l.sell!.at, l.sell!)
    let prev = e.path.length ? e.path[e.path.length - 1].pos : start
    for (const o of order(prev, [...sellAt.values()])) {
      const sells = trades.filter((l) => l.sell!.at === o.at).map((l) => ({ line: l, offer: l.sell!, revenue: l.sell!.price * l.qty }))
      const travel = hop(prev, o.pos)
      minutesAll += travel + STOP
      revenue += sells.reduce((t, x) => t + x.revenue, 0)
      stops.push({ at: `${o.at}#vente`, name: o.name, system: o.system, pos: o.pos, href: o.href, travel, buys: [], sells, subtotal: 0 })
      prev = o.pos
    }
    for (const l of trades) tradeCost += a.get(l.key)!.price * l.qty
    return { mode, stops, total: e.price, minutes: minutesAll, revenue, profit: revenue - tradeCost, missing }
  }
  return { mode, stops, total: 0, minutes: 0, revenue: 0, profit: 0, missing }
}
