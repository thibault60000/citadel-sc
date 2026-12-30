'use client'

import { MoreLink } from '@/components/link'
import { useMemo, useState } from 'react'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon } from './icon'
import { Pic } from './pic'

// ship chooser of « Ma cargaison »: fleet ships as picture tiles first, every other hauler behind a search

export interface ChoosableShip {
  slug: string
  name: string
  maker: string | null
  image: string | null
  scu: number
  // the biggest crate the hold takes
  crate: number
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const short = (s: ChoosableShip) =>
  s.name.replace(/^(Drake|MISC|RSI|Argo|Crusader|Anvil|Origin|Aegis|Banu|Consolidated Outland|Esperia|Tumbril|Greycat|Kruger|Aopoa|Mirai|Gatac|Aegis) /, '')
const LIMIT = 30

export function CargoShipSelect({
  ships,
  mine,
  current,
  onPick,
}: {
  ships: ChoosableShip[]
  mine: ChoosableShip[]
  current: ChoosableShip
  onPick: (slug: string) => void
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const hits = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean)
    return ships.filter((s) => words.every((w) => fold(`${s.name} ${s.maker ?? ''}`).includes(w)))
  }, [ships, q])
  const pick = (slug: string) => {
    onPick(slug)
    setOpen(false)
    setQ('')
  }

  return (
    <div className="csel">
      <div className="csel-now">
        <span className="csel-pic">
          <Pic src={current.image} alt="" icon="i-ship" width={160} />
        </span>
        <div className="csel-now-text">
          <span className="eyebrow">{t('Vaisseau')}</span>
          <b>{current.name}</b>
          <small className="muted">
            {num(current.scu)} SCU · {t('caisses jusqu’à {n} SCU', { n: current.crate })}
          </small>
        </div>
      </div>

      <div className="csel-mine">
        <p className="eyebrow">{t('Ma flotte')}</p>
        {mine.length ? (
          <ul className="csel-tiles">
            {mine.map((s) => (
              <li key={s.slug}>
                <button
                  type="button"
                  className={`csel-tile${s.slug === current.slug ? ' is-on' : ''}`}
                  aria-pressed={s.slug === current.slug}
                  onClick={() => pick(s.slug)}
                  title={s.name}
                >
                  <span className="csel-pic">
                    <Pic src={s.image} alt="" icon="i-ship" width={160} />
                  </span>
                  <b>{short(s)}</b>
                  <small>{num(s.scu)} SCU</small>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="csel-empty muted">
            {t('Ajoute tes vaisseaux de transport à ta flotte pour les retrouver ici d’un clic.')} <MoreLink href="/fleet">{t('Ma flotte')}</MoreLink>
          </p>
        )}
      </div>

      <div className="csel-all">
        <button type="button" className="btn btn--ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name="i-search" size={14} /> {open ? t('Fermer la liste') : t('Chercher un autre vaisseau')}
        </button>
        {open ? (
          <div className="csel-panel">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('Cutlass, Freelancer, Hull C…')}
              aria-label={t('Chercher un vaisseau')}
              autoFocus
            />
            <ul className="csel-rows">
              {hits.slice(0, LIMIT).map((s) => (
                <li key={s.slug}>
                  <button type="button" className={s.slug === current.slug ? 'is-on' : ''} onClick={() => pick(s.slug)}>
                    <span className="csel-pic csel-pic--sm">
                      <Pic src={s.image} alt="" icon="i-ship" width={96} />
                    </span>
                    <span className="csel-row-name">
                      <b>{s.name}</b>
                    </span>
                    <span className="csel-row-scu">{num(s.scu)} SCU</span>
                  </button>
                </li>
              ))}
            </ul>
            {hits.length > LIMIT ? <p className="muted csel-more">{t('{n} autres : précise ta recherche.', { n: hits.length - LIMIT })}</p> : null}
            {!hits.length ? <p className="muted csel-more">{t('Aucun vaisseau ne correspond.')}</p> : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
