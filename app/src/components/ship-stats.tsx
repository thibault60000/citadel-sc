import type { ReactNode } from 'react'
import { placeText, standingText, type Standing } from '@/lib/ships/compare'
import { StatGlyph, type StatIcon } from './cards'
import { t } from '@/i18n/runtime'
import '@/styles/ship-stats.css'

// ship page stat blocks with a glyph, the exact number, and a bar ranking it among its kind
type Tone = 'cyan' | 'red' | 'amber' | 'green' | 'violet'

// the full sentence goes to screen readers and the hover title
function Meter({ st, verb = 'mieux que' }: { st: Standing; verb?: string }) {
  const sentence = standingText(st, verb)
  const short =
    st.rank === 1
      ? st.tied
        ? t('N°1 ex aequo')
        : t('N°1')
      : st.pct === 0
        ? t('en bas du classement')
        : t('{verb} {pct} %', { verb: t(verb), pct: Math.round(st.pct * 100) })
  return (
    <div className="meter" title={`${sentence} · ${placeText(st)}`}>
      <div className="meter-track" aria-hidden="true">
        <i style={{ width: `${Math.max(3, st.bar * 100)}%` }} />
      </div>
      <small>
        <span aria-hidden="true">{short}</span>
        <span className="sr-only">{sentence}</span>
      </small>
    </div>
  )
}

export function Stat({
  icon,
  label,
  value,
  unit,
  sub,
  st,
  verb,
  tone = 'cyan',
  swatch,
  title,
}: {
  icon: StatIcon
  label: string
  value: ReactNode
  unit?: string
  sub?: ReactNode
  st?: Standing | null
  verb?: string
  tone?: Tone
  // colour key of a chart above (the speed ladder)
  swatch?: string
  // e.g. when RSI and the game data disagree on this stat
  title?: string
}) {
  return (
    <div className="sst" title={title}>
      <span className="sst-label">
        <span className={`sst-ico sst-ico--${tone}`}>
          <StatGlyph name={icon} size={15} />
        </span>
        {swatch ? <i className="sst-swatch" style={{ background: swatch }} aria-hidden="true" /> : null}
        {label}
      </span>
      <b className="sst-value">
        {value}
        {unit ? <small> {unit}</small> : null}
      </b>
      {sub ? <span className="sst-sub">{sub}</span> : null}
      {st ? <Meter st={st} verb={verb} /> : null}
    </div>
  )
}

export function StatGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="sst-group">
      {title ? <h3 className="lo-title">{title}</h3> : null}
      <div className="sstats">{children}</div>
    </div>
  )
}

// share of damage the armour lets through, lower is better
export function Resist({ label, taken }: { label: string; taken: number }) {
  const p = Math.round(taken * 100)
  return (
    <span className="resist">
      <span>{label}</span>
      <span className="resist-track" aria-hidden="true">
        <i style={{ width: `${p}%` }} />
      </span>
      <b>{p} %</b>
    </span>
  )
}

// cruise, boost, then up to the maximum
export function SpeedLadder({ scm, boost, max }: { scm: number | null; boost: number | null; max: number | null }) {
  const top = Math.max(scm ?? 0, boost ?? 0, max ?? 0)
  if (!top || !scm) return null
  const w = (v: number | null) => (v ? `${(v / top) * 100}%` : '0%')
  return (
    <div className="ladder" aria-hidden="true">
      {max ? <i className="ladder-max" style={{ width: w(max) }} /> : null}
      {boost ? <i className="ladder-boost" style={{ width: w(boost) }} /> : null}
      <i className="ladder-scm" style={{ width: w(scm) }} />
    </div>
  )
}

// same colours as the ladder bars (styles/ship-stats.css)
export const LADDER = { scm: 'var(--blue)', boost: 'rgba(var(--blue-rgb), 0.6)', max: 'rgba(var(--blue-rgb), 0.22)' }

// yes/no or count pill
export function Pill({ icon, children, tone }: { icon: StatIcon; children: ReactNode; tone?: Tone }) {
  return (
    <span className={`chip${tone ? ` chip--${tone}` : ''} pill`}>
      <StatGlyph name={icon} size={13} />
      {children}
    </span>
  )
}
