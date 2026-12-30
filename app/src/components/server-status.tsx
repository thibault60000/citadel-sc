'use client'

import { useEffect, useState } from 'react'
import { useT } from '@/i18n/client'
import { msg, t } from '@/i18n/runtime'

// game servers state: a small light in the footer, a banner at the top when something is wrong
interface State {
  status: string
  systems: { name: string; status: string; issues: string[] }[]
}

const LABEL: Record<string, string> = {
  operational: 'Serveurs du jeu : opérationnels',
  disrupted: 'Serveurs du jeu : perturbés',
  maintenance: 'Serveurs du jeu : en maintenance',
  down: 'Serveurs du jeu : en panne',
}
const NAME: Record<string, string> = {
  Platform: 'Site et services',
  'Persistent Universe': 'Univers persistant',
  'Arena Commander': 'Arena Commander',
}

let cached: Promise<State | null> | null = null
const load = () =>
  (cached ??= fetch('/api/status')
    .then((r) => r.json() as Promise<State>)
    .catch(() => null))

function useStatus() {
  const [s, setS] = useState<State | null>(null)
  useEffect(() => {
    load().then(setS)
  }, [])
  return s
}

const detail = (s: State) =>
  s.systems
    .filter((x) => x.status !== 'operational')
    .map((x) => `${t(NAME[x.name] ?? x.name)}${x.issues[0] ? ` (${x.issues[0]})` : ''}`)
    .join(', ')

export function ServerStatus() {
  const t = useT()
  const s = useStatus()
  if (!s || !LABEL[s.status]) return null
  return (
    <span className="st-pill" title={s.systems.map((x) => `${t(NAME[x.name] ?? x.name)} : ${x.status}`).join('\n')}>
      <i className={`st-dot st-dot--${s.status}`} />
      {t(LABEL[s.status])}
    </span>
  )
}

const WORD: Record<string, string> = {
  operational: msg('Tout est en ligne'),
  disrupted: msg('Perturbés'),
  maintenance: msg('En maintenance'),
  down: msg('En panne'),
}

const WAITING: State['systems'] = Object.keys(NAME).map((name) => ({ name, status: 'unknown', issues: [] }))

// on the dashboard: the state in one word, then a light per system
export function ServersBlock() {
  const t = useT()
  const s = useStatus()
  const known = s && WORD[s.status]
  return (
    <div className="dsv">
      {/* the three systems hold their place while the state loads: the block is measured on it */}
      <b className={`dsv-word is-${known ? s.status : 'unknown'}`}>{known ? t(WORD[s.status]) : t('État inconnu')}</b>
      <ul>
        {(known ? s.systems : WAITING).map((x) => (
          <li key={x.name} className={`is-${x.status}`} title={x.issues[0]}>
            <span>{t(NAME[x.name] ?? x.name)}</span>
            {x.status === 'operational' || x.status === 'unknown' ? null : <span className="sr-only">{t(WORD[x.status] ?? x.status)}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ServerBanner() {
  const t = useT()
  const s = useStatus()
  if (!s || s.status === 'operational' || !LABEL[s.status]) return null
  return (
    <div className={`st-banner${s.status === 'down' ? ' st-banner--down' : ''}`} role="status">
      <b>{t(LABEL[s.status])}</b>
      {detail(s) ? <span>{detail(s)}</span> : null}
    </div>
  )
}
