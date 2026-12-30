import Link from '@/components/link'
import { cartOffers, offerAt } from '@/lib/cart/offers'
import type { CartItem } from '@/lib/cart/types'
import { itemHref, missionHref, placeHref, wikeloItemPage } from '@/lib/links'
import { nb, num } from '@/lib/ui'
import { itemSources, sourceLinks } from '@/lib/wikelo/sources'
import type { AcquisitionTable, Item, ItemSourceKind } from '@/lib/wikelo/types'
import { Icon, type IconName } from './icon'
import { BuySpot } from './buy-spot'
import { CartAdd } from './cart-buttons'
import { RouteAdvice } from './route-hint'
import { Chip } from './linked'
import { t } from '@/i18n/runtime'
import { gameName } from '@/lib/game-name'

const FLAGS: Record<string, string> = {
  buy: 'Achetable',
  loot: 'Butin',
  craft: 'Fabrication',
  pledge: 'Achat en argent réel',
  mine: 'Minage',
  harvest: 'Récolte',
  rent: 'Location',
  salvage: 'Salvage',
}

const TITLES: [RegExp, string][] = [
  [/^shops?$/i, 'Boutiques'],
  [/^rentals?$/i, 'Location'],
  [/ship mining/i, 'Minage en vaisseau'],
  [/fps mining|hand mining/i, 'Minage à pied'],
  [/vehicle mining|roc/i, 'Minage en véhicule'],
  [/^trade$/i, 'Où le vendre / l’acheter'],
  [/harvest/i, 'Récolte'],
  [/deposit/i, 'S’obtient en déposant (au choix)'],
  [/loot/i, 'Butin'],
]

function title(tb: AcquisitionTable) {
  if (!tb.title.trim() && tb.headers.some((h) => /^body$/i.test(h))) return t('Gisements')
  return t(TITLES.find(([re]) => re.test(tb.title))?.[1] ?? tb.title)
}

const BODY_TYPES: Record<string, string> = {
  Moon: 'Lune',
  Planet: 'Planète',
  Asteroid: 'Astéroïdes',
  Asteroid_ValidQT: 'Astéroïdes',
  Star: 'Étoile',
  Outpost: 'Avant-poste',
  PointOfInterest: 'Point d’intérêt',
  NavPoint: 'Balise',
}

// "1,890,000" and "14.9%" in the source tables, shown as French figures
function figure(v: string): string {
  const m = v.trim().match(/^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(%?)$/)
  if (!m) return BODY_TYPES[v] ? t(BODY_TYPES[v]) : v
  const n = Number(`${m[1].replace(/,/g, '')}${m[2] ?? ''}`)
  return m[3] ? `${num(n, 1)} %` : num(n, 2)
}

// generic source shop names ("Shop Sunset Mesa", "Admin - GrimHEX") in French
function placeLabel(v: string): string {
  return v
    .replace(/^Shop Terminal\s*-\s*/, `${t('Terminal de boutique')} · `)
    .replace(/^Shop\s+/, `${t('Boutique')} · `)
    .replace(/^Admin\s*-\s*/, `${t('Bureau d’administration')} · `)
}

// source notes left in the tables (missing data, or an English sentence)
const NOTE_RE = /UEX|^No .* data|\b(the|is|are|was|were|can|be|only|during|from|this|that|have|been|located|found|sold|available)\b/i
const isNote = (row: string[]) => row.length === 1 && (NOTE_RE.test(row[0]) || row[0].split(/\s+/).length > 6)

// a Wikelo special is not sold; the source tables list the base hull's shops and rentals
const isWikeloSpecial = (it: Item) => /\bwikelo\b/i.test(it.name) || /wikelo/i.test(it.id)

