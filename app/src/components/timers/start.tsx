'use client'

import Link from '@/components/link'
import { useState } from 'react'
import { useDefs } from '@/lib/timers/custom'
import { span, startTimer } from '@/lib/timers/store'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { Duration } from './forms'

// « Lancer le chrono » starts at once when there is nothing to ask, else opens a small name and duration form
// `label` and `s` from the page (a contract and its cooldown) skip the form
export function TimerStart({ id, label, s, compact = false }: { id: string; label?: string; s?: number; compact?: boolean }) {
  const t = useT()
  const { byId } = useDefs()
  const def = byId(id)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [secs, setSecs] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  if (!def || def.global) return null
  const ask = !label && (Boolean(def.multi) || Boolean(def.custom))
  const dur = secs ?? def.s ?? 600

  const go = (opts: { s?: number; label?: string }) => {
    startTimer(def, opts)
    setOpen(false)
    setName('')
    setSecs(null)
    setDone(true)
    setTimeout(() => setDone(false), 2600)
  }

  if (done)
    return (
      <span className={`tm-start is-done${compact ? ' is-compact' : ''}`} role="status">
        <Icon name="i-check" size={15} /> {t('Chrono lancé')}
        <Link href="/timers">{t('voir')}</Link>
      </span>
    )
  if (!open || !ask)
    return (
      <button
        type="button"
        className={`tm-start${compact ? ' is-compact' : ''}`}
        onClick={() => (ask ? setOpen(true) : go({ s: s ?? def.s, label }))}
        title={t(def.trigger)}
      >
        <Icon name="i-clock" size={15} />
        {compact ? t('Chrono') : t('Lancer le chrono')}
        {!ask && (s ?? def.s) ? <em>{span(s ?? def.s ?? 0)}</em> : null}
      </button>
    )
  return (
    <form
      className="tm-form"
      onSubmit={(e) => {
        e.preventDefault()
        go({ s: def.custom ? dur : undefined, label: name })
      }}
    >
      {def.multi ? (
        <label className="tm-field">
          <span>{t(def.multi)}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Facultatif')} maxLength={40} autoFocus />
        </label>
      ) : null}
      {def.custom ? (
        <div className="tm-field">
          <span>{t('Durée')}</span>
          {def.presets?.length ? (
            <div className="tm-presets">
              {def.presets.map(([l, v]) => (
                <button key={l} type="button" className={`chip chip--link${dur === v ? ' is-on' : ''}`} onClick={() => setSecs(v)}>
                  {t(l)}
                </button>
              ))}
            </div>
          ) : null}
          <Duration value={dur} onChange={setSecs} />
        </div>
      ) : null}
      <div className="tm-form-go">
        <button type="submit" className="btn" disabled={def.custom && dur <= 0}>
          <Icon name="i-clock" size={16} /> {t('Lancer')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>
          {t('Annuler')}
        </button>
      </div>
    </form>
  )
}
