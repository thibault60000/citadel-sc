import Link from '@/components/link'
import type { Blueprint, CraftCost, CraftKind, CraftMaterial, MaterialSource } from '@/lib/crafting/types'
import { isRender } from '@/lib/images/key'
import { nb, RARITY_ORE } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { OwnedCheck } from './blueprint-owned'
import { OreGem } from './mining'
import { Pic } from './pic'
import { gameName } from '@/lib/game-name'
import '@/styles/cards.css'
import '@/styles/blueprint-owned.css'

export const KIND_LABEL: Record<CraftKind, string> = {
  helmet: 'Casque',
  core: 'Torse',
  arms: 'Bras',
  legs: 'Jambes',
  backpack: 'Sac à dos',
  undersuit: 'Combinaison',
  weapon: 'Arme',
  magazine: 'Chargeur',
  'ship-weapon': 'Arme de vaisseau',
  power: 'Centrale électrique',
  cooler: 'Refroidisseur',
  shield: 'Générateur de bouclier',
  quantum: 'Moteur quantique',
  radar: 'Radar',
  mining: 'Tête de minage',
  other: 'Divers',
}

// labels stay French here and are translated where shown, with t()

export const SHELF: { id: string; label: string; kinds: CraftKind[] }[] = [
  {
    id: 'armor',
    label: 'Armures',
    kinds: ['helmet', 'core', 'arms', 'legs', 'backpack', 'undersuit'],
  },
  { id: 'weapons', label: 'Armes', kinds: ['weapon'] },
  { id: 'magazines', label: 'Chargeurs', kinds: ['magazine'] },
  { id: 'ship-weapons', label: 'Armes de vaisseau', kinds: ['ship-weapon'] },
  {
    id: 'components',
    label: 'Composants',
    kinds: ['power', 'cooler', 'shield', 'quantum', 'radar'],
  },
  { id: 'mining', label: 'Minage et divers', kinds: ['mining', 'other'] },
]

export const SOURCE: Record<MaterialSource, { label: string; short: string; tone: string; glyph: string; hint: string }> = {
  ship: {
    label: 'Minage en vaisseau',
    short: 'Vaisseau',
    tone: 'amber',
    glyph: '⛏',
    hint: 'Prospector, MOLE ou Golem dans les champs de roches',
  },
  refine: {
    label: 'Puis raffinage',
    short: 'Raffinage',
    tone: 'violet',
    glyph: '⚗',
    hint: 'Dépose le minerai à une raffinerie de station : la qualité est conservée',
  },
  ground: {
    label: 'Minage ROC / ATLS GEO',
    short: 'ROC',
    tone: 'amber',
    glyph: '⛏',
    hint: 'Gemmes au sol, au véhicule ou en exosquelette',
  },
  fps: {
    label: 'À la main',
    short: 'À la main',
    tone: 'green',
    glyph: '✋',
    hint: 'Multi-outil avec embout OreBit, dans les grottes et au sol',
  },
  event: {
    label: 'Activité spéciale',
    short: 'Activité',
    tone: 'red',
    glyph: '★',
    hint: 'Ne se trouve que pendant une activité précise',
  },
  buy: {
    label: 'Achetable',
    short: 'Achat',
    tone: 'cyan',
    glyph: '🛒',
    hint: 'En vente au terminal de commerce (qualité standard)',
  },
  loot: {
    label: 'Butin',
    short: 'Butin',
    tone: 'red',
    glyph: '☠',
    hint: 'Se récupère sur des créatures ou dans des caisses',
  },
}

type Glyph = CraftKind
const PATHS: Record<Glyph, string> = {
  helmet: 'M14 34a18 18 0 0 1 36 0v8H14Zm4 8v8h28v-8M22 34h20',
  core: 'M20 12h24l8 10-6 6v26H18V28l-6-6Zm12 0v42',
  arms: 'M14 18h14v30H14Zm22 0h14v30H36Z',
  legs: 'M18 10h28v14l-4 30h-8l-2-28-2 28h-8l-4-30Z',
  backpack: 'M18 16h28a4 4 0 0 1 4 4v32H14V20a4 4 0 0 1 4-4Zm6 0v-4h16v4M20 32h24v12H20Z',
  undersuit: 'M24 8h16l6 12-4 4v32H22V24l-4-4Zm8 12v36',
  weapon: 'M8 26h38l6-4h4v8h-6l-4 4H30l-4 10h-8l2-10H8Z',
  magazine: 'M24 10h16l-2 44H26Zm2 12h12M26 32h12',
  'ship-weapon': 'M10 28h30l14-6v20l-14-6H10Zm6 0v8m8-8v8',
  power: 'M36 6 16 36h14l-4 22 22-32H34Z',
  cooler: 'M32 6v52M10 19l44 26M10 45l44-26M26 10l6 6 6-6M26 54l6-6 6 6',
  shield: 'M32 6 52 14v16c0 14-9 22-20 28C21 52 12 44 12 30V14Z',
  quantum: 'M32 32m-6 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0M32 12a20 20 0 1 1-20 20M32 52a20 20 0 1 1 20-20',
  radar: 'M32 32 50 14M32 32m-22 0a22 22 0 1 0 44 0 22 22 0 1 0-44 0M32 32m-11 0a11 11 0 1 0 22 0 11 11 0 1 0-22 0',
  mining: 'M12 52 34 30m-6-6 20-14 6 6-14 20Zm-8 2 12 12',
  other: 'M32 8 54 20v24L32 56 10 44V20Zm0 24 22-12M32 32 10 20m22 12v24',
}

