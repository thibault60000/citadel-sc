import Link from '@/components/link'
import { commodityInfo, commodityPhoto, namesFr, oreForCommodity } from '@/lib/data'
import { sized } from '@/lib/images/key'
import type { TradeCommodity } from '@/lib/trade/types'
import { RARITY_ORE, num, reportedAgo } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { OreGem } from './mining'
import { Pic } from './pic'

type Glyph = 'ingot' | 'gem' | 'gas' | 'flask' | 'leaf' | 'cross' | 'pill' | 'bullet' | 'recycle' | 'cube' | 'gift' | 'drop' | 'flame' | 'sprout' | 'food'

// French label, tint (the Hangar tone of its shelf, see SHELVES), and a glyph when the game has no picture
const FAMILY: Record<string, { label: string; color: string; glyph: Glyph }> = {
  metal: { label: 'Métal', color: '#b3ac9c', glyph: 'ingot' },
  mineral: { label: 'Minéral', color: '#a890e8', glyph: 'gem' },
  gas: { label: 'Gaz', color: '#55b4e0', glyph: 'gas' },
  halogen: { label: 'Halogène', color: '#55b4e0', glyph: 'flask' },
  'raw materials': { label: 'Matière première', color: '#55b4e0', glyph: 'cube' },
  alloy: { label: 'Alliage', color: '#b3ac9c', glyph: 'ingot' },
  'man-made': { label: 'Manufacturé', color: '#ee8d45', glyph: 'cube' },
  crafting: { label: 'Fabrication', color: '#ee8d45', glyph: 'cube' },
  natural: { label: 'Naturel', color: '#74c27a', glyph: 'leaf' },
  animal: { label: 'Animal', color: '#74c27a', glyph: 'leaf' },
  organics: { label: 'Organique', color: '#74c27a', glyph: 'leaf' },
  agricultural: { label: 'Agricole', color: '#74c27a', glyph: 'sprout' },
  seed: { label: 'Semences', color: '#74c27a', glyph: 'sprout' },
  food: { label: 'Nourriture', color: '#74c27a', glyph: 'food' },
  commodity: { label: 'Nourriture', color: '#74c27a', glyph: 'food' },
  medical: { label: 'Médical', color: '#e5574a', glyph: 'cross' },
  drug: { label: 'Drogue', color: '#e5574a', glyph: 'pill' },
  vice: { label: 'Vice', color: '#e5574a', glyph: 'pill' },
  fuel: { label: 'Carburant', color: '#55b4e0', glyph: 'drop' },
  explosive: { label: 'Explosif', color: '#ee8d45', glyph: 'flame' },
  ammunition: { label: 'Munitions', color: '#8c8577', glyph: 'bullet' },
  scrap: { label: 'Salvage', color: '#ee8d45', glyph: 'recycle' },
  waste: { label: 'Déchets', color: '#ee8d45', glyph: 'recycle' },
  temporary: { label: 'Événement', color: '#8c8577', glyph: 'gift' },
  other: { label: 'Divers', color: '#8c8577', glyph: 'cube' },
}

export const family = (kind: string) => FAMILY[kind.toLowerCase()] ?? FAMILY.other

// a Hangar tone token (design/HANGAR.md §2), so it follows the light theme
type Tone = 'ink' | 'ink-2' | 'ink-3' | 'blue' | 'violet' | 'green' | 'amber' | 'red'