// first meaningful column as name, the rest as details
function Spot({ t: tb, row, cart }: { t: AcquisitionTable; row: string[]; cart: CartItem | null }) {
  if (row.length === 1) {
    // "50 MG Scrip" -> the quantity, then the item linked to its page
    const m = row[0].match(/^(\d[\d\s,.]*)\s+(.+)$/)
    const name = m ? m[2] : row[0]
    const href = itemHref(name)
    const body = (
      <>
        {m ? <b className="spot-qty">{m[1].trim()} ×</b> : null}
        <span>{name}</span>
      </>
    )
    return href ? (
      <Link href={href} className="spot spot--item">
        {body}
      </Link>
    ) : (
      <div className="spot spot--item">{body}</div>
    )
  }
  const h = tb.headers.map((x) => x.toLowerCase())
  const nameIdx = Math.max(h.indexOf('location'), h.indexOf('body'), h.indexOf('name'), 0)
  const price = ['buy', 'sell', 'rent'].map((k) => [k, row[h.indexOf(k)]] as const).filter(([, v]) => v && v !== '-')
  const rest = row.filter((_, i) => i !== nameIdx && !['buy', 'sell', 'rent'].includes(h[i]) && row[i] && row[i] !== '-')
  const system = h.includes('system') ? row[h.indexOf('system')] : null
  return (
    <BuySpot item={cart} offer={cart ? offerAt(cart.offers, row[nameIdx], system) : null} href={placeHref(row[nameIdx], system)}>
      <b>{placeLabel(row[nameIdx])}</b>
      {rest.length ? <span>{rest.map(figure).join(' · ')}</span> : null}
      {price.map(([k, v]) => (
        <div key={k} className="price">
          {k === 'buy' ? t('Achat') : k === 'sell' ? t('Vente') : t('Location')} {figure(v)} aUEC
        </div>
      ))}
    </BuySpot>
  )
}

// uses the system, location and buy price columns
function shopOffers(it: Item) {
  const tb = it.acquisition.tables.find((x) => /^shops?$/i.test(x.title))
  if (!tb) return []
  const h = tb.headers.map((x) => x.toLowerCase())
  const [si, li, bi] = [h.indexOf('system'), h.indexOf('location'), h.indexOf('buy')]
  if (si < 0 || li < 0 || bi < 0) return []
  return cartOffers(tb.rows.map((r) => ({ place: r[li], system: r[si] ?? null, price: Number((r[bi] ?? '').replace(/[^\d.]/g, '')) })))
}

// tables worth showing, with source notes removed
function shownTables(it: Item) {
  const special = isWikeloSpecial(it)
  return it.acquisition.tables
    .filter((tb) => !(special && /^(shops?|rentals?|trade)$/i.test(tb.title)))
    .map((tb) => ({ t: tb, rows: tb.rows.filter((r) => !isNote(r) && !(r.length === 1 && (/·/.test(r[0]) || (it.summaryFr && r[0].length > 40)))) }))
    .filter((x) => x.rows.length)
}

const flagsShown = (it: Item) => it.acquisition.flags.filter((f) => f.value === 'yes' && !(isWikeloSpecial(it) && ['buy', 'rent', 'pledge'].includes(f.key)))

// false when the block would be empty, so the page hides its section
export function hasWhere(it: Item): boolean {
  return Boolean(itemSources(it.id).length || it.places.length || flagsShown(it).length || it.acquisition.missions.length || shownTables(it).length)
}

export const SOURCE_KIND: Record<ItemSourceKind, { label: string; icon: IconName }> = {
  creature: { label: 'Créature', icon: 'i-target' },
  loot: { label: 'Butin', icon: 'i-box' },
  mission: { label: 'Contrat', icon: 'i-bookmark' },
  salvage: { label: 'Salvage', icon: 'i-recycle' },
  harvest: { label: 'Récolte', icon: 'i-gem' },
  event: { label: 'Événement', icon: 'i-event' },
  shop: { label: 'Boutique', icon: 'i-cart' },
  reward: { label: 'Récompense', icon: 'i-coins' },
}

