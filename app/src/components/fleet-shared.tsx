import Link from '@/components/link'
import type { FleetCatShip } from '@/lib/fleet/catalog'
import type { SharedFleet } from '@/lib/fleet/share'
import { ORIGIN_LABEL, type FleetBuild, type ShipOrigin } from '@/lib/fleet/model'
import { nb, num, shipSize } from '@/lib/ui'
import { intlLocale, t } from '@/i18n/runtime'
import { ImportShared } from './fleet-share'
import { Icon } from './icon'
import { Pic } from './pic'
import { StatGlyph } from './stat-glyph'
import '@/styles/fleet-shared.css'
import { shipUrlSlug } from '@/lib/ships/url'
import '@/styles/cards.css'

// « Flotte partagée », read only: flagship first, then the biggest ships
// identical duplicates show once with their count

interface SharedEntry {
  s: FleetCatShip
  nickname: string
  origin: ShipOrigin | null
  build: FleetBuild | null
  count: number
}

interface SharedView {
  owner: string
  entries: SharedEntry[]
  count: number
  flagship: FleetCatShip | null
  lead: FleetCatShip[]
  // the link as received, which « Ajouter à ma flotte » copies
  ships: SharedFleet['ships']
}

const bigFirst = (a: FleetCatShip, b: FleetCatShip) =>
  (b.size ?? 0) - (a.size ?? 0) || (b.msrp ?? 0) - (a.msrp ?? 0) || a.name.localeCompare(b.name, intlLocale())

export function sharedView(shared: SharedFleet, catalog: FleetCatShip[]): SharedView | null {
  const bySlug = new Map(catalog.map((s) => [s.slug, s]))
  const known = shared.ships.filter((x) => bySlug.has(x.slug))
  if (!known.length) return null
  const groups = new Map<string, SharedEntry>()
  for (const x of known) {
    const key = `${x.slug}|${x.nickname}|${x.build?.q ?? ''}|${x.origin ?? ''}`
    const g = groups.get(key)
    if (g) g.count += 1
    else groups.set(key, { s: bySlug.get(x.slug)!, nickname: x.nickname, origin: x.origin, build: x.build, count: 1 })
  }
  const entries = [...groups.values()].sort((a, b) => bigFirst(a.s, b.s))
  return {
    owner: shared.owner,
    entries,
    count: known.length,
    flagship: entries[0]?.s ?? null,
    lead: entries.slice(0, 4).map((e) => e.s),
    ships: known,
  }
}

export function SharedFleetView({ v }: { v: SharedView }) {
  const f = v.flagship
  return (
    <div className="fs">
      <header className="fs-hero">
        <div className="fs-hero-pic" aria-hidden="true">
          <Pic src={f?.image} alt="" icon="i-ship" width={1240} eager />
        </div>
        <div className="fs-hero-text">
          <p className="eyebrow">
            <Icon name="i-share" size={13} /> {t('Flotte partagée')}
          </p>
          <h1>{v.owner ? t('La flotte de {owner}', { owner: v.owner }) : t('Une flotte partagée')}</h1>
          <p className="fs-hero-sub">{nb(v.count, 'vaisseau', 'vaisseaux')}</p>
        </div>
      </header>

      <ul className="fs-grid">
        {v.entries.map((e, i) => (
          <SharedCard key={i} e={e} />
        ))}
      </ul>

      <aside className="fs-cta">
        <div>
          <h2>{t('Ta flotte à toi')}</h2>
          <p className="muted">{t('Ajoute ces vaisseaux à la tienne, ou monte ta flotte et partage-la de la même façon. Sans compte.')}</p>
        </div>
        <div className="fs-cta-actions">
          <ImportShared ships={v.ships} />
          <Link href="/fleet" className="btn btn--ghost">
            <Icon name="i-ship" size={15} /> {t('Ma flotte')}
          </Link>
        </div>
      </aside>
    </div>
  )
}

function SharedCard({ e }: { e: SharedEntry }) {
  const { s } = e
  return (
    <li className="fs-card">
      <Link href={`/ships/${shipUrlSlug(s.slug)}`} className="fs-card-pic">
        <Pic src={s.image} alt={s.name} icon="i-ship" width={400} />
        {e.count > 1 ? <span className="fs-count">×{e.count}</span> : null}
      </Link>
      <div className="fs-card-body">
        <div className="fs-card-title">
          <Link href={`/ships/${shipUrlSlug(s.slug)}`} className="fs-name">
            {s.name}
          </Link>
          {e.nickname ? <span className="fs-nick">« {e.nickname} »</span> : null}
        </div>
        <p className="fs-meta">{[s.maker, shipSize(s.size), s.role].filter(Boolean).join(' · ')}</p>
        <div className="fs-card-foot">
          <span className="fs-stats">
            <span title={t('Soute')}>
              <StatGlyph name="cargo" size={13} /> {s.cargo ? `${num(s.cargo)} SCU` : '—'}
            </span>
            <span title={t('Équipage max')}>
              <StatGlyph name="crew" size={13} /> {s.crew ?? 1}
            </span>
          </span>
          {e.build ? (
            <Link href={`/ships/${shipUrlSlug(s.slug)}?${e.build.q}#weapons`} className="fs-build" title={t('Ouvrir cette configuration')}>
              <Icon name="i-wrench" size={12} /> {t(e.build.label)}
            </Link>
          ) : e.origin ? (
            <span className="fs-origin">{t(ORIGIN_LABEL[e.origin])}</span>
          ) : null}
        </div>
      </div>
    </li>
  )
}