// list tabs: a handful of shelves rather than every game category, each with the tone of its compact tiles
// and legend (the family colours above match it)
export const SHELVES: { id: string; label: string; kinds: string[]; tone: Tone }[] = [
  { id: 'metaux', label: 'Métaux et alliages', kinds: ['metal', 'alloy'], tone: 'ink-2' },
  { id: 'mineraux', label: 'Minéraux et gemmes', kinds: ['mineral'], tone: 'violet' },
  { id: 'gaz', label: 'Gaz et chimie', kinds: ['gas', 'halogen', 'raw materials', 'fuel'], tone: 'blue' },
  { id: 'vivres', label: 'Vivres et agriculture', kinds: ['food', 'commodity', 'agricultural', 'seed'], tone: 'green' },
  { id: 'nature', label: 'Nature', kinds: ['natural', 'animal', 'organics'], tone: 'green' },
  { id: 'sante', label: 'Médical et drogues', kinds: ['medical', 'drug', 'vice'], tone: 'red' },
  { id: 'industrie', label: 'Industrie', kinds: ['man-made', 'crafting', 'scrap', 'waste', 'explosive'], tone: 'amber' },
  { id: 'divers', label: 'Divers', kinds: ['temporary', 'other', 'ammunition'], tone: 'ink-3' },
]
export const shelfOf = (kind: string) => SHELVES.find((x) => x.kinds.includes(kind.toLowerCase()))?.id ?? 'divers'
const shelfTone = (kind: string): Tone => SHELVES.find((x) => x.kinds.includes(kind.toLowerCase()))?.tone ?? 'ink-3'

const PATHS: Record<Glyph, string> = {
  ingot: 'M10 40 18 26h28l8 14Zm8-14 6-9h16l6 9',
  gem: 'M32 8 52 24 32 56 12 24Zm-20 16h40M24 24l8-16 8 16-8 32Z',
  gas: 'M24 14h16v6a12 12 0 0 1 6 10v20a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V30a12 12 0 0 1 6-10Zm4-6h8v6h-8',
  flask: 'M26 8h12M28 8v16L14 50a4 4 0 0 0 4 6h28a4 4 0 0 0 4-6L36 24V8M20 40h24',
  leaf: 'M14 50C14 24 30 12 52 12c0 24-14 38-38 38Zm0 0 22-22',
  cross: 'M26 10h12v16h16v12H38v16H26V38H10V26h16Z',
  pill: 'M20 44 44 20a9 9 0 0 1 13 13L33 57a9 9 0 0 1-13-13Zm12-12 12 12',
  bullet: 'M26 54V24c0-8 6-14 6-14s6 6 6 14v30Zm-4 0h20',
  recycle: 'M22 22 32 10l10 12M32 10v20M50 40l-6 16H30M44 56l-8-8M14 40l8 16h10M22 56l-8-14',
  cube: 'M32 8 54 20v24L32 56 10 44V20Zm0 24 22-12M32 32 10 20m22 12v24',
  gift: 'M12 26h40v10H12Zm4 10h32v20H16Zm16-10v30M32 26c-4-10-14-10-12-2 1 3 8 2 12 2Zm0 0c4-10 14-10 12-2-1 3-8 2-12 2Z',
  drop: 'M32 8C24 22 16 30 16 40a16 16 0 0 0 32 0c0-10-8-18-16-32Z',
  flame: 'M32 8c4 12 16 16 16 30a16 16 0 0 1-32 0c0-8 6-12 8-18 2 6 6 8 8 8 0-8-2-14 0-20Z',
  sprout: 'M32 56V30m0 0C32 18 22 12 12 12c0 12 8 18 20 18Zm0 0c0-10 8-16 20-16 0 10-8 16-20 16Z',
  food: 'M32 18c-4-6-14-6-16 4-3 14 8 34 16 34s19-20 16-34c-2-10-12-10-16-4Zm0 0c0-6 2-10 6-12',
}

function GlyphArt({ g }: { g: Glyph }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width="56%"
      height="56%"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={PATHS[g]} />
    </svg>
  )
}

// one plain picture for small thumbnails (lines view): render, else ore picture, else in-game icon
export function commodityPic(slug: string): string | null {
  return commodityPhoto(slug) ?? commodityInfo(slug)?.icon ?? null
}

// its ore's rarity when it is one, else its family's
function commodityTint(c: TradeCommodity): string {
  const ore = oreForCommodity(c.slug)
  return ore ? (RARITY_ORE[ore.rarity]?.color ?? family(c.kind).color) : family(c.kind).color
}

