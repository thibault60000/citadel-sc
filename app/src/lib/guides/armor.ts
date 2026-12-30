// shapes shared by the server (armor-data.ts) and the browser lab

export type DamageKind = 'physical' | 'energy'

export const KIND: Record<DamageKind, { label: string; short: string; color: string }> = {
  physical: { label: 'Balistique', short: 'Bal.', color: '#ee8d45' },
  energy: { label: 'Énergie', short: 'Én.', color: '#55b4e0' },
}

export const SIZE_NAME = ['', 'Très petit', 'Petit', 'Moyen', 'Grand', 'Très grand', 'Capital']

// rapid fire spreads its damage over many light rounds, a cannon puts it in one heavy round
export type GunFamily = 'rapid' | 'cannon' | 'scatter' | 'other'
export const FAMILY: Record<GunFamily, { label: string; hint: string }> = {
  rapid: { label: 'Répéteurs et gatlings', hint: 'beaucoup de projectiles légers' },
  cannon: { label: 'Canons', hint: 'peu de projectiles lourds' },
  scatter: { label: 'Fusils à dispersion', hint: 'une gerbe de plombs, chacun compté à part' },
  other: { label: 'Autres', hint: 'faisceaux, armes à charge' },
}

export interface LabGun {
  slug: string
  name: string
  size: number
  kind: DamageKind
  family: GunFamily
  // one projectile (a pellet for scatterguns), the pellets of a shot, damage per second, armor depth (m)
  hit: number
  pellets: number
  dps: number | null
  pen: number | null
  sold: boolean
}

export interface LabShip {
  slug: string
  name: string
  size: number
  deflect: Record<DamageKind, number>
  // share of a hit the armor lets through to the hull, and how fast a hit wears the armor itself
  through: Record<DamageKind, number>
  wear: Record<DamageKind, number>
  armorHp: number | null
  shieldHp: number | null
}

// deflection thresholds of a size class (the middle ship and the spread)
export interface SizeTier {
  size: number
  n: number
  physical: { min: number; mid: number; max: number }
  energy: { min: number; mid: number; max: number }
  armorHp: number | null
  examples: string[]
}

// hp and regen as an index against the generators of the same size (100 = the middle one), delays in seconds
export interface ShieldClass {
  cls: string
  n: number
  hp: number
  regen: number
  delay: number
  down: number
}

// a hit below the threshold of whole armor is stopped; within a quarter above, the margin is thin
export function verdict(hit: number, threshold: number): 'deflect' | 'thin' | 'pierce' {
  if (hit < threshold) return 'deflect'
  return hit < threshold * 1.25 ? 'thin' : 'pierce'
}
