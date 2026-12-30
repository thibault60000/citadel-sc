import type { Mission, MissionTag } from './missions/types'
import { MISSION_TYPES_FR } from './missions/type-names'
import { currentLang, intlLocale, t } from '@/i18n/runtime'

// numbers, dates and plurals follow the language of the page (src/i18n): "1 613" in French, "1,613" in English
const formats = new Map<string, Intl.NumberFormat>()
const nf = () => {
  const l = intlLocale()
  let f = formats.get(l)
  if (!f) formats.set(l, (f = new Intl.NumberFormat(l)))
  return f
}

export function num(n: number | null | undefined, digits = 0): string {
  if (n == null || !Number.isFinite(n)) return '—'
  return digits ? n.toLocaleString(intlLocale(), { maximumFractionDigits: digits }) : nf().format(Math.round(n))
}

// dollars, with cents when there are some ($30,60, never $30,6): "$275" for a round amount
export function dollars(n: number): string {
  if (!Number.isFinite(n)) return '—'
  const cents = Math.round(n * 100) % 100 !== 0
  return `$${n.toLocaleString(intlLocale(), { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`
}

// French keeps 0 and 1 singular ("0 objet", "1 jour", "2 objets"); the French words given are translated
export function plural(n: number, one: string, many = `${one}s`): string {
  const single = currentLang() === 'fr' ? Math.abs(n) < 2 : Math.abs(n) === 1
  return t(single ? one : many)
}

// nb(1613, 'plan') -> "1 613 plans"
export function nb(n: number, one: string, many?: string): string {
  return `${num(n)} ${plural(n, one, many)}`
}

// micro SCU, written the game's way (54K µSCU, 1,2 SCU)
export function microScu(v: number | null | undefined): string {
  if (!v) return '—'
  if (v >= 1e6) return `${num(v / 1e6, v >= 1e7 ? 1 : 2)} SCU`
  return v >= 1000 ? `${num(v / 1000, 1)}K µSCU` : `${num(v)} µSCU`
}

