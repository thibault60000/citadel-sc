'use client'

import Link from '@/components/link'
import { PAGE_TIMERS } from '@/lib/timers/catalog'
import { useDefs } from '@/lib/timers/custom'
import { span, useNow } from '@/lib/timers/store'
import type { TimerDef } from '@/lib/timers/types'
import { useHydrated } from '@/lib/local-store'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { Shortcuts } from './board'
import { ExecHangar } from './exec-hangar'
import { RunCard } from './run-card'
import { lengthOf, useLive } from './shared'
import { TimerStart } from './start'
import '@/styles/timers.css'

export { TimerBoard } from './board'
export { TimerStart }

// ------------------------------------------------------- beside a page --

// a zone's or guide's timers, ready to start where the player reads about them
export function TimerAside({ path }: { path: string }) {
  const t = useT()
  const ids = PAGE_TIMERS[path] ?? []
  const hydrated = useHydrated()
  const now = useNow(hydrated && ids.includes('exec-hangar'))
  const { byId } = useDefs()
  const defs = ids.map(byId).filter((d): d is TimerDef => Boolean(d))
  if (!defs.length) return null
  return (
    <section className="panel block tm-aside">
      <h2>
        <Icon name="i-clock" size={18} /> {t('Chronos')}
      </h2>
      {defs.some((d) => d.global) && hydrated ? <ExecHangar now={now} compact /> : null}
      <ul>
        {defs
          .filter((d) => !d.global)
          .map((d) => (
            <li key={d.id}>
              <div>
                <b>{t(d.name)}</b>
                <span>{t(d.trigger)}</span>
              </div>
              <TimerStart id={d.id} compact />
            </li>
          ))}
      </ul>
      <Link href="/timers" className="link-more">
        {t('Tous les minuteurs →')}
      </Link>
    </section>
  )
}

// ----------------------------------------------------- dashboard blocks --

const Wait = () => <div className="dash-wait" aria-hidden="true" />

// « Mes chronos », running timers and pinned ones to start
export function TimersMineBlock({ full, compact = false }: { full: boolean; compact?: boolean }) {
  const t = useT()
  const hydrated = useHydrated()
  const live = useLive()
  const now = useNow(hydrated && live.length > 0)
  if (!hydrated) return <Wait />
  // compact shows countdowns only, closest first
  const max = compact ? (full ? 4 : 2) : full ? 8 : 4
  return (
    <div className={`tm-dash${full ? ' is-full' : ''}`}>
      {compact ? null : <Shortcuts compact />}
      {live.length ? (
        <div className="tm-cards">
          {live.slice(0, max).map(({ run, def }) => (
            <RunCard key={run.key} run={run} def={def} now={now} compact />
          ))}
        </div>
      ) : (
        <p className="muted dash-empty-line">
          {t('Aucun chrono en cours.')} <Link href="/timers">{t('Lance-en un, ou épingle tes préférés →')}</Link>
        </p>
      )}
      {live.length > max ? (
        <Link href="/timers" className="link-more">
          {t('Et {n} de plus →', { n: live.length - max })}
        </Link>
      ) : null}
    </div>
  )
}

export function ExecHangarBlock({ compact = false }: { compact?: boolean }) {
  const hydrated = useHydrated()
  const now = useNow(hydrated)
  if (!hydrated) return <Wait />
  return <ExecHangar now={now} compact bare mini={compact} />
}

export function TimerBlock({ id, compact = false }: { id: string; compact?: boolean }) {
  const t = useT()
  const hydrated = useHydrated()
  const { byId } = useDefs()
  const def = byId(id)
  const runs = useLive().filter((x) => x.run.def === id)
  const now = useNow(hydrated && runs.length > 0)
  if (!hydrated) return <Wait />
  if (!def)
    return (
      <p className="muted dash-empty-line">
        {t('Ce minuteur n’existe plus dans ce navigateur.')} <Link href="/timers#mes-minuteurs">{t('Mes minuteurs →')}</Link>
      </p>
    )
  return (
    <div className="tm-dash">
      {compact && !def.own ? null : (
        <p className="dash-line muted">
          {def.own ? <b className="tm-dash-name">{def.name} · </b> : null}
          {t(def.where)}
          {lengthOf(def) ? ` · ${def.loop ? t('cycle de {span}', { span: span(lengthOf(def)) }) : span(lengthOf(def))}` : ''}
        </p>
      )}
      {runs.length ? (
        <div className="tm-cards">
          {runs.map(({ run }) => (
            <RunCard key={run.key} run={run} def={def} now={now} compact />
          ))}
        </div>
      ) : null}
      <div className="tm-dash-go">
        <TimerStart id={def.id} />
      </div>
    </div>
  )
}