// always a picture: render, ore picture, in-game icon, ore crystal, then a drawn family glyph
// (src/lib/data/snapshot.ts already dropped crate renders)
export function CommodityThumb({ c, size = 64 }: { c: TradeCommodity; size?: number }) {
  const info = commodityInfo(c.slug)
  const ore = oreForCommodity(c.slug)
  const f = family(c.kind)
  const tint = commodityTint(c)
  const photo = commodityPhoto(c.slug)
  return (
    <span className={`commo-thumb${photo ? ' commo-thumb--photo' : ''}`} style={{ '--tint': tint, width: size, height: size }}>
      {photo ? (
        <Pic src={photo} alt="" icon="i-box" width={size} />
      ) : info?.icon ? (
        <img src={sized(info.icon, size * 2)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="commo-thumb-icon" />
      ) : ore ? (
        <OreGem rarity={ore.rarity} size={Math.round(size * 0.7)} />
      ) : (
        <GlyphArt g={f.glyph} />
      )}
      {photo ? null : <i className="pic-glow" aria-hidden="true" />}
    </span>
  )
}

export function CommodityCard({ c }: { c: TradeCommodity }) {
  const fr = namesFr()
  const b = c.buy[0]
  const s = c.sell[0]
  const f = family(c.kind)
  // the older of the two prices shown: the card is only as fresh as its weakest number
  const seen = [b?.seen, s?.seen].filter((x): x is number => Boolean(x))
  const age = reportedAgo(seen.length ? Math.min(...seen) : null)
  return (
    <Link href={`/trade/${c.slug}`} className="card commo-card" style={{ '--tint': f.color }}>
      <div className="commo-card-head">
        <CommodityThumb c={c} />
        <div className="commo-card-title">
          <h3>{t(fr[c.name] ?? c.name)}</h3>

          <span>
            {t(f.label)} · <span className="mono">{c.code}</span>
          </span>
        </div>
        {c.illegal ? (
          <span className="commo-flag commo-flag--red" title={t('Illégal')}>
            !
          </span>
        ) : null}
      </div>
      <div className="commo-card-prices">
        <div>
          <span>{t('Achat')}</span>
          <b>{b ? num(b.price) : '—'}</b>
        </div>
        <div>
          <span>{t('Vente')}</span>
          <b className="is-sell">{s ? num(s.price) : '—'}</b>
        </div>
      </div>
      <p className="commo-card-where">
        {s ? t('Meilleure vente : {place}', { place: s.place }) : b ? t('Achat : {place}', { place: b.place }) : t('Pas de prix relevé')}
      </p>
      {age ? (
        <p className={`commo-card-age is-${age.tone}`} title={t('Date du relevé le plus ancien parmi les deux prix affichés')}>
          <i aria-hidden="true" /> {t('Prix {age}', { age: age.text })}
        </p>
      ) : null}
    </Link>
  )
}

// compact view: the game's code (STEE, AGRI…) on a plate in its shelf tone, then best buy, best sell and margin
// no picture, so a whole shelf fits at a glance
export function CommodityTile({ c }: { c: TradeCommodity }) {
  const fr = namesFr()
  const b = c.buy[0]
  const s = c.sell[0]
  const margin = b && s ? s.price - b.price : null
  const name = t(fr[c.name] ?? c.name)
  return (
    <Link
      href={`/trade/${c.slug}`}
      className="commo-tile"
      style={{ '--tint': `var(--${shelfTone(c.kind)})` }}
      title={`${name} · ${t('Achat')} ${b ? num(b.price) : '—'} · ${t('Vente')} ${s ? num(s.price) : '—'}`}
    >
      <span className="sr-only">{name}</span>
      <b className="commo-tile-code" aria-hidden="true">
        {c.code}
      </b>
      {c.illegal ? (
        <i className="commo-tile-flag" title={t('Illégal')} aria-hidden="true">
          !
        </i>
      ) : null}
      <span className="commo-tile-prices" aria-hidden="true">
        <span>{b ? num(b.price) : '—'}</span>
        <span className="is-sell">{s ? num(s.price) : '—'}</span>
      </span>
      {margin == null ? null : (
        <span className={`commo-tile-margin ${margin > 0 ? 'is-up' : 'is-down'}`} aria-hidden="true">
          {margin > 0 ? '+' : ''}
          {num(margin)}
        </span>
      )}
    </Link>
  )
}
