// the nine refinery methods, what each trades (yield, time, fee) and the comparison for a batch of ore. The game
// publishes none of this and its tooltips are wrong. Ratings, times and fees for 32 SCU (4.10.2) and relative yields
// are the community's, credited on the page (best methods keep 100 %, middle 85 %, worst 70 % of what the best
// keep). The terminal's quote has the last word, the comparison says which method and the quote how much

type Rating = 1 | 2 | 3

interface RefiningMethod {
  id: string
  name: string
  // 3 = high yield, fast, cheap; 1 = low yield, slow, expensive
  yield: Rating
  speed: Rating
  cost: Rating
  // for 32 SCU of raw ore: minutes, aUEC
  minutes32: number
  fee32: number
}

export const METHODS: RefiningMethod[] = [
  { id: 'dinyx', name: 'Dinyx Solventation', yield: 3, speed: 1, cost: 3, minutes32: 19 * 60 + 12, fee32: 2560 },
  { id: 'ferron', name: 'Ferron Exchange', yield: 3, speed: 1, cost: 2, minutes32: 9 * 60 + 36, fee32: 3200 },
  { id: 'pyrometric', name: 'Pyrometric Chromalysis', yield: 3, speed: 1, cost: 1, minutes32: 9 * 60 + 36, fee32: 3584 },
  { id: 'electrostarolysis', name: 'Electrostarolysis', yield: 2, speed: 2, cost: 2, minutes32: 5 * 60 + 20, fee32: 3072 },
  { id: 'thermonatic', name: 'Thermonatic Deposition', yield: 2, speed: 1, cost: 3, minutes32: 9 * 60 + 36, fee32: 2816 },
  { id: 'gaskin', name: 'Gaskin Process', yield: 2, speed: 3, cost: 1, minutes32: 2 * 60 + 40, fee32: 3328 },
  { id: 'cormack', name: 'Cormack Method', yield: 1, speed: 3, cost: 2, minutes32: 2 * 60 + 40, fee32: 2944 },
  { id: 'kazen', name: 'Kazen Winnowing', yield: 1, speed: 2, cost: 3, minutes32: 5 * 60 + 20, fee32: 2816 },
  { id: 'xcr', name: 'XCR Reaction', yield: 1, speed: 3, cost: 1, minutes32: 48, fee32: 3840 },
]

export const method = (id: string) => METHODS.find((m) => m.id === id) ?? null

// share kept compared with the best methods
export const RELATIVE_YIELD: Record<Rating, number> = { 3: 1, 2: 0.85, 1: 0.7 }
// the share of raw ore the best methods turn into refined material (4.10.2): an estimate
export const BASE_YIELD = 0.45

export const RATING_LABEL: Record<'yield' | 'speed' | 'cost', Record<Rating, string>> = {
  yield: { 3: 'Haut', 2: 'Moyen', 1: 'Bas' },
  speed: { 3: 'Rapide', 2: 'Moyen', 1: 'Lent' },
  cost: { 3: 'Bas', 2: 'Moyen', 1: 'Élevé' },
}

interface MethodResult {
  m: RefiningMethod
  // SCU of refined material, aUEC it sells for, the fee, what is left, the wait in minutes and aUEC per hour of wait
  refined: number
  gross: number
  fee: number
  net: number
  minutes: number
  perHour: number
  // compared with the method that pays the most: 0 for itself, -0.15 for 15 % less
  vsBest: number
}

// a batch of raw ore at a refinery. `bonus` is that refinery's % for this ore (+5 = 5 % more refined), `price`
// the best aUEC per refined SCU. Times and fees scale from 32 SCU (the sites only give 32 SCU)
export function compareMethods(scu: number, price: number, bonus = 0): MethodResult[] {
  const rows = METHODS.map((m) => {
    const refined = scu * BASE_YIELD * RELATIVE_YIELD[m.yield] * (1 + bonus / 100)
    const gross = refined * price
    const fee = (m.fee32 * scu) / 32
    const minutes = (m.minutes32 * scu) / 32
    const net = gross - fee
    return { m, refined, gross, fee, net, minutes, perHour: minutes > 0 ? net / (minutes / 60) : 0, vsBest: 0 }
  })
  const best = Math.max(...rows.map((r) => r.net))
  return rows.map((r) => ({ ...r, vsBest: best > 0 ? r.net / best - 1 : 0 }))
}
