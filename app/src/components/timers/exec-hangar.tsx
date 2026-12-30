'use client'

import { useState } from 'react'
import { useDefs } from '@/lib/timers/custom'
import { clock, globalRun, phasesOf, resetGlobal, resyncGlobal, span, timerState, toggleWatch, useShifts, watched } from '@/lib/timers/store'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { Icon } from '../icon'
import { SyncForm } from './forms'
import { at } from './shared'

// phases 0-4 open (5 green, one going dark every 12 min), 5 blackout, 6-10 charging
function lights(index: number): ('green' | 'red' | 'off')[] {
  if (index <= 4) return Array.from({ length: 5 }, (_, i) => (i < 5 - index ? 'green' : 'off'))
  if (index === 5) return ['off', 'off', 'off', 'off', 'off']
  const g = index - 6
  return Array.from({ length: 5 }, (_, i) => (i < g ? 'green' : 'red'))
}

// `bare` inside a dashboard block that already has a title, `mini` for the lights and next change only
export function ExecHangar({ now, compact = false, bare = false, mini = false }: { now: number; compact?: boolean; bare?: boolean; mini?: boolean }) {
  const t = useT()
  const { byId } = useDefs()
  const def = byId('exec-hangar')!
  const shifts = useShifts()
  const watch = watched.use()
  const [sync, setSync] = useState(false)
  const run = globalRun(def, shifts)
  const st = timerState(def, run, now)
  const phases = phasesOf(def)
  const open = st.index <= 4
  const openSpan = phases.slice(0, 5).reduce((n, p) => n + p.s, 0)
  const total = phases.reduce((n, p) => n + p.s, 0)
  // next openings, at the end of each cycle
  const nextOpen = now + st.left * 1000
  const openings = [0, 1, 2, 3].map((k) => nextOpen + k * total * 1000)
  const closesIn = open ? openSpan - (total - st.left) : 0
  const watching = watch.includes(def.id)
  return (
    <section
      className={`tm-exec${open ? ' is-open' : st.index === 5 ? ' is-black' : ''}${compact ? ' is-compact' : ''}${mini ? ' is-mini' : ''}`}
      aria-label={t('Hangar exécutif en direct')}
    >
      <div className="tm-exec-head">
        <div>
          <p className="eyebrow">
            <span className="live-dot" /> {compact ? t('En direct') : t('En direct · tous les serveurs')}
          </p>
          {bare ? null : <h2>{compact ? t('Hangar exécutif') : t('Hangar exécutif de Pyro')}</h2>}
        </div>
        <span className={`chip ${open ? 'chip--green' : st.index === 5 ? 'chip--red' : 'chip--amber'}`}>
          {open ? t('Ouvert') : st.index === 5 ? t('Coupure') : t('Fermé')}
        </span>
      </div>
      <div className="tm-lights" role="img" aria-label={st.phase ? t(st.phase.label) : undefined}>
        {lights(st.index).map((l, i) => (
          <i key={i} className={`tm-light is-${l}`} />
        ))}
      </div>
      <div className="tm-exec-stats">
        <div>
          <span>{open ? t('Se ferme dans') : t('S’ouvre dans')}</span>
          <b>{clock(open ? closesIn : st.left)}</b>
          <em>{t('à {time}', { time: at(now + (open ? closesIn : st.left) * 1000) })}</em>
        </div>
        <div>
          <span>{t('Prochain voyant')}</span>
          <b>{clock(st.phaseLeft)}</b>
          <em>{st.next ? t(st.next.label) : null}</em>
        </div>
      </div>
      {st.phase?.hint && !mini ? <p className="tm-card-hint">{t(st.phase.hint)}</p> : null}
      {mini ? null : compact ? (
        <button type="button" className={`tm-watch${watching ? ' is-on' : ''}`} onClick={() => toggleWatch(def.id)} aria-pressed={watching}>
          <Icon name={watching ? 'i-check' : 'i-alert'} size={14} />
          {watching ? t('Je serai prévenu') : t('Me prévenir à chaque voyant')}
        </button>
      ) : (
        <>
          <p className="tm-exec-next">
            {t('Prochaines ouvertures (1 h chacune) :')}{' '}
            {openings.map((o, i) => (
              <span key={i} className="chip">
                {new Date(o).toLocaleDateString(intlLocale(), { weekday: 'short' })} {at(o)}
              </span>
            ))}
          </p>
          <div className="tm-exec-acts">
            <button type="button" className={`btn btn--ghost${watching ? ' is-on' : ''}`} onClick={() => toggleWatch(def.id)} aria-pressed={watching}>
              <Icon name={watching ? 'i-check' : 'i-alert'} size={15} />
              {watching ? t('Je serai prévenu') : t('Me prévenir à chaque voyant')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setSync((v) => !v)}>
              <Icon name="i-swap" size={15} /> {t('Recaler sur le jeu')}
            </button>
            {shifts[def.id] != null ? (
              <button type="button" className="btn btn--ghost" onClick={() => resetGlobal(def.id)}>
                <Icon name="i-undo" size={15} /> {t('Revenir à l’heure commune')}
              </button>
            ) : null}
          </div>
          {sync ? <SyncForm def={def} onSync={(i, left) => resyncGlobal(def, i, left)} onClose={() => setSync(false)} /> : null}
          <p className="muted tm-exec-note">
            {def.note ? t(def.note) : null} {t('Fenêtre d’ouverture : {span} puis 5 min de coupure.', { span: span(openSpan) })}
          </p>
        </>
      )}
    </section>
  )
}
