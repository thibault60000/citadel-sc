'use client'

import Link from '@/components/link'
import { useState } from 'react'
import { clock, restartTimer, stopTimer, syncTimer, timerState } from '@/lib/timers/store'
import type { RunningTimer, TimerDef, TimerTone } from '@/lib/timers/types'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { SyncForm } from './forms'
import { at } from './shared'

function Ring({ progress, tone, children }: { progress: number; tone: TimerTone; children: React.ReactNode }) {
  const r = 44
  const c = 2 * Math.PI * r
  return (
    <div className={`tm-ring tone-${tone}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={r} className="tm-ring-bg" />
        <circle cx="50" cy="50" r={r} className="tm-ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))} />
      </svg>
      <div className="tm-ring-in">{children}</div>
    </div>
  )
}

export function RunCard({ run, def, now, compact = false }: { run: RunningTimer; def: TimerDef; now: number; compact?: boolean }) {
  const t = useT()
  const st = timerState(def, run, now)
  const [sync, setSync] = useState(false)
  const tone: TimerTone = st.done ? 'green' : (st.phase?.tone ?? (st.left < 60 ? 'amber' : 'cyan'))
  return (
    <article className={`tm-card tone-${tone}${st.done ? ' is-done' : ''}${compact ? ' is-compact' : ''}`}>
      <Ring progress={st.done ? 1 : st.progress} tone={tone}>
        {st.done ? (
          <>
            <Icon name="i-check" size={22} />
            <span>{t('Prêt')}</span>
          </>
        ) : (
          <>
            <b className={st.phaseLeft >= 3600 ? 'is-long' : undefined}>{clock(st.phaseLeft)}</b>
            {st.phase ? <span>{def.loop ? t('phase') : t('reste')}</span> : <span>{t('reste')}</span>}
          </>
        )}
      </Ring>
      <div className="tm-card-main">
        {compact ? null : <p className="tm-card-kicker">{t(def.where)}</p>}
        <h3>
          {def.href ? <Link href={def.href}>{t(def.name)}</Link> : t(def.name)}
          {run.label ? <em> · {run.label}</em> : null}
        </h3>
        {st.done ? (
          <p className="tm-card-phase">{st.edge ? t('Terminé à {time} : tu peux y retourner.', { time: at(st.edge) }) : t('Terminé : tu peux y retourner.')}</p>
        ) : st.phase ? (
          <>
            <p className="tm-card-phase">
              <i className={`tm-dot tone-${st.phase.tone}`} />
              {t(st.phase.label)}
            </p>
            {st.phase.hint && !compact ? <p className="tm-card-hint">{t(st.phase.hint)}</p> : null}
            {st.next ? (
              <p className="tm-card-next">{t('Ensuite : {phase} à {time}', { phase: t(st.next.label), time: at(now + st.phaseLeft * 1000) })}</p>
            ) : null}
          </>
        ) : (
          <p className="tm-card-phase">{t('Prêt à {time}', { time: at(now + st.left * 1000) })}</p>
        )}
        {sync ? <SyncForm def={def} onSync={(i, left) => syncTimer(run.key, def, i, left)} onClose={() => setSync(false)} /> : null}
      </div>
      <div className="tm-card-acts">
        <button type="button" onClick={() => restartTimer(run.key)} title={t('Relancer depuis maintenant')} aria-label={t('Relancer')}>
          <Icon name="i-undo" size={15} />
        </button>
        {def.phases && def.loop ? (
          <button type="button" onClick={() => setSync((v) => !v)} title={t('Recaler sur ce que tu vois en jeu')} aria-label={t('Recaler')}>
            <Icon name="i-swap" size={15} />
          </button>
        ) : null}
        <button type="button" onClick={() => stopTimer(run.key)} title={t('Retirer')} aria-label={t('Retirer')}>
          ×
        </button>
      </div>
    </article>
  )
}