export function uec(min: number | null, max: number | null = min): string {
  if (min == null) return '—'
  const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toLocaleString(intlLocale(), { maximumFractionDigits: 2 })} M` : nf().format(n))
  return max != null && max !== min ? `${short(min)} – ${short(max)}` : short(min)
}

// a short month name in the page's language ("oct.", "Oct", "Okt.")
const monthName = (d: Date) => new Intl.DateTimeFormat(intlLocale(), { month: 'short', timeZone: 'UTC' }).format(d)
const dayAndMonth = (d: Date) => new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d)

export function dayMonth(d: Date): { day: number; month: string } {
  return { day: d.getUTCDate(), month: monthName(d) }
}

export function dateRange(a: Date, b: Date): string {
  const s = dayAndMonth(a)
  const sameDay = a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10)
  return sameDay ? s : `${s} → ${dayAndMonth(b)}`
}

export function untilParts(to: Date, now = new Date()) {
  const ms = Math.max(0, to.getTime() - now.getTime())
  return { days: Math.floor(ms / 864e5), hours: Math.floor((ms % 864e5) / 36e5), minutes: Math.floor((ms % 36e5) / 6e4) }
}

// `seen` in seconds since epoch; fresh up to 3 days, to check after 10 (the trade planner's own limit)
export function reportedAgo(seen: number | null | undefined, nowSec = Date.now() / 1000): { text: string; tone: 'fresh' | 'aging' | 'old' } | null {
  if (!seen) return null
  const days = Math.max(0, Math.floor((nowSec - seen) / 86400))
  const text = days === 0 ? t('relevé aujourd’hui') : days === 1 ? t('relevé hier') : t('relevé il y a {days} j', { days })
  return { text, tone: days <= 3 ? 'fresh' : days <= 10 ? 'aging' : 'old' }
}

export function inDays(to: Date, now = new Date()): string {
  const d = Math.ceil((to.getTime() - now.getTime()) / 864e5)
  if (d <= 0) return t("aujourd'hui")
  if (d === 1) return t('demain')
  return t('dans {d} jours', { d })
}

// the French label stored with the data; missionType() is the one shown, in the page's language
export function missionTypeFr(type: string): string {
  return MISSION_TYPES_FR[type] ?? type
}

export function missionIcon(t: string): string {
  if (/bounty|mercenary|pvp|priority/i.test(t)) return 'i-target'
  if (/mining/i.test(t)) return 'i-chip'
  if (/hauling|delivery|courier|collection/i.test(t)) return 'i-box'
  if (/investigation/i.test(t)) return 'i-search'
  if (/discovery|event/i.test(t)) return 'i-event'
  return 'i-compass'
}

export function qty(q: number | null, unit: 'x' | 'SCU' | 'blueprint'): string {
  if (unit === 'blueprint') return t('Plan')
  if (unit === 'SCU') return `${num(q, 2)} SCU`
  return `×${q ?? 1}`
}

export function initials(name: string): string {
  return name
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

const ITEM_TYPES: Record<string, string> = {
  'Flight ready': 'Vaisseau',
  Helmet: 'Casque',
  'Misc item': 'Objet',
  Magazine: 'Chargeur',
  'Leg armor': 'Jambières',
  'Torso armor': 'Plastron',
  'Arm armor': 'Brassards',
  Backpack: 'Sac à dos',
  'Personal weapon': 'Arme',
  Container: 'Conteneur',
  Shirt: 'Haut',
  Headgear: 'Couvre-chef',
  Mineral: 'Minéral',
  Undersuit: 'Combinaison',
  Metal: 'Métal',
  Food: 'Nourriture',
  Currency: 'Monnaie',
  'Unrefined ores': 'Minerai brut',
  Device: 'Appareil',
  Organic: 'Organique',
}

export function itemType(type: string | null): string | null {
  return type ? t(ITEM_TYPES[type] ?? type) : null
}

const RARITY: Record<string, [string, string]> = {
  Common: ['Commun', ''],
  Uncommon: ['Peu commun', 'chip--green'],
  Rare: ['Rare', 'chip--blue'],
  Epic: ['Épique', 'chip--violet'],
  Legendary: ['Légendaire', 'chip--amber'],
}

export function rarity(r: string | null): { label: string; tone: string } | null {
  if (!r || r === 'Common') return null
  const [label, tone] = RARITY[r] ?? [r, '']
  return { label: t(label), tone }
}

// ------------------------------------------------------------ missions --

export const TAGS: Record<MissionTag, { label: string; tone: string; icon: string }> = {
  fps: { label: 'FPS', tone: 'chip--red', icon: 'i-target' },
  space: { label: 'Combat spatial', tone: 'chip--violet', icon: 'i-ship' },
  bunker: { label: 'Bunker', tone: 'chip--red', icon: 'i-hex' },
  cave: { label: 'Grotte', tone: 'chip--amber', icon: 'i-compass' },
  outpost: { label: 'Avant-poste', tone: 'chip--amber', icon: 'i-compass' },
  asteroid: { label: 'Base astéroïde', tone: 'chip--amber', icon: 'i-compass' },
  station: { label: 'Station', tone: '', icon: 'i-compass' },
  derelict: { label: 'Épave', tone: 'chip--amber', icon: 'i-compass' },
  escort: { label: 'Escorte', tone: 'chip--violet', icon: 'i-ship' },
  defense: { label: 'Défense', tone: 'chip--violet', icon: 'i-target' },
  assassination: { label: 'Cible précise', tone: 'chip--red', icon: 'i-target' },
  bounty: { label: 'Prime', tone: 'chip--red', icon: 'i-target' },
  patrol: { label: 'Patrouille', tone: 'chip--violet', icon: 'i-compass' },
  sabotage: { label: 'Sabotage', tone: 'chip--red', icon: 'i-alert' },
  bombing: { label: 'Bombardiers', tone: 'chip--violet', icon: 'i-ship' },
  rescue: { label: 'Sauvetage', tone: 'chip--green', icon: 'i-search' },
  recovery: { label: 'Rapatriement', tone: 'chip--green', icon: 'i-box' },
  delivery: { label: 'Livraison', tone: 'chip--green', icon: 'i-box' },
  hauling: { label: 'Fret', tone: 'chip--green', icon: 'i-box' },
  mining: { label: 'Minage', tone: 'chip--amber', icon: 'i-chip' },
  salvage: { label: 'Salvage', tone: 'chip--amber', icon: 'i-chip' },
  refuel: { label: 'Ravitaillement', tone: '', icon: 'i-chip' },
  investigation: { label: 'Enquête', tone: '', icon: 'i-search' },
  repair: { label: 'Réparation', tone: '', icon: 'i-chip' },
  collection: { label: 'Collecte', tone: 'chip--amber', icon: 'i-box' },
  group: { label: 'Groupe', tone: 'chip--violet', icon: 'i-grid' },
}

// tags that say how the mission plays, shown first
export const PLAYSTYLE: MissionTag[] = ['fps', 'space', 'bunker', 'cave', 'derelict', 'asteroid', 'outpost']

export const DIFFICULTY = ['', 'Très facile', 'Facile', 'Moyenne', 'Difficile', 'Très difficile', 'Extrême']

export function difficultyLabel(levels: number[]): string | null {
  if (!levels.length) return null
  const lo = Math.min(...levels)
  const hi = Math.max(...levels)
  return lo === hi ? t(DIFFICULTY[lo]) : `${t(DIFFICULTY[lo])} → ${t(DIFFICULTY[hi])}`
}

const FACTIONS: Record<string, string> = {
  criminal: 'Criminels',
  ninetails: 'Nine Tails',
  vanduul: 'Vanduul',
  xenothreat: 'XenoThreat',
  pirate: 'Pirates',
  outlaw: 'Hors-la-loi',
}

export function faction(f: string | null): string {
  if (!f) return t('Hostiles')
  return t(FACTIONS[f.toLowerCase()] ?? f.charAt(0).toUpperCase() + f.slice(1))
}

// inside a sentence ("3 criminels"): common nouns lowercase, names (XenoThreat, Nine Tails) as they are
const COMMON_FACTIONS = new Set(['criminal', 'pirate', 'outlaw'])
export function factionInline(f: string | null): string {
  return !f || COMMON_FACTIONS.has(f.toLowerCase()) ? faction(f).toLowerCase() : faction(f)
}

// a pay worked out from the difficulty is close to the one of the game, which has the last word
export const missionReward = (m: Mission) => `${m.rewardComputed ? '≈ ' : ''}${uec(m.rewardMin, m.rewardMax)}`

// aUEC when the files say, else what the player earns instead
export function pay(m: Mission): string {
  if (m.rewardMin != null) return `${missionReward(m)} aUEC`
  if (m.items.length) return t('Payé en objets')
  if (m.tags.includes('mining') || m.tags.includes('salvage')) return t('Selon la récolte')
  if (m.illegal) return t('Butin à revendre')
  return t('Paie non précisée')
}

export function minutes(m: number | null): string | null {
  if (!m) return null
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} h ${r}` : `${h} h`
}

