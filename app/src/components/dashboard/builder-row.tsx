'use client'

import { dashModule, type DashEntity, type DashKind, type DashPart } from '@/lib/dashboard/kinds'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { Pic } from '../pic'

export function Row({
  k,
  e,
  part,
  on,
  next,
  pop,
  n,
  onClick,
  plain,
}: {
  k: DashKind
  e?: DashEntity
  part?: DashPart
  on: boolean
  // a ship to open (its parts come next): how many of them are on the board
  next?: number
  pop: boolean
  // the click it answers: a new one replays the tick, the row keeps its focus
  n: number
  onClick: () => void
  plain?: boolean
}) {
  const t = useT()
  const m = dashModule(k.module)!
  const name = part && plain ? t(part.label) : part && e ? `${e.title} · ${t(part.label)}` : e ? e.title : t(k.label)
  const opens = next !== undefined
  return (
    <button
      type="button"
      className={`dsb-row${on ? ' is-on' : ''}${pop ? ' is-pop' : ''}${opens ? ' is-next' : ''}`}
      aria-pressed={opens ? undefined : on}
      aria-label={
        opens
          ? t('{name} : choisir les parties de sa fiche', { name })
          : on
            ? t('{name} : sur ton tableau, cliquer pour le retirer', { name })
            : t('Ajouter {name}', { name })
      }
      title={opens ? t('Choisir les parties de sa fiche') : on ? t('Sur ton tableau · cliquer pour le retirer') : t('Ajouter à ton tableau')}
      onClick={onClick}
      style={{ '--tone': `var(--${m.tone})` }}
    >
      <span className="dsb-row-pic">
        {part && plain ? (
          <Icon name={part.icon} size={18} />
        ) : e?.image ? (
          <Pic src={e.image} alt="" icon={k.icon} width={80} />
        ) : (
          <Icon name={k.icon} size={18} />
        )}
      </span>
      <span className="dsb-row-text">
        <b>{name}</b>
        <small>{part && plain ? e?.title : e ? e.sub : t(k.hint)}</small>
      </span>
      {opens ? (
        <span className="dsb-row-next">
          {next ? <span className="dsb-kind-n">{t('{n} sur ton tableau', { n: next })}</span> : null}
          {t('Choisir les parties')} <Icon name="i-chevron" size={12} />
        </span>
      ) : on ? (
        <span className="dsb-on">
          <span className="dsb-on-yes">{t('Sur ton tableau')}</span>
          <span className="dsb-on-no">{t('Retirer')}</span>
        </span>
      ) : plain ? null : (
        <span className="dsb-row-kind">
          <Icon name={m.icon} size={12} /> {t(k.label)}
        </span>
      )}
      <span className={`dsb-row-add${opens ? ' is-hidden' : ''}`} aria-hidden="true" key={n}>
        <span className="dsb-row-plus">+</span>
        <span className="dsb-row-yes">
          <Icon name="i-check" size={14} />
        </span>
        <span className="dsb-row-no">×</span>
      </span>
    </button>
  )
}
