import type { PartStats, PartType } from '../play/types'
import { t } from '../../i18n/runtime'
import { v, type BuildData, type BuildPart, type Picks } from './build'

export type ThemeKey = 'combat' | 'furtif' | 'transport' | 'exploration' | 'soutien'

// the kinds of guns a combat build can be narrowed to (the damage the game files give each gun)
export type GunKind = 'energy' | 'physical' | 'distortion'
export const GUN_KINDS: { key: GunKind; label: string }[] = [
  { key: 'energy', label: 'Énergie' },
  { key: 'physical', label: 'Balistique' },
  { key: 'distortion', label: 'Distorsion' },
]
const gunKind = (p: BuildPart): GunKind | null => {
  const k = (p.stats.damage ?? '').split(' · ').at(-1)
  return GUN_KINDS.some((x) => x.key === k) ? (k as GunKind) : null
}
export const gunKinds = (d: BuildData): GunKind[] => {
  const seen = new Set<GunKind>()
  for (const s of d.slots) {
    if (s.type !== 'gun') continue
    for (const o of s.options) {
      const k = d.parts[o] && gunKind(d.parts[o])
      if (k) seen.add(k)
    }
  }
  return GUN_KINDS.map((x) => x.key).filter((k) => seen.has(k))
}

// a score per part type, higher is better; a type with no rule keeps the stock part
type Rule = (st: PartStats) => number
const sig = (st: PartStats) => v(st.em) + v(st.ir)

interface Theme {
  key: ThemeKey
  label: string
  // a few words on the card, the whole idea under the cards once applied
  short: string
  hint: string
  rules: Partial<Record<PartType, Rule>>
}

export const THEMES: Theme[] = [
  {
    key: 'combat',
    label: 'Combat',
    short: 'Dégâts, bouclier et énergie',
    hint: 'Le plus de dégâts à bonne portée et de bouclier, l’énergie et le froid pour tenir, la visée la plus longue',
    rules: {
      // a shotgun's numbers look great on paper, so damage counts for less below 1,8 km of reach
      gun: (s) => v(s.dps) * Math.min(1, v(s.range) / 1800),
      shield: (s) => v(s.hp) + v(s.regen) * 2,
      power: (s) => v(s.segments),
      cooler: (s) => v(s.coolant),
      quantum: (s) => -v(s.qSpool),
      radar: (s) => v(s.aimMax),
      missile: (s) => v(s.oDmg),
    },
  },
  {
    key: 'furtif',
    label: 'Furtif',
    short: 'Signatures EM et IR au plus bas',
    hint: 'Les pièces les plus discrètes (EM et IR), sans toucher aux canons',
    rules: {
      shield: (s) => -sig(s),
      power: (s) => -sig(s),
      cooler: (s) => -sig(s),
      quantum: (s) => -sig(s),
      radar: (s) => -sig(s),
    },
  },
  {
    key: 'transport',
    label: 'Transport',
    short: 'Saut rapide, bouclier solide',
    hint: 'Saut quantique le plus rapide et bouclier solide pour arriver à bon port ; canons de série',
    rules: {
      quantum: (s) => v(s.qSpeed),
      shield: (s) => v(s.hp) + v(s.regen) * 2,
      power: (s) => v(s.segments),
      cooler: (s) => v(s.coolant),
    },
  },
  {
    key: 'exploration',
    label: 'Exploration',
    short: 'Autonomie quantique et discrétion',
    hint: 'Le moteur quantique qui va le plus loin, des pièces discrètes et un bouclier qui se refait vite',
    rules: {
      quantum: (s) => -v(s.qFuel) * 1e6 + v(s.qSpeed) / 1e3,
      shield: (s) => v(s.regen),
      power: (s) => -sig(s),
      cooler: (s) => -sig(s),
      radar: (s) => v(s.aimMax),
    },
  },
  {
    key: 'soutien',
    label: 'Soutien',
    short: 'Endurance et régénération',
    hint: 'Durer et arriver vite : bouclier qui se régénère, énergie, refroidissement et pièces robustes ; canons de série',
    rules: {
      shield: (s) => v(s.regen) * 5 + v(s.hp) / 10,
      power: (s) => v(s.segments) * 1000 + v(s.health),
      cooler: (s) => v(s.coolant) * 1000 + v(s.health),
      quantum: (s) => v(s.qSpeed),
    },
  },
]

