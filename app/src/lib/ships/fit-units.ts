// the ship page's cards as the power grid sees them (components/ship-fit/), for server and browser alike
import type { Off } from './build'
import { msg } from '../../i18n/runtime'

// for the counts (« 3 canons », « 2 boucliers »), the same on both pages
export const HP_UNIT: Record<string, [string, string]> = {
  gun: [msg('canon'), msg('canons')],
  missile: [msg('missile'), msg('missiles')],
  mining: [msg('tête de minage'), msg('têtes de minage')],
  salvage: [msg('tête de salvage'), msg('têtes de salvage')],
  module: [msg('module'), msg('modules')],
  tractor: [msg('rayon tracteur'), msg('rayons tracteurs')],
  other: [msg('outil'), msg('outils')],
  part: [msg('pièce'), msg('pièces')],
  power: [msg('générateur'), msg('générateurs')],
  shield: [msg('bouclier'), msg('boucliers')],
  cooler: [msg('refroidisseur'), msg('refroidisseurs')],
  quantum: [msg('moteur quantique'), msg('moteurs quantiques')],
  jump: [msg('module de saut'), msg('modules de saut')],
  radar: [msg('radar'), msg('radars')],
  life: [msg('support de vie'), msg('supports de vie')],
  flight: [msg('contrôleur de vol'), msg('contrôleurs de vol')],
}

// count is how many parts a card stands for, units the grid units they fill
export interface FitUnits {
  id: string
  count: number
  units: { key: string; n: number }[]
  // index in the ship's build; split cards can show one card per mount
  slot?: number | null
  split?: boolean
}

// id of one mount's card in a split slot
export const unitId = (id: string, u: number) => `${id}#${u}`

// a split slot's card becomes one card per mount, each with its own switch
export function splitUnits(cards: FitUnits[], picks: Record<number, string | string[]>): FitUnits[] {
  return cards.flatMap((c) => {
    const pick = c.split && c.slot != null ? picks[c.slot] : undefined
    if (!Array.isArray(pick) || pick.length !== c.count) return [c]
    const powered = c.units.some((x) => x.key === `s${c.slot}`)
    return pick.map((_, u) => ({ id: unitId(c.id, u), count: 1, units: powered ? [{ key: `s${c.slot}.${u}`, n: 1 }] : [], slot: c.slot }))
  })
}

// parts switched off take the grid units their card stands for; units two cards share (the same part listed twice)
// count once
export function offOf(cards: FitUnits[], offs: Record<string, number>): Off {
  const out: Off = {}
  for (const c of cards) {
    let left = offs[c.id] ?? 0
    for (const u of c.units) {
      if (left <= 0) break
      const take = Math.min(left, u.n - (out[u.key] ?? 0))
      if (take > 0) {
        out[u.key] = (out[u.key] ?? 0) + take
        left -= take
      }
    }
  }
  return out
}

// for the power panel
export const fitUnits = (groups: { cards: FitUnits[] }[]): FitUnits[] =>
  groups.flatMap((g) => g.cards.map((c) => ({ id: c.id, count: c.count, units: c.units, slot: c.slot, ...(c.split ? { split: true } : {}) })))
