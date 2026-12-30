// the inventory is shared out between the followed wikelo contracts in priority order, so an item counted for one is
// not counted again for the next. Tested in tests/wikelo-progress.test.ts

export interface Order {
  id: string
  quantity: number | null
  unit: 'x' | 'SCU' | 'blueprint'
}

interface TrackedContract {
  id: string
  orders: Order[]
}

export type Inventory = Record<string, number>

export interface OrderLine {
  id: string
  need: number
  // given to this contract after the ones before it took their share
  got: number
  // whole stock of the item, shared or not
  have: number
}

export interface ContractProgress {
  id: string
  lines: OrderLine[]
  // 0 to 1, each item weighing the same whatever its quantity (50 favors and 1 helmet)
  ratio: number
  done: number
  ready: boolean
}

const need = (o: Order) => Math.max(1, o.quantity ?? 1)

export function shareOut(contracts: TrackedContract[], inv: Inventory): ContractProgress[] {
  const left: Inventory = { ...inv }
  return contracts.map((c) => {
    const lines = c.orders.map((o) => {
      const n = need(o)
      const got = Math.max(0, Math.min(n, left[o.id] ?? 0))
      left[o.id] = (left[o.id] ?? 0) - got
      return { id: o.id, need: n, got, have: inv[o.id] ?? 0 }
    })
    const done = lines.filter((l) => l.got >= l.need).length
    const ratio = lines.length ? lines.reduce((s, l) => s + l.got / l.need, 0) / lines.length : 0
    return { id: c.id, lines, ratio, done, ready: lines.length > 0 && done === lines.length }
  })
}

export interface Demand {
  id: string
  // all the followed contracts together
  need: number
  have: number
  missing: number
  // contracts asking for it, in priority order
  for: string[]
}

export function demand(contracts: TrackedContract[], inv: Inventory): Demand[] {
  const out = new Map<string, Demand>()
  for (const c of contracts)
    for (const o of c.orders) {
      const d = out.get(o.id) ?? { id: o.id, need: 0, have: inv[o.id] ?? 0, missing: 0, for: [] }
      d.need += need(o)
      if (!d.for.includes(c.id)) d.for.push(c.id)
      out.set(o.id, d)
    }
  return [...out.values()].map((d) => ({ ...d, missing: Math.max(0, d.need - d.have) }))
}

export function consume(inv: Inventory, orders: Order[]): Inventory {
  const next = { ...inv }
  for (const o of orders) {
    const v = Math.max(0, (next[o.id] ?? 0) - need(o))
    if (v) next[o.id] = v
    else delete next[o.id]
  }
  return next
}