const WIKELO_RANKS: Record<string, string> = {
  Customer: 'Client',
  'Good Customer': 'Bon client',
  'Very Good Customer': 'Très bon client',
  'Best Customer': 'Meilleur client',
  'Very Best Customer': 'Client d’exception',
}

export function wikeloRank(r: string): string {
  return t(WIKELO_RANKS[r] ?? r)
}

// -------------------------------------------------------------- ships --

const CAREERS: Record<string, string> = {
  Combat: 'Combat',
  Transporter: 'Transport',
  Ground: 'Terrestre',
  Gunship: 'Canonnière',
  'Snub Fighter': 'Chasseur embarqué',
  'Multi-Role': 'Polyvalent',
  Industrial: 'Industriel',
  Exploration: 'Exploration',
  Support: 'Soutien',
  Competition: 'Course',
  Destroyer: 'Destroyer',
  Starter: 'Débutant',
  Multi: 'Polyvalent',
  // mining and salvage at once (the Hyun, 4.10.3)
  Generalist: 'Généraliste',
  'Ground Vehicle': 'Véhicule terrestre',
}

export function career(c: string | null): string | null {
  return c ? t(CAREERS[c] ?? c) : null
}

// accent colour and pictogram (icon sprite name), shared by the badges, the filters and the light of the ship pictures
const COMBAT = { color: '#ef7a6f', icon: 'i-target' }
const CAREER_STYLE: Record<string, { color: string; icon: string }> = {
  Combat: COMBAT,
  Destroyer: COMBAT,
  Gunship: COMBAT,
  'Snub Fighter': COMBAT,
  Transporter: { color: '#ee8d45', icon: 'i-box' },
  Transport: { color: '#ee8d45', icon: 'i-box' },
  Industrial: { color: '#ee8d45', icon: 'i-pick' },
  Exploration: { color: '#55b4e0', icon: 'i-compass' },
  Support: { color: '#74c27a', icon: 'i-shield' },
  Competition: { color: '#a890e8', icon: 'i-arrow-up' },
  'Multi-Role': { color: '#55b4e0', icon: 'i-grid' },
  Multi: { color: '#55b4e0', icon: 'i-grid' },
  Generalist: { color: '#55b4e0', icon: 'i-grid' },
  Starter: { color: '#55b4e0', icon: 'i-orbit' },
  Ground: { color: '#2dd4bf', icon: 'i-hex' },
  'Ground Vehicle': { color: '#2dd4bf', icon: 'i-hex' },
}
// a career is told apart by its pictogram, never its colour (design/HANGAR.md: colour belongs to the sections)
export const careerStyle = (c: string | null) => ({ color: 'var(--ink-2)', icon: ((c ? CAREER_STYLE[c] : undefined) ?? { icon: 'i-ship' }).icon })
// every ship lives in section B: its edge, when a card lights one, is the section's blue
export const careerGlow = (_c: string | null) => '#55b4e0'

