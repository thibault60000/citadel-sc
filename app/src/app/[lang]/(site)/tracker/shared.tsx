import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { changes, STATUS, type Tone } from '@/lib/updates/monitor'
import type { StepLog } from '@/lib/updates/types'

export const num = (n: number) => n.toLocaleString('fr-FR')
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n > 1 ? many : one}`

export const stepTone = (s: StepLog): Tone => (s.status === 'ok' ? (changes(s) ? 'cyan' : 'green') : STATUS[s.status].tone)

export function Diff({ s }: { s: Pick<StepLog, 'added' | 'removed' | 'changed'> }) {
  if (!s.added && !s.removed && !s.changed) return <span className="muted">aucun changement</span>
  return (
    <span className="sv-diff">
      {s.added ? <b className="sv-add">+{num(s.added)}</b> : null}
      {s.removed ? <b className="sv-rem">−{num(s.removed)}</b> : null}
      {s.changed ? <b className="sv-chg">~{num(s.changed)}</b> : null}
    </span>
  )
}

export const pct = (a: number, n: number) => (n ? `${Math.round((a / n) * 100)} %` : '—')

export function Tile({ icon, label, tone, children }: { icon: IconName; label: string; tone?: string; children: ReactNode }) {
  return (
    <li className={`gl sv-tile${tone ? ` sv-tile--${tone}` : ''}`}>
      <p className="gl-label">
        <Icon name={icon} size={16} />
        {label}
      </p>
      {children}
    </li>
  )
}
