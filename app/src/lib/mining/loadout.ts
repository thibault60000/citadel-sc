// what a mining setup does to a rock: one or more ships, each laser with its modules, plus a gadget on the rock.
// How the game stacks modifiers (4.0.1 on, the rule Regolith's calculator followed):
//   - on one laser, modules add up and scale the laser: laser × (1 + Σ modules), for power and modifiers alike
//     (an Arbor +25 % resistance with two -15.5 % modules: 1.25 × (1 - 0.31) = 0.86)
//   - several lasers on one rock: powers add up, modifiers multiply, and the gadget multiplies too
// « Can it break? » uses the community calculators' formula (MineCalc, Regolith): the power a rock needs is
// mass / (1 - resistance) / 5, in the power the game shows on the laser. The game does not publish it, so it is an estimate
import type { MiningGadget, MiningGearFile, MiningLaser, MiningModule } from './gear-types'

// game data runs ship lasers hotter than their shop tooltip, and players see the tooltip
const TOOLTIP: Record<number, number> = { 0: 1, 1: 1 / 1.2381, 2: 1 / 1.2107 }
export const shownPower = (l: MiningLaser) => Math.round((l.powerMax ?? 0) * (TOOLTIP[l.size] ?? 1))
const shownMin = (l: MiningLaser) => (l.powerMin ?? 0) * (TOOLTIP[l.size] ?? 1)

const pct = (v: number | null | undefined) => (v ?? 0) / 100

// one laser and its modules, as power and the factors it applies to the rock (0.7 = the rock keeps 70 %)
interface LaserStats {
  laser: MiningLaser
  modules: MiningModule[]
  powerMin: number
  powerMax: number
  resistance: number
  instability: number
  window: number
  price: number
}

export function laserStats(laser: MiningLaser, modules: MiningModule[]): LaserStats {
  const sum = (k: 'power' | 'resistance' | 'instability' | 'optimalWindow') => modules.reduce((s, m) => s + pct(m[k]), 0)
  const power = 1 + sum('power')
  return {
    laser,
    modules,
    powerMin: shownMin(laser) * power,
    powerMax: shownPower(laser) * power,
    resistance: (1 + pct(laser.resistance)) * (1 + sum('resistance')),
    instability: (1 + pct(laser.instability)) * (1 + sum('instability')),
    window: (1 + pct(laser.optimalWindow)) * (1 + sum('optimalWindow')),
    price: (laser.price ?? 0) + modules.reduce((s, m) => s + (m.price ?? 0), 0),
  }
}

// every laser on the rock (one ship or a whole group) and the gadget
interface SetupStats {
  lasers: LaserStats[]
  powerMin: number
  powerMax: number
  resistance: number
  instability: number
  window: number
  price: number
}

export function setupStats(lasers: LaserStats[], gadget: MiningGadget | null): SetupStats {
  const prod = (k: 'resistance' | 'instability' | 'window') => lasers.reduce((x, l) => x * l[k], 1)
  const g = (v: number | null | undefined) => 1 + pct(v)
  return {
    lasers,
    // a group starts its lasers one by one, so the weakest alone is the least it can put on the rock
    powerMin: lasers.length ? Math.min(...lasers.map((l) => l.powerMin)) : 0,
    powerMax: lasers.reduce((s, l) => s + l.powerMax, 0),
    resistance: prod('resistance') * g(gadget?.resistance),
    instability: prod('instability') * g(gadget?.instability),
    window: prod('window') * g(gadget?.optimalWindow),
    price: lasers.reduce((s, l) => s + l.price, 0) + (gadget?.price ?? 0),
  }
}

// ---------------------------------------------------------------- the rock --

export interface Rock {
  // kg, as the scanner shows it
  mass: number
  // %, as the scanner shows it (0 to 100)
  resistance: number
  instability: number
  // the gadget was on the rock at scan time, so its effect is already in the numbers
  gadgetScanned?: boolean
}

export type BreakVerdict = 'ok' | 'tight' | 'over' | 'no'
type InstabilityBand = 'stable' | 'unstable' | 'extreme'

interface BreakCheck {
  // % of resistance left once the setup works on the rock, and the instability it has then
  resistance: number
  instability: number
  // null when resistance is 100 % or more and nothing breaks it
  required: number | null
  verdict: BreakVerdict
  band: InstabilityBand
  // the heaviest rock of this resistance the setup breaks, kg
  maxMass: number
}

const MASS_PER_POWER = 5

export function breakCheck(s: SetupStats, rock: Rock, gadget: MiningGadget | null): BreakCheck {
  // a gadget already counted by the scan is not counted twice
  const gadgetRes = rock.gadgetScanned && gadget ? 1 + pct(gadget.resistance) : 1
  const gadgetInst = rock.gadgetScanned && gadget ? 1 + pct(gadget.instability) : 1
  const resistance = Math.max(0, (rock.resistance * s.resistance) / gadgetRes)
  const instability = Math.max(0, (rock.instability * s.instability) / gadgetInst)
  const left = 1 - resistance / 100
  const required = left > 0 ? rock.mass / left / MASS_PER_POWER : null
  const maxMass = left > 0 ? s.powerMax * MASS_PER_POWER * left : 0
  const verdict: BreakVerdict =
    required == null || s.powerMax < required
      ? 'no'
      : s.powerMin > required
        ? 'over'
        : s.powerMax < required * 1.1 || s.powerMax > required * 2.5
          ? 'tight'
          : 'ok'
  const band: InstabilityBand = instability < 100 ? 'stable' : instability <= 300 ? 'unstable' : 'extreme'
  return { resistance, instability, required, verdict, band, maxMass }
}

// ------------------------------------------------------- saved setups --

// laser on each head and its modules (slugs in mining-gear.json)
export interface ShipSetup {
  vehicle: string
  heads: { laser: string | null; modules: string[] }[]
}

// the vehicle as sold, stock laser on every head, no module
export function stockSetup(gear: MiningGearFile, vehicle: string): ShipSetup | null {
  const v = gear.vehicles.find((x) => x.slug === vehicle)
  if (!v) return null
  return { vehicle, heads: v.heads.flatMap((h) => Array.from({ length: h.count }, () => ({ laser: h.stock, modules: [] }))) }
}

// one per laser it carries
export const headSizes = (gear: MiningGearFile, vehicle: string) =>
  gear.vehicles.find((x) => x.slug === vehicle)?.heads.flatMap((h) => Array.from({ length: h.count }, () => h.size)) ?? []

export function shipLasers(gear: MiningGearFile, ship: ShipSetup): LaserStats[] {
  const lasers = new Map(gear.lasers.map((l) => [l.slug, l]))
  const modules = new Map(gear.modules.map((m) => [m.slug, m]))
  return ship.heads.flatMap((h) => {
    const laser = h.laser ? lasers.get(h.laser) : undefined
    if (!laser) return []
    const mods = h.modules
      .map((m) => modules.get(m))
      .filter((m): m is MiningModule => Boolean(m))
      .slice(0, laser.moduleSlots)
    return [laserStats(laser, mods)]
  })
}
