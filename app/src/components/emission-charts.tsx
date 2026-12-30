'use client'

import Link from '@/components/link'
import { useMemo, useState } from 'react'
import { PART_CLASSES, PART_TYPES, SIG, type PartAverage, type SigKey, type SigShip } from '@/lib/guides/emissions'
import '@/styles/emission-charts.css'
import { shipUrlSlug } from '@/lib/ships/url'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'

const whole = (n: number) => Math.round(n).toLocaleString(intlLocale())

const SIZES = [
  { id: 0, label: 'Toutes tailles' },
  { id: 1, label: 'Très petit' },
  { id: 2, label: 'Petit' },
  { id: 3, label: 'Moyen' },
  { id: 4, label: 'Grand' },
  { id: 5, label: 'Très grand' },
  { id: 6, label: 'Capital' },
]

function SigSwitch({ value, onChange, keys = ['em', 'ir', 'cs'] }: { value: SigKey; onChange: (k: SigKey) => void; keys?: SigKey[] }) {
  const t = useT()
  return (
    <div className="emi-seg" role="radiogroup" aria-label={t('Signature affichée')}>
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          className={value === k ? 'is-on' : ''}
          style={{ '--sig': SIG[k].color }}
          onClick={() => onChange(k)}
        >
          <i className="emi-swatch" /> {SIG[k].label} <small>{t(SIG[k].name)}</small>
        </button>
      ))}
    </div>
  )
}

// quietest first, ranked per size class, with the reader's ship pinned
export function ShipRanking({ ships }: { ships: SigShip[] }) {
  const t = useT()
  const [metric, setMetric] = useState<SigKey>('em')
  const [size, setSize] = useState(2)
  const [mine, setMine] = useState('')
  const [hover, setHover] = useState<string | null>(null)

  const pool = useMemo(() => ships.filter((s) => !size || s.size === size).sort((a, b) => a[metric] - b[metric]), [ships, size, metric])
  const pinned = mine ? ships.find((s) => s.name.toLowerCase() === mine.toLowerCase()) : undefined
  const top = pool.slice(0, 12)
  const rows = pinned && !top.includes(pinned) ? [...top, pinned] : top
  const max = Math.max(...pool.map((s) => s[metric]), pinned?.[metric] ?? 0)
  const median = pool.length ? pool[Math.floor(pool.length / 2)][metric] : 0

  return (
    <div className="panel emi-chart">
      <div className="emi-bar">
        <SigSwitch value={metric} onChange={setMetric} />
        <label className="emi-mine">
          <span>{t('Ton vaisseau')}</span>
          <input list="emi-ships" value={mine} onChange={(e) => setMine(e.target.value)} placeholder={t('ex. Cutlass Black')} />
          <datalist id="emi-ships">
            {ships.map((s) => (
              <option key={s.slug} value={s.name} />
            ))}
          </datalist>
        </label>
      </div>
      <div className="chips emi-sizes">
        {SIZES.map((s) => (
          <button key={s.id} type="button" className={`chip${size === s.id ? ' chip--cyan' : ''}`} onClick={() => setSize(s.id)}>
            {t(s.label)}
          </button>
        ))}
      </div>
      <p className="emi-cap">
        {t('Les 12 plus discrets en')} <b>{t(SIG[metric].name).toLowerCase()}</b>
        {size ? ` (${t(SIZES[size].label).toLowerCase()})` : ''} {t('sur {n} vaisseaux. Médiane : {median}.', { n: pool.length, median: whole(median) })}
      </p>
      <ol className="emi-rank" style={{ '--sig': SIG[metric].color }}>
        {rows.map((s) => {
          const rank = pool.indexOf(s) + 1
          const on = hover === s.slug
          return (
            <li
              key={s.slug}
              className={`${s === pinned ? 'is-mine' : ''}${on ? ' is-hover' : ''}`}
              onPointerEnter={() => setHover(s.slug)}
              onPointerLeave={() => setHover(null)}
            >
              <span className="emi-rank-n">{rank ? `${rank}` : '—'}</span>
              <Link href={`/ships/${shipUrlSlug(s.slug)}`} className="emi-rank-name">
                {s.name}
              </Link>
              <span className="emi-rank-track">
                <i style={{ width: `${(s[metric] / max) * 100}%` }} />
                <i className="emi-median" style={{ left: `${(median / max) * 100}%` }} aria-hidden="true" />
              </span>
              <span className="emi-rank-v">{whole(s[metric])}</span>
              {on ? (
                <span className="emi-tip" role="tooltip">
                  <b>{s.name}</b>
                  <span>{t(s.role)}</span>
                  {(['em', 'ir', 'cs'] as SigKey[]).map((k) => (
                    <span key={k} className="emi-tip-row">
                      <i className="emi-swatch" style={{ '--sig': SIG[k].color }} /> {SIG[k].label}
                      <b>{whole(s[k])}</b>
                    </span>
                  ))}
                  <span className="emi-tip-row">
                    {t('EM saut quantique actif')} <b>{whole(s.emQd)}</b>
                  </span>
                  {s.armor !== 1 ? (
                    <span className="emi-tip-row">
                      {t('Coque')} ×{s.armor.toLocaleString(intlLocale())} <b>{whole(s[metric] * s.armor)}</b>
                    </span>
                  ) : null}
                </span>
              ) : null}
            </li>
          )
        })}
      </ol>
      <p className="emi-note">
        <i className="emi-median-key" />{' '}
        {t(
          'trait vertical : la médiane de la catégorie. Valeurs d’usine, composants d’origine, en vol SCM moteur quantique coupé ; la section radar est celle de la face la plus large. Hors multiplicateur de coque (voir l’infobulle quand il est connu).',
        )}
      </p>
    </div>
  )
}