// ------------------------------------------------------------- coherence --

interface ThemeFit {
  ok: boolean
  // why the profile does not fit this ship, in a few words
  why?: string
}

const TRANSPORT_CAREERS = new Set(['Transporter', 'Transport'])
const COMBAT_CAREERS = new Set(['Combat', 'Destroyer', 'Gunship', 'Snub Fighter'])
// below this a hold carries a few crates, not a load, and a transport build would be a fighter wasting its slots
const HOLD = 16

// a profile only where it means something: no transport build without a hold, no stealth for a ship the size of a
// building, no exploration without a quantum drive, no combat without guns
export function themeFit(d: BuildData, key: ThemeKey): ThemeFit {
  const has = (type: PartType) => d.slots.some((s) => s.type === type)
  const { size, cargo, career } = d.ship
  const hold = cargo ?? 0
  switch (key) {
    case 'combat':
      return has('gun') ? { ok: true } : { ok: false, why: t('Aucune arme à équiper') }
    case 'furtif':
      return (size ?? 0) >= 5 ? { ok: false, why: t('Trop massif pour passer inaperçu') } : { ok: true }
    case 'transport':
      if (!hold) return { ok: false, why: t('Pas de soute') }
      if (hold < HOLD && !(TRANSPORT_CAREERS.has(career ?? '') && hold >= 6)) return { ok: false, why: t('Soute de {hold} SCU, trop petite', { hold }) }
      return { ok: true }
    case 'exploration':
      return has('quantum') ? { ok: true } : { ok: false, why: t('Pas de moteur quantique') }
    case 'soutien':
      return has('shield') || has('power') || has('cooler') ? { ok: true } : { ok: false, why: t('Rien à renforcer') }
  }
}

// the profile the ship was built for, when it has one that fits
export function advisedTheme(d: BuildData): ThemeKey | null {
  const { career, role } = d.ship
  const want: ThemeKey | null = /furtif/i.test(role ?? '')
    ? 'furtif'
    : COMBAT_CAREERS.has(career ?? '')
      ? 'combat'
      : TRANSPORT_CAREERS.has(career ?? '')
        ? 'transport'
        : career === 'Exploration'
          ? 'exploration'
          : career === 'Support' || career === 'Industrial'
            ? 'soutien'
            : null
  return want && themeFit(d, want).ok ? want : null
}

// the best part of each slot for a theme, among those sold in shops when there are some (a build to buy at once),
// the stock part winning a tie (nothing to buy)
export function themePicks(d: BuildData, key: ThemeKey, weapon: GunKind | null = null): Picks {
  const theme = THEMES.find((t) => t.key === key)
  const picks: Picks = {}
  if (!theme) return picks
  d.slots.forEach((s, i) => {
    const rule = theme.rules[s.type]
    if (!rule) return
    // narrowed to one kind of gun, no other gun is considered; with none of that kind the stock gun stays
    const narrow = key === 'combat' && s.type === 'gun' && weapon
    const all = s.options.map((slug) => d.parts[slug]).filter((p) => p && (!narrow || gunKind(p) === weapon))
    if (!all.length) return
    const sold = all.filter((p) => p.offers.length || p.slug === s.stock)
    const pool = sold.some((p) => p.slug !== s.stock) ? sold : all
    let best: BuildPart | null = null
    let score = -Infinity
    for (const p of pool) {
      const x = rule(p.stats)
      const better = x > score + 1e-9 || (Math.abs(x - score) <= 1e-9 && p.slug === s.stock)
      if (better) {
        best = p
        score = x
      }
    }
    if (best && best.slug !== s.stock) picks[i] = best.slug
  })
  return picks
}
