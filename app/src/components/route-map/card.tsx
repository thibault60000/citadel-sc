'use client'

import Link from '@/components/link'
import { GAME_SERVICE, KIND_LABEL, SERVICE } from '@/lib/starmap/needs'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { G } from '../sketch-parts'
import { NARROW, type Poi, type Pt, type RouteStop } from './types'

interface CardData {
  at: Pt
  title: string
  href: string | null
  sub: string
  stop?: RouteStop
  poi?: Poi | null
  gate?: { other?: string; out?: boolean } | null
  body?: { kind: 'planet' | 'moon' }
}

// the small card of what the pointer or the finger is on
export function Card({
  card,
  w,
  h,
  sold,
  pinned,
  onList,
  onSwitch,
  onClose,
}: {
  card: CardData
  w: number
  h: number
  sold: { name: string; price: number }[]
  pinned: boolean
  onList: (at: string) => void
  onSwitch: (() => void) | null
  onClose: () => void
}) {
  const t = useT()
  const sheet = w < NARROW
  const cw = 270
  const left = card.at.x + 18 + cw > w - 8 ? Math.max(8, card.at.x - 18 - cw) : card.at.x + 18
  const top = Math.max(8, Math.min(h - 8 - 160, card.at.y - 40))
  const svc = card.poi?.services.filter((k) => SERVICE[k]) ?? []
  return (
    <div className={`rmap-card${sheet ? ' is-sheet' : ''}${pinned ? ' is-pinned' : ''}`} style={sheet ? undefined : { left, top, width: cw }}>
      <div className="rmap-card-head">
        {card.stop ? <span className="rmap-card-n">{card.stop.n}</span> : null}
        <div>
          <p className="rmap-card-kind">
            {card.stop
              ? t('Étape {n}', { n: card.stop.n })
              : card.gate
                ? card.gate.out
                  ? t('Saut vers {system}', { system: card.gate.other })
                  : t('Arrivée de {system}', { system: card.gate.other })
                : card.body
                  ? card.body.kind === 'moon'
                    ? t('Lune')
                    : t('Planète')
                  : card.poi
                    ? t(KIND_LABEL[card.poi.kind])
                    : ''}
            {card.stop && card.poi ? ` · ${t(KIND_LABEL[card.poi.kind])}` : ''}
          </p>
          <b className="rmap-card-name">{card.title}</b>
          <span className="rmap-card-sub">{card.sub}</span>
        </div>
        {pinned ? (
          <button type="button" className="rmap-card-x" onClick={onClose} aria-label={t('Fermer')}>
            ×
          </button>
        ) : null}
      </div>
      {svc.length ? (
        <span className="sm-svc rmap-card-svc">
          {svc.slice(0, 9).map((k) => (
            <span key={k} title={GAME_SERVICE[k]} className={k === 'armistice' ? 'is-safe' : undefined}>
              <G name={SERVICE[k].glyph} size={13} />
            </span>
          ))}
        </span>
      ) : null}
      {card.stop ? (
        <div className="rmap-card-buys">
          <p className="rmap-card-label">{card.stop.sell ? t('À revendre ici') : t('À acheter ici')}</p>
          <ul>
            {card.stop.buys.map((b) => (
              <li key={b.name}>
                <span>
                  {b.name}
                  {b.qty > 1 ? ` ×${b.qty}` : ''}
                </span>
                <b>{num(b.price)}</b>
              </li>
            ))}
          </ul>
        </div>
      ) : sold.length ? (
        <div className="rmap-card-buys is-alt">
          <p className="rmap-card-label">{t('Aussi vendu ici')}</p>
          <ul>
            {sold.slice(0, 4).map((b) => (
              <li key={b.name}>
                <span>{b.name}</span>
                <b>{num(b.price)}</b>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {pinned ? (
        <div className="rmap-card-links">
          {card.stop ? (
            <button type="button" onClick={() => onList(card.stop!.at)}>
              {t('Voir dans la liste')}
            </button>
          ) : null}
          {onSwitch ? (
            <button type="button" onClick={onSwitch}>
              {t('Passer à {system}', { system: card.gate?.other })} →
            </button>
          ) : null}
          {card.href ? <Link href={card.href}>{card.body ? t('Fiche complète') : t('Fiche du lieu')} →</Link> : null}
        </div>
      ) : null}
    </div>
  )
}