// signature cost of stealth parts against the rest, size 1 or 2
export function PartClasses({ parts }: { parts: PartAverage[] }) {
  const t = useT()
  const [size, setSize] = useState(1)
  return (
    <div className="panel emi-chart">
      <div className="emi-bar">
        <p className="emi-cap" style={{ margin: 0 }}>
          {t('Moyenne par classe de composant, taille {size}. Plus la barre est courte, plus la pièce est discrète.', { size })}
        </p>
        <div className="chips">
          {[1, 2].map((s) => (
            <button key={s} type="button" className={`chip${size === s ? ' chip--cyan' : ''}`} onClick={() => setSize(s)}>
              {t('Taille {size}', { size: s })}
            </button>
          ))}
        </div>
      </div>
      <div className="emi-parts">
        {PART_TYPES.map((pt) => {
          const rows = PART_CLASSES.map((c) => parts.find((p) => p.type === pt.id && p.size === size && p.cls === c.id)).filter((p): p is PartAverage => !!p)
          const metrics: SigKey[] = pt.id === 'cooler' ? ['em', 'ir'] : ['em']
          return (
            <figure key={pt.id} className="emi-part">
              <figcaption>{t(pt.label)}</figcaption>
              {metrics.map((m) => {
                const max = Math.max(...rows.map((r) => (m === 'ir' ? (r.ir ?? 0) : r.em)))
                return (
                  <div key={m} className="emi-part-block" style={{ '--sig': SIG[m].color }}>
                    <span className="emi-part-metric">
                      <i className="emi-swatch" /> {SIG[m].label}
                    </span>
                    {rows.map((r) => {
                      const v = m === 'ir' ? (r.ir ?? 0) : r.em
                      return (
                        <div key={r.cls} className={`emi-part-row${r.cls === 'stealth' ? ' is-stealth' : ''}`} title={t('{n} pièce(s)', { n: r.n })}>
                          <span>{t(PART_CLASSES.find((c) => c.id === r.cls)?.label ?? r.cls)}</span>
                          <span className="emi-rank-track">
                            <i style={{ width: `${(v / max) * 100}%` }} />
                          </span>
                          <b>{whole(v)}</b>
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </figure>
          )
        })}
      </div>
    </div>
  )
}

// a scripted sortie; each signature as a share of its full-power value (one axis, common base)
const PHASES = [
  { t0: 0, t1: 20, short: 'Croisière', label: 'Croisière', em: 0.55, ir: 0.45 },
  { t0: 20, t1: 32, short: 'Quantique', label: 'Moteur quantique allumé', em: 1, ir: 0.6 },
  { t0: 32, t1: 62, short: 'Combat', label: 'Combat, armes et boost', em: 0.9, ir: 1 },
  { t0: 62, t1: 120, short: 'Tout coupé (U)', label: 'Tout coupé (U)', em: 0.04, ir: 0.08 },
]
// EM follows the power at once, heat takes its time: seconds to cover 63 % of the gap
const TAU = { em: 0.6, irUp: 7, irDown: 16 }

function sortie() {
  const pts: { t: number; em: number; ir: number; cs: number; phase: number }[] = []
  let em = PHASES[0].em
  let ir = PHASES[0].ir
  const dt = 0.5
  for (let t = 0; t <= 120; t += dt) {
    const phase = PHASES.findIndex((p) => t >= p.t0 && t < p.t1)
    const p = PHASES[phase < 0 ? PHASES.length - 1 : phase]
    em += (p.em - em) * (1 - Math.exp(-dt / TAU.em))
    const tau = p.ir > ir ? TAU.irUp : TAU.irDown
    ir += (p.ir - ir) * (1 - Math.exp(-dt / tau))
    pts.push({ t, em, ir, cs: 1, phase: phase < 0 ? PHASES.length - 1 : phase })
  }
  return pts
}

export function SortieTimeline() {
  const t = useT()
  const pts = useMemo(sortie, [])
  const [at, setAt] = useState<number | null>(null)
  const W = 760
  const H = 260
  const L = 40
  const R = 12
  const T = 34
  const B = 30
  const x = (t: number) => L + (t / 120) * (W - L - R)
  const y = (v: number) => T + (1 - v) * (H - T - B)
  const path = (k: 'em' | 'ir' | 'cs') => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p[k]).toFixed(1)}`).join('')
  const cur = at === null ? null : pts[Math.round(at / 0.5)]
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const share = (((e.clientX - r.left) / r.width) * W - L) / (W - L - R)
    setAt(Math.max(0, Math.min(120, Math.round(share * 240) / 2)))
  }
  return (
    <div className="panel emi-chart">
      <div className="emi-legend">
        {(['em', 'ir', 'cs'] as SigKey[]).map((k) => (
          <span key={k}>
            <i className="emi-swatch" style={{ '--sig': SIG[k].color }} /> {SIG[k].label} · {t(SIG[k].name)}
          </span>
        ))}
      </div>
      <div className="emi-svg-wrap">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="emi-svg"
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setAt(null)}
          role="img"
          aria-label={t(
            'Évolution des trois signatures pendant une sortie : l’EM suit l’énergie instantanément, l’IR monte et retombe lentement, la section radar ne bouge pas.',
          )}
        >
          {PHASES.map((p, i) => (
            <g key={p.label}>
              <rect x={x(p.t0)} y={T} width={x(p.t1) - x(p.t0)} height={H - T - B} className={`emi-phase${i % 2 ? ' is-alt' : ''}`} />
              <text x={x(p.t0) + 6} y={T - 10} className="emi-phase-label">
                {t(p.short)}
              </text>
            </g>
          ))}
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="emi-grid" />
              <text x={L - 6} y={y(v) + 4} className="emi-axis" textAnchor="end">
                {v * 100}%
              </text>
            </g>
          ))}
          {[0, 30, 60, 90, 120].map((sec) => (
            <text key={sec} x={x(sec)} y={H - 10} className="emi-axis" textAnchor="middle">
              {sec} s
            </text>
          ))}
          {(['cs', 'ir', 'em'] as const).map((k) => (
            <path key={k} d={path(k)} className="emi-line" style={{ stroke: SIG[k].color }} strokeDasharray={k === 'cs' ? '6 5' : undefined} />
          ))}
          {cur ? (
            <g>
              <line x1={x(cur.t)} x2={x(cur.t)} y1={T} y2={H - B} className="emi-cross" />
              {(['em', 'ir', 'cs'] as const).map((k) => (
                <circle key={k} cx={x(cur.t)} cy={y(cur[k])} r={5} style={{ fill: SIG[k].color }} className="emi-dot" />
              ))}
            </g>
          ) : null}
        </svg>
        {cur ? (
          <div className="emi-tip emi-tip--chart" style={{ left: `${(x(cur.t) / W) * 100}%` }}>
            <b>
              {cur.t} s · {t(PHASES[cur.phase].label)}
            </b>
            {(['em', 'ir', 'cs'] as const).map((k) => (
              <span key={k} className="emi-tip-row">
                <i className="emi-swatch" style={{ '--sig': SIG[k].color }} /> {SIG[k].label}
                <b>{Math.round(cur[k] * 100)} %</b>
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <p className="emi-note">
        {t(
          'En % de la valeur à pleine puissance de chaque signature. Promène la souris (ou le doigt) sur la courbe. Forme illustrative : les durées réelles dépendent des refroidisseurs et du vaisseau.',
        )}
      </p>
    </div>
  )
}
