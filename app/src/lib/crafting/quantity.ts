import { num } from '../ui'
import type { CraftCost, CraftUnit } from './types'

// bulk materials count in SCU, gems and creature parts by the piece; never add the two
export const qty = (n: number, unit: CraftUnit) => (unit === 'unit' ? `× ${num(n)}` : `${num(n, 2)} SCU`)

export function totals(costs: CraftCost[]): { scu: number; pieces: number } {
  return costs.reduce((t, c) => (c.unit === 'unit' ? { ...t, pieces: t.pieces + c.quantity } : { ...t, scu: t.scu + c.quantity }), {
    scu: 0,
    pieces: 0,
  })
}
