// the three signatures, one color each (validated together on the dark panel, see the guide page)
export const SIG = {
  em: { label: 'EM', name: 'Électromagnétique', color: '#9a5fe6' },
  ir: { label: 'IR', name: 'Infrarouge', color: '#d9661c' },
  cs: { label: 'CS', name: 'Section radar', color: '#1a9fb8' },
} as const

export type SigKey = keyof typeof SIG

// only what the guide's charts need
export interface SigShip {
  slug: string
  name: string
  size: number
  role: string
  // EM flying in SCM with the quantum drive asleep, and with it switched on (the game files' two cases)
  em: number
  emQd: number
  ir: number
  // largest of the three faces (length, width, height), as seen from that side
  cs: number
  // hull multiplier on every signature, 1 when unknown
  armor: number
}

export const PART_TYPES = [
  { id: 'power', label: 'Générateur' },
  { id: 'cooler', label: 'Refroidisseur' },
  { id: 'shield', label: 'Bouclier' },
  { id: 'quantum', label: 'Moteur quantique' },
] as const

export const PART_CLASSES = [
  { id: 'stealth', label: 'Furtif' },
  { id: 'civilian', label: 'Civil' },
  { id: 'competition', label: 'Compétition' },
  { id: 'industrial', label: 'Industriel' },
  { id: 'military', label: 'Militaire' },
] as const

export interface PartAverage {
  type: string
  size: number
  cls: string
  em: number
  ir: number | null
  n: number
}

// ---------------------------------------------------------------- the lab --

// The community rule of thumb (Doctrine radar guide): a radar notices you at
// about (your loudest signature - ambient noise) x its sensitivity, in metres. Only the loudest counts,
// they never add up. Since 4.7 the cross-section only shows up to an active ping, not to passive radar.
interface Radar {
  id: string
  label: string
  // sensitivity per signature, from the radar items of the game files (4.10)
  em: number
  ir: number
  cs: number
}

export const RADARS: Radar[] = [
  { id: 's1', label: 'Petit (S1)', em: 0.8, ir: 0.8, cs: 0.8 },
  { id: 's2', label: 'Moyen (S2)', em: 0.9, ir: 0.9, cs: 0.9 },
  { id: 's3', label: 'Grand (S3-S4)', em: 0.95, ir: 0.95, cs: 1 },
]

export const detectKm = (signature: number, sensitivity: number) => (Math.max(0, signature) * sensitivity) / 1000

// the hull multiplies every signature, the pilot cannot change it (4.10)
export const ARMOR: Record<string, number> = {
  'aegs-eclipse': 0.6,
  'aegs-sabre': 0.6,
  'anvl-hornet-f7cs-mk2': 0.72,
  'rsi-polaris': 0.8,
  'cnou-mustang-delta': 1.05,
  'rsi-zeus-es': 1.1,
  'aegs-gladius': 1.13,
  'anvl-hornet-f7cm': 1.13,
  'anvl-hornet-f7cm-mk2': 1.13,
  'misc-fury': 1.15,
  'aegs-sabre-peregrine': 1.2,
}
