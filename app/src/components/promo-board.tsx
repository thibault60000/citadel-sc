'use client'

import Link from '@/components/link'
import { useMemo, useState } from 'react'
import { GROUPS, KIND_LABEL, sortPromos, type PromoSort, type PromoView } from '@/lib/promos/board'
import type { PromoKind } from '@/lib/promos/types'
import { dollars as usd, nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { intlLocale, msg } from '@/i18n/runtime'
import { Icon, type IconName } from './icon'
import { Select } from './select'
import { Pic } from './pic'
import { RsiLink } from './rsi-link'
import { RSI_HANGAR_URL } from '@/lib/ccu/model'
import '@/styles/page-promos.css'

// store promotions as cards (picture, deal, Warbond mark, price, store link), filtered by kind and Warbond, three sorts
// plain data from the server page, nothing else is read

const KIND_ICON: Record<PromoKind, IconName> = {
  ship: 'i-ship',
  upgrade: 'i-arrow-up',
  pack: 'i-box',
  package: 'i-box',
  paint: 'i-gem',
  addon: 'i-wrench',
  gear: 'i-helmet',
}
const SORTS: [PromoSort, string, IconName][] = [
  ['deal', msg('Meilleures remises'), 'i-coins'],
  ['price', msg('Prix croissant'), 'i-arrow-up'],
  ['new', msg('Les plus récentes'), 'i-clock'],
]

export function PromoBoard({ promos }: { promos: PromoView[] }) {
  const t = useT()
  const [kind, setKind] = useState<PromoKind | 'all'>('all')
  const [wbOnly, setWbOnly] = useState(false)
  const [sort, setSort] = useState<PromoSort>('deal')
  const pool = useMemo(() => (wbOnly ? promos.filter((p) => p.warbond) : promos), [promos, wbOnly])
  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({
        ...g,
        items: sortPromos(
          pool.filter((p) => p.kind === g.kind),
          sort,
        ),
      })).filter((g) => g.items.length),
    [pool, sort],
  )
  const shown = kind === 'all' ? groups : groups.filter((g) => g.kind === kind)

  return (
    <div className="pb">
      <div className="pb-bar">
        <div className="pb-kinds" role="group" aria-label={t('Type de promotion')}>
          <button type="button" aria-pressed={kind === 'all'} className={kind === 'all' ? 'is-on' : ''} onClick={() => setKind('all')}>
            {t('Tout')} <span>{pool.length}</span>
          </button>
          {groups.map((g) => (
            <button key={g.kind} type="button" aria-pressed={kind === g.kind} className={kind === g.kind ? 'is-on' : ''} onClick={() => setKind(g.kind)}>
              {t(g.title)} <span>{g.items.length}</span>
            </button>
          ))}
        </div>
        <div className="pb-ctl">
          <button type="button" className={`pb-wb${wbOnly ? ' is-on' : ''}`} aria-pressed={wbOnly} onClick={() => setWbOnly((v) => !v)}>
            {t('Warbond seulement')}
          </button>
          <Select
            size="sm"
            className="pb-sort"
            prefix={t('Trier')}
            aria-label={t('Trier')}
            value={sort}
            onChange={setSort}
            options={SORTS.map(([k, label, icon]) => ({ value: k, label: t(label), icon }))}
          />
        </div>
      </div>

      {/* --n: cards wide per group, so small ones sit side by side on a wide screen (styles/wide-pages.css) */}
      {shown.map((g) => (
        <section key={g.kind} className="pb-group" aria-label={t(g.title)} style={{ '--n': Math.min(5, g.items.length) }}>
          <h2>
            {t(g.title)} <small>{g.items.length}</small>
          </h2>
          <div className="pb-grid">
            {g.items.map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </div>
        </section>
      ))}
      {!shown.length ? <p className="muted">{t('Aucune promotion ne correspond.')}</p> : null}
    </div>
  )
}

function Card({ p }: { p: PromoView }) {
  const t = useT()
  const since = new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(p.start))
  return (
    <article className={`pb-card${p.warbond ? ' is-wb' : ''}`}>
      <div className={`pb-pic${p.image ? '' : ' is-tile'}`}>
        {p.image ? (
          <Pic src={p.image} alt="" icon={KIND_ICON[p.kind]} width={460} />
        ) : (
          <span className="pb-tile" aria-hidden="true">
            <Icon name={KIND_ICON[p.kind]} size={40} />
          </span>
        )}
        <span className="pb-kind">{t(KIND_LABEL[p.kind])}</span>
        {p.percent ? <span className="pb-off">−{p.percent} %</span> : null}
        {p.warbond ? <span className="pb-ribbon">Warbond</span> : null}
      </div>
      <div className="pb-body">
        <h3>{p.kind === 'upgrade' ? t('Upgrade vers {name}', { name: p.name }) : p.name}</h3>
        <p className="pb-price">
          <b>{usd(p.price)}</b>
          {p.base ? <s>{usd(p.base)}</s> : null}
          {p.saved ? <em>{t('Tu économises {n}', { n: usd(p.saved) })}</em> : null}
        </p>
        {p.warbond ? <p className="pb-real">{t('Argent réel uniquement : le crédit boutique n’est pas accepté.')}</p> : null}
        <p className="pb-meta">
          {p.exact ? t('Depuis le {d} · {n}', { d: since, n: nb(p.days, 'jour') }) : t('Depuis au moins {n}', { n: nb(p.days, 'jour') })}
        </p>
        <div className="pb-go">
          {p.store ? (
            <a className="btn" href={p.store} target="_blank" rel="noopener noreferrer">
              {t('Voir dans la boutique')} <Icon name="i-external" size={13} />
            </a>
          ) : null}
          {p.kind === 'upgrade' ? (
            <RsiLink className="btn btn--ghost" href={RSI_HANGAR_URL} ship={p.name}>
              {t('Mon hangar RSI')} <Icon name="i-external" size={13} />
            </RsiLink>
          ) : null}
          {p.slug ? (
            <Link className="btn btn--ghost" href={`/ships/${p.slug}`}>
              {t('Fiche du vaisseau')}
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  )
}
