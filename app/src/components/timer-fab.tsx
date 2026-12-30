'use client'

import Link from '@/components/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { alertPrefs, tell } from '@/lib/timers/alerts'
import { useDefs } from '@/lib/timers/custom'
import { clock, globalRun, markTold, markWarned, timerState, useNow, useShifts, useTimers, watched } from '@/lib/timers/store'
import type { RunningTimer, TimerDef } from '@/lib/timers/types'
import { Fab, FabHead } from './floating'
import { Icon } from './icon'
import { useT } from '@/i18n/client'
import { nb } from '@/lib/ui'

// the player's timers on every page, as a pill with the next to end, its panel and the announcements
export function TimerFab() {
  const t = useT()
  const runs = useTimers()
  const watch = watched.use()
  const shifts = useShifts()
  const path = usePathname()
  const { byId } = useDefs()
  const now = useNow(runs.length > 0 || watch.length > 0)
  const live = runs.map((r) => ({ run: r, def: byId(r.def) })).filter((x): x is { run: RunningTimer; def: TimerDef } => Boolean(x.def))
  const states = live.map((x) => ({ ...x, st: timerState(x.def, x.run, now) }))

  // each end or phase change is announced once; the moment is saved with the timer so other tabs skip it
  useEffect(() => {
    for (const { run, def, st } of states) {
      if (st.edge <= run.at + 1500 || st.edge > now || run.told === st.edge) continue
      // a change seen long after (page closed) is marked but not announced
      if (now - st.edge < 90_000)
        void tell(
          st.done ? t('{name} : prêt', { name: t(def.name) }) : `${t(def.name)} : ${t(st.phase?.label ?? '')}`,
          [run.label, st.done ? t('Le chrono est terminé.') : st.phase?.hint && t(st.phase.hint)].filter(Boolean).join(' · '),
          run.key,
        )
      markTold(run.key, st.edge)
    }
    // optional warning a few minutes before a countdown ends
    const early = alertPrefs.get().early
    if (!early) return
    for (const { run, def, st } of states) {
      if (def.phases || st.done || st.left > early || run.warned === st.edge) continue
      if (early - st.left < 90)
        void tell(
          t('{name} : bientôt prêt', { name: t(def.name) }),
          [run.label, t('Prêt dans {time}.', { time: clock(st.left) })].filter(Boolean).join(' · '),
          `${run.key}-soon`,
        )
      markWarned(run.key, st.edge)
    }
  })

  // shared loops the player follows (the hangar), announced from the first change seen on this page
  const seen = useRef<Record<string, number>>({})
  useEffect(() => {
    for (const id of watch) {
      const def = byId(id)
      if (!def?.global) continue
      const st = timerState(def, globalRun(def, shifts), now)
      const last = seen.current[id]
      seen.current[id] = st.edge
      if (last != null && last !== st.edge) void tell(`${t(def.name)} : ${t(st.phase?.label ?? '')}`, t(st.phase?.hint ?? ''), `g:${id}`)
    }
  })

  const ticking = states.filter((x) => !x.st.done).sort((a, b) => a.st.phaseLeft - b.st.phaseLeft)
  const ready = states.length - ticking.length
  if (!runs.length || path === '/timers') return null
  const first = ticking[0]
  return (
    <Fab
      id="timers"
      tone="amber"
      icon="i-clock"
      count={ticking.length || ready}
      label={first ? t(first.def.name) : t('Minuteurs')}
      value={first ? clock(first.st.phaseLeft) : nb(ready, 'prêt')}
      title={
        ready ? t('Minuteurs : {n} en cours, {ready}', { n: ticking.length, ready: nb(ready, 'prêt') }) : t('Minuteurs : {n} en cours', { n: ticking.length })
      }
      name={t('Minuteurs')}
    >
      <FabHead icon="i-clock" title={t('Minuteurs')} sub={`${t('{n} en cours', { n: ticking.length })}${ready ? ` · ${nb(ready, 'prêt')}` : ''}`} />
      <ul className="fab-list">
        {states.map(({ run, def, st }) => (
          <li key={run.key} className="fab-row tm-fab-row">
            <span className={`tm-fab-clock tone-${st.done ? 'green' : (st.phase?.tone ?? 'cyan')}`}>{st.done ? t('Prêt') : clock(st.phaseLeft)}</span>
            <Link href="/timers" className="fab-row-main">
              <b>
                {t(def.name)}
                {run.label ? ` · ${run.label}` : ''}
              </b>
              <span>{st.done ? t('Terminé') : t(st.phase?.label ?? def.where)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="fab-foot">
        <Link href="/timers" className="fab-go">
          <Icon name="i-clock" size={16} />
          {t('Tous les minuteurs')}
        </Link>
      </div>
    </Fab>
  )
}
