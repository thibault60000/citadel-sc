import type { MountKind } from '@/lib/ships/ports'
import type { StatIcon } from './stat-glyph'

// glyph per power system (lib/ships/power.ts) and per gun mount (lib/ships/ports.ts)
export const POWER_GLYPH: Record<string, StatIcon> = {
  WeaponGun: 'dps',
  Shield: 'shield',
  FlightController: 'speed',
  WheeledController: 'garage',
  Cooler: 'cooler',
  Radar: 'cs',
  LifeSupportGenerator: 'crew',
  QuantumDrive: 'quantum',
  QuantumInterdictionGenerator: 'stealth',
  TractorBeam: 'tractor',
  TowingBeam: 'tractor',
  WeaponMining: 'ore',
  SalvageHead: 'salvage',
}

export const MOUNT_GLYPH: Record<MountKind, StatIcon> = {
  gimbal: 'mount',
  mount: 'mount',
  turret: 'turret',
  manned: 'turret',
  remote: 'turret',
  pdc: 'pdc',
  rack: 'rack',
  fixed: 'mount',
  arm: 'salvage',
}

// taller columns are unreadable, so all columns then count several pips per cell
const MAX_CELLS = 10
export const cellUnit = (most: number) => Math.max(1, Math.ceil(most / MAX_CELLS))
