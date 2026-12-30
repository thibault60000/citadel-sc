import type { ReactNode } from 'react'
import { Icon } from '@/components/icon'
import type { QualityReport } from '@/lib/quality/types'
import { ago, changes, duration, refreshed, shortDate, stamp, STATUS, type Attempt, type SourceView, type Tone } from '@/lib/updates/monitor'
import { Reliability } from './reliability'
import { Diff, num, plural, stepTone } from './shared'

// "officiel" when every origin of the source is the game or robertsspaceindustries.com, else "communautaire"
const OFFICIAL = /\bofficiel\b|robertsspaceindustries\.com/i
function originKind(origin: string[]): { label: string; tone: string } {
  if (!origin.length) return { label: 'Non précisé', tone: '' }
  const off = origin.filter((o) => OFFICIAL.test(o)).length
  if (off === origin.length) return { label: 'Officiel RSI', tone: 'green' }
  if (off === 0) return { label: 'Communautaire', tone: 'cyan' }
  return { label: 'Mixte', tone: 'amber' }
}

function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`sv-pill sv-pill--${tone}`}>
      <i aria-hidden="true" />
      {children}
    </span>
  )
}

// item count over the successful runs
function Spark({ points }: { points: { at: string; n: number }[] }) {
  if (points.length < 2) return null
  const w = 132
  const h = 34
  const ns = points.map((p) => p.n)
  const lo = Math.min(...ns)
  const hi = Math.max(...ns)
  // a flat line says nothing the number does not
  if (hi === lo) return null
  const x = (i: number) => (i / (points.length - 1)) * w
  const y = (n: number) => 3 + (1 - (n - lo) / (hi - lo)) * (h - 6)
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.n).toFixed(1)}`).join(' ')
  return (
    <svg
      className="sv-spark"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`De ${num(ns[0])} à ${num(ns[ns.length - 1])} éléments`}
    >
      <polygon points={`0,${h} ${line} ${w},${h}`} className="sv-spark-area" />
      <polyline points={line} className="sv-spark-line" vectorEffect="non-scaling-stroke" />
      <circle cx={x(points.length - 1)} cy={y(ns[ns.length - 1])} r="2.6" className="sv-spark-dot" />
    </svg>
  )
}

const STRIP = 24
// last attempts, oldest on the left, one cell per run
function Strip({ attempts }: { attempts: Attempt[] }) {
  const cells = attempts.slice(0, STRIP).reverse()
  return (
    <div className="sv-strip" style={{ '--n': STRIP }}>
      {Array.from({ length: STRIP - cells.length }, (_, i) => (
        <i key={`e${i}`} className="sv-cell sv-cell--empty" />
      ))}
      {cells.map((a) => (
        <i
          key={a.at}
          className={`sv-cell sv-cell--${stepTone(a.step)}`}
          title={`${stamp(a.at)} · ${refreshed(a.step) ? (changes(a.step) ? `+${a.step.added} −${a.step.removed} ~${a.step.changed}` : 'rien de neuf') : STATUS[a.step.status].label}${a.step.message ? ` · ${a.step.message}` : ''}`}
        />
      ))}
    </div>
  )
}

export function SourceCard({ v, now, q }: { v: SourceView; now: Date; q?: QualityReport }) {
  const kind = originKind(v.origin)
  const s = v.state
  const first = v.counts[0]
  const delta = first ? (s?.count ?? 0) - first.n : 0
  const bad = v.flags.filter((f) => f.tone !== 'muted')
  const never = !s?.lastSuccess && !v.attempts.some((a) => refreshed(a.step))
  const waiting = v.flags.find((f) => f.tone === 'muted')?.title ?? 'Jamais rafraîchi pour l’instant'
  return (
    <article className={`panel sv-card sv-card--${v.tone}`}>
      <header className="sv-card-head">
        <Pill tone={v.tone}>{v.pill}</Pill>
        <span className={`chip mini ${kind.tone ? `chip--${kind.tone}` : ''}`}>{kind.label}</span>
        {v.needs ? (
          <span className="chip mini" title={`A besoin du secret ${v.needs}`}>
            <Icon name="i-key" size={11} /> {v.needs}
          </span>
        ) : null}
      </header>
      <h3>{v.label}</h3>
      <p className="sv-origin">{v.origin.join(' · ') || 'Origine non précisée'}</p>

      {never ? (
        <p className="sv-empty">{waiting}</p>
      ) : (
        <>
          <div className="sv-count">
            <p>
              <b>{s?.count ? num(s.count) : '—'}</b>
              <small>{s?.count ? (s.count > 1 ? 'éléments' : 'élément') : 'rien à compter (retouche des fichiers)'}</small>
              {delta ? (
                <span className={`sv-trend ${delta > 0 ? 'sv-trend--up' : 'sv-trend--down'}`} title={`depuis le ${stamp(first.at)}`}>
                  {delta > 0 ? '+' : '−'}
                  {num(Math.abs(delta))}
                </span>
              ) : null}
            </p>
            <Spark points={v.counts.slice(-30)} />
          </div>

          <dl className="sv-facts">
            <div>
              <dt>Réussi</dt>
              <dd title={s?.lastSuccess ? stamp(s.lastSuccess) : undefined}>{ago(s?.lastSuccess, now)}</dd>
            </div>
            <div>
              <dt>Changé</dt>
              <dd title={v.lastChangeAt ? stamp(v.lastChangeAt) : undefined}>
                {v.lastChangeAt ? ago(v.lastChangeAt, now) : v.attempts.length ? `rien depuis le ${shortDate(v.attempts[v.attempts.length - 1].at)}` : '—'}
              </dd>
            </div>
            <div>
              <dt>Durée</dt>
              <dd>{v.avgSeconds !== null ? `${duration(v.avgSeconds)}${v.attempts.length > 1 ? ' en moy.' : ''}` : '—'}</dd>
            </div>
          </dl>
          {v.lastChange ? (
            <p className="sv-last">
              Dernier écart : <Diff s={v.lastChange.step} />
            </p>
          ) : null}
        </>
      )}

      {v.attempts.length ? (
        <div className="sv-strip-wrap">
          <Strip attempts={v.attempts} />
          <p className="sv-strip-legend">{plural(Math.min(STRIP, v.attempts.length), 'passage')} · le plus récent à droite</p>
        </div>
      ) : null}

      <Reliability q={q} />

      {bad.map((f, i) => (
        <div key={i} className={`sv-flag sv-flag--${f.tone}`}>
          <Icon name={f.tone === 'red' ? 'i-alert' : 'i-clock'} size={14} />
          <div>
            <b>{f.title}</b>
            {f.text ? <p>{f.text}</p> : null}
          </div>
        </div>
      ))}

      {v.files.length || v.scripts.length ? (
        <details className="sv-more">
          <summary>
            Fichiers et scripts <Icon name="i-chevron" size={12} />
          </summary>
          <dl>
            {v.scripts.length ? (
              <div>
                <dt>Lance</dt>
                <dd className="mono">{v.scripts.map((r) => `npm run ${r}`).join(' → ')}</dd>
              </div>
            ) : null}
            <div>
              <dt>Écrit</dt>
              <dd className="mono">{v.files.length ? v.files.join(', ') : 'aucun fichier de données (retouche des images)'}</dd>
            </div>
            {v.needs ? (
              <div>
                <dt>Secret</dt>
                <dd className="mono">{v.needs}</dd>
              </div>
            ) : null}
            {s?.lastAttempt ? (
              <div>
                <dt>Essayé</dt>
                <dd>{stamp(s.lastAttempt)}</dd>
              </div>
            ) : null}
          </dl>
        </details>
      ) : null}
    </article>
  )
}