export const SIZES = ['', 'Très petit', 'Petit', 'Moyen', 'Grand', 'Très grand', 'Capital']

export function shipSize(n: number | null): string | null {
  return n ? (SIZES[n] ? t(SIZES[n]) : t('Taille {n}', { n })) : null
}

export function compact(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—'
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} M`
  if (Math.abs(n) >= 1e4) return `${(n / 1e3).toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} k`
  return num(n)
}

export function status(s: string | null): string | null {
  if (!s) return null
  if (/flight.?ready/i.test(s)) return t('Pilotable')
  if (/concept/i.test(s)) return t('En concept')
  if (/production/i.test(s)) return t('En production')
  return s
}

// -------------------------------------------------------------- mining --

// Hangar tones (design/HANGAR.md §2): a chip, a hex colour for drawings and canvases, and a token that follows the
// light theme for the compact tiles and their legend. Gems stand out in plain ink
export const RARITY_ORE: Record<string, { label: string; tone: string; color: string; token: string }> = {
  legendary: { label: 'Légendaire', tone: 'chip--amber', color: '#ee8d45', token: 'amber' },
  epic: { label: 'Épique', tone: 'chip--violet', color: '#a890e8', token: 'violet' },
  rare: { label: 'Rare', tone: 'chip--blue', color: '#55b4e0', token: 'blue' },
  uncommon: { label: 'Peu commun', tone: 'chip--green', color: '#74c27a', token: 'green' },
  common: { label: 'Commun', tone: '', color: '#8c8577', token: 'ink-3' },
  gem: { label: 'Gemme', tone: 'chip--red', color: '#ece6d8', token: 'ink' },
}

export const METHOD_LABEL: Record<string, string> = {
  ship: 'Vaisseau',
  ground: 'Véhicule (ROC)',
  fps: 'À la main',
}

export function pct(x: number): string {
  const v = x * 100
  return v >= 10 ? `${Math.round(v)} %` : v >= 1 ? `${num(v, 1)} %` : '< 1 %'
}

// ---------------------------------------------------------------- gear --

export const RARITY_GEAR: Record<string, { label: string; tone: string; color: string }> = {
  Legendary: { label: 'Légendaire', tone: 'chip--amber', color: '#ee8d45' },
  Epic: { label: 'Épique', tone: 'chip--violet', color: '#a890e8' },
  Rare: { label: 'Rare', tone: 'chip--blue', color: '#55b4e0' },
  Uncommon: { label: 'Peu commun', tone: 'chip--green', color: '#74c27a' },
  Common: { label: 'Commun', tone: '', color: '#64748b' },
}
export const RARITY_ORDER = ['Legendary', 'Epic', 'Rare', 'Uncommon', 'Common']

export const PIECE_LABEL: Record<string, string> = {
  helmet: 'Casque',
  core: 'Torse',
  arms: 'Bras',
  legs: 'Jambes',
  backpack: 'Sac à dos',
  undersuit: 'Combinaison',
}

export const WEIGHT_LABEL: Record<string, string> = { light: 'Légère', medium: 'Moyenne', heavy: 'Lourde' }

const WEAPON_TYPES: Record<string, string> = {
  'Sniper Rifle': 'Fusil de précision',
  'Assault Rifle': "Fusil d'assaut",
  Rifle: 'Fusil',
  SMG: 'Mitraillette',
  LMG: 'Mitrailleuse légère',
  HMG: 'Mitrailleuse lourde',
  Shotgun: 'Fusil à pompe',
  Pistol: 'Pistolet',
  'Rocket Launcher': 'Lance-roquettes',
  'Missile Launcher': 'Lance-missiles',
  Launcher: 'Lance-roquettes',
  'Grenade Launcher': 'Lance-grenades',
  Railgun: 'Fusil électromagnétique',
  Knife: 'Couteau',
  Crossbow: 'Arbalète',
  Gadget: 'Gadget',
  'Frag Pistol': 'Pistolet à fragmentation',
  'Toy Pistol': 'Pistolet jouet',
  'Fire Extinguisher': 'Extincteur',
  'Medical Device': 'Appareil médical',
  'Tractor Beam': 'Rayon tracteur',
  Utility: 'Utilitaire',
}

export function weaponType(type: string | null): string | null {
  return type ? t(WEAPON_TYPES[type] ?? type) : null
}

const WEAPON_CLASS: Record<string, string> = {
  Ballistic: 'Balistique',
  Energy: 'Énergie',
  Laser: 'Laser',
  Electron: 'Électron',
  Plasma: 'Plasma',
  Distortion: 'Distorsion',
  Kinetic: 'Cinétique',
}

export function weaponClass(c: string | null): string | null {
  return c ? t(WEAPON_CLASS[c] ?? c) : null
}

// v is already turned so that higher is better. The top stays blue, the bottom turns red, amber between; values are
// often close (18 to 20 %), so bars or numbers alone look the same
type Tier = 'top' | 'mid' | 'low'
export function tierOf(v: number, min: number, max: number): Tier {
  if (max - min < 1e-9) return 'top'
  const t = (v - min) / (max - min)
  return t >= 0.75 ? 'top' : t >= 0.35 ? 'mid' : 'low'
}

// the list page's address with the filters in play, changed by `p`, empty ones left out
export const pageLink =
  (path: string, params: Record<string, string | undefined>) =>
  (p: Record<string, string | undefined> = {}): string => {
    const u = new URLSearchParams(Object.entries({ ...params, ...p }).filter((e): e is [string, string] => Boolean(e[1])))
    return `${path}${u.size ? `?${u}` : ''}`
  }