// always a picture: the item render, else a drawn glyph of its kind
export function BlueprintArt({ b, size }: { b: Pick<Blueprint, 'image' | 'kind' | 'name'>; size?: number }) {
  return (
    // item renders sit on black: blend them into the blueprint grid
    <span className={`bp-art${isRender(b.image) ? ' bp-art--render' : ''}`} style={size ? { width: size, height: size } : undefined}>
      {b.image ? (
        <Pic src={b.image} alt={t(b.name)} icon="i-box" width={size ?? 320} />
      ) : (
        <svg
          viewBox="0 0 64 64"
          width="48%"
          height="48%"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d={PATHS[b.kind]} />
        </svg>
      )}
      {b.image ? null : <i className="pic-glow" aria-hidden="true" />}
    </span>
  )
}

// the picture of the material's ore or commodity, else the drawn crystal of its rarity
export function MaterialDot({ m, size = 22 }: { m: CraftMaterial; size?: number }) {
  const rarity = m.rarity ?? (m.sources.includes('loot') ? 'gem' : 'common')
  if (!m.image) return <OreGem rarity={rarity} size={size} />
  return (
    <span className="commo-thumb commo-thumb--photo ore-pic mat-pic" style={{ '--tint': RARITY_ORE[rarity]?.color, width: size, height: size }}>
      <Pic src={m.image} alt="" width={size} />
    </span>
  )
}

// recipes every player starts with (official 4.7 notes and current records)
export const STARTER = new Set(['p4-ar-rifle'])

export function howToGet(b: Pick<Blueprint, 'slug' | 'missionCount' | 'rep' | 'baseOf'>): { label: string; tone: string } {
  if (STARTER.has(b.slug)) return { label: t('Plan de départ'), tone: 'green' }
  if (b.missionCount)
    return {
      label: nb(b.missionCount, 'contrat'),
      tone: 'green',
    }
  if (b.rep) return { label: t('Réputation'), tone: 'violet' }
  if (b.baseOf) return { label: t('Variante'), tone: 'cyan' }
  return { label: t('Source inconnue'), tone: 'grey' }
}

const minutes = (s: number) =>
  s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` : `${s} s`
export const craftTime = minutes

// fields a card reads; the owned plans list sends only these to the browser
export type CardBlueprint = Pick<Blueprint, 'slug' | 'name' | 'nameFr' | 'kind' | 'size' | 'seconds' | 'image' | 'missionCount' | 'rep' | 'baseOf'> & {
  costs: Pick<CraftCost, 'slot' | 'material'>[]
}

export function BlueprintCard({ b, materials }: { b: CardBlueprint; materials: Map<string, CraftMaterial> }) {
  const get = howToGet(b)
  const name = gameName(b.name, b.nameFr)
  return (
    // the tick box sits beside the link, since a button cannot live inside it
    <div className="bp-cell">
      <Link href={`/crafting/${b.slug}`} className="card bp-card">
        <div className="bp-card-pic">
          <BlueprintArt b={b} />
          <span className={`bp-get bp-get--${get.tone}`}>{t(get.label)}</span>
        </div>
        <div className="bp-card-body">
          <p className="bp-kind">
            {t(KIND_LABEL[b.kind])}
            {b.size ? ` · T${b.size}` : ''} · {minutes(b.seconds)}
          </p>
          <h3>{name}</h3>
          <div className="bp-mats">
            {b.costs.map((c) => {
              const m = materials.get(c.material)
              return m ? (
                <span
                  key={`${c.slot}-${c.material}`}
                  className="bp-mat"
                  style={{
                    '--ore': RARITY_ORE[m.rarity ?? 'common']?.color,
                  }}
                >
                  <MaterialDot m={m} size={16} />
                  {t(m.nameFr)}
                </span>
              ) : null
            })}
          </div>
        </div>
      </Link>
      <OwnedCheck slug={b.slug} name={name} starter={STARTER.has(b.slug)} />
    </div>
  )
}