// checked sources: what to do, then the places, contracts and zones to click
function Sources({ it, compact }: { it: Item; compact?: boolean }) {
  const list = itemSources(it.id).slice(0, compact ? 2 : 12)
  if (!list.length) return null
  return (
    <ul className="isrc">
      {list.map((s, i) => {
        const k = SOURCE_KIND[s.kind] ?? SOURCE_KIND.loot
        const links = sourceLinks(s)
        return (
          <li key={i} className={`isrc-item isrc--${s.kind}`}>
            <span className="isrc-icon" title={t(k.label)}>
              <Icon name={k.icon} size={16} />
            </span>
            <div className="isrc-body">
              <p>
                <b>{t(k.label)}</b>
                {s.confidence === 'probable' ? (
                  <span className="isrc-maybe" title={t('Signalé par la communauté, pas encore confirmé partout')}>
                    {t('à confirmer')}
                  </span>
                ) : null}
                <span>{t(s.text)}</span>
              </p>
              {links.length ? (
                <div className="chips">
                  {links.slice(0, compact ? 4 : 16).map((l) => (
                    <Chip key={l.label} href={l.href} tone={l.tone}>
                      {t(l.label)}
                    </Chip>
                  ))}
                </div>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function WhereToFind({ it, compact }: { it: Item; compact?: boolean }) {
  const a = it.acquisition
  const limit = compact ? 4 : 24
  const special = isWikeloSpecial(it)
  // checked sources replace the bare "loot / craft" flags, generic places and deposit list
  const checked = itemSources(it.id).length > 0
  const yes = checked ? [] : flagsShown(it)
  const offers = compact || special ? [] : shopOffers(it)
  const cart: CartItem | null = offers.length
    ? { key: `item:${it.id}`, kind: 'item', name: gameName(it.name, it.nameFr), href: wikeloItemPage(it), image: it.image, offers }
    : null
  return (
    <div className="where">
      <Sources it={it} compact={compact} />
      {it.places.length && !checked ? (
        <div className="where-row">
          <span>{t('Où')}</span>
          <div className="chips">
            {it.places.map((p) => (
              <Chip key={p} href={placeHref(p)} tone="chip--cyan">
                {p}
              </Chip>
            ))}
          </div>
        </div>
      ) : null}
      {yes.length ? (
        <div className="where-row">
          <span>{t('Comment')}</span>
          <div className="chips">
            {yes.map((f) => (
              <span key={f.key} className="chip chip--green">
                {t(FLAGS[f.key] ?? f.key)}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      {a.missions.length ? (
        <div className="where-row">
          <span>{t('Missions')}</span>
          <div className="chips">
            {a.missions.slice(0, compact ? 3 : 20).map((m) => (
              <Chip key={m} href={missionHref(m)} tone="chip--amber">
                {m}
              </Chip>
            ))}
            {compact && a.missions.length > 3 ? <span className="chip">+{a.missions.length - 3}</span> : null}
          </div>
        </div>
      ) : null}
      {shownTables(it)
        .filter(({ t: tb }) => !(checked && /deposit/i.test(tb.title)))
        .map(({ t: tb, rows }) => {
          return (
            <div key={tb.title} style={{ marginTop: 6 }}>
              <p className="eyebrow" style={{ fontSize: 11.5, marginBottom: 8 }}>
                {title(tb)}
                {rows.length > limit ? <span className="muted"> · {nb(rows.length, 'lieu', 'lieux')}</span> : null}
              </p>
              {cart && /^shops?$/i.test(tb.title) ? (
                <div className="where-cart">
                  <CartAdd item={cart} />
                  <RouteAdvice item={cart} />
                </div>
              ) : null}
              <div className="spots">
                {rows.slice(0, limit).map((r, i) => (
                  <Spot key={i} t={tb} row={r} cart={/^shops?$/i.test(tb.title) ? cart : null} />
                ))}
              </div>
            </div>
          )
        })}
    </div>
  )
}
