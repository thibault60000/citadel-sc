'use client'

// price history window, loaded on a chart button's first click (price-chart-button.tsx): a hand-drawn step chart
// (a price holds until a reading moves it), a period switch, last price, change, range, and every reading in a table
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useT } from '@/i18n/client'
import { intlLocale, msg } from '@/i18n/runtime'
import { localStore } from '@/lib/local-store'
import type { PriceChartData, PriceChartKind, PriceChartSeries } from '@/lib/prices/types'
import { num } from '@/lib/ui'
import { Icon } from './icon'
import { Loader } from './loader'
import '@/styles/price-chart.css'

// a window of days, or everything (label)
const PERIODS: { days: number; label: string | null }[] = [
  { days: 7, label: null },
  { days: 30, label: null },
  { days: 90, label: null },
  { days: 0, label: msg('Tout') },
]
const periodStore = localStore<number>('lc-prix-periode', 30, (v) => (PERIODS.some((p) => p.days === v) ? (v as number) : 30))

const DAY_MS = 86400_000
const date = (d: number, long = false) =>
  new Date(d * DAY_MS).toLocaleDateString(
    intlLocale(),
    long ? { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' },
  )
const price = (v: number) => num(v, v < 100 ? 2 : 0)
const tick = (v: number) =>
  Math.abs(v) >= 10_000 ? new Intl.NumberFormat(intlLocale(), { notation: 'compact', maximumFractionDigits: 1 }).format(v) : price(v)

// a price held over a stretch of days
interface Run {
  from: number
  to: number
  v: number
}

// the last reading up to that day; undefined before the first or after the last day
function valueAt(s: PriceChartSeries, day: number): number | null | undefined {
  if (!s.points.length || day < s.points[0][0] || day > s.last) return undefined
  let v: number | null = null
  for (const [d, x] of s.points) {
    if (d > day) break
    v = x
  }
  return v
}

// stretches of one price inside the window; a day without a price breaks the line
function runsOf(s: PriceChartSeries, start: number, end: number): Run[] {
  const out: Run[] = []
  s.points.forEach(([d, v], i) => {
    const next = i + 1 < s.points.length ? s.points[i + 1][0] : s.last
    // a price replaced on the first day of the window is not part of it
    if (v == null || (i + 1 < s.points.length ? next <= start : next < start) || d > end) return
    out.push({ from: Math.max(d, start), to: Math.min(next, end), v })
  })
  return out
}

// round steps for the price axis, a few lines and no more
function niceTicks(lo: number, hi: number, count: number) {
  const span = hi - lo || Math.abs(hi) * 0.1 || 1
  const raw = span / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw) ?? 10 * mag
  const a = Math.floor((hi === lo ? lo - span / 2 : lo) / step) * step
  const b = Math.ceil((hi === lo ? hi + span / 2 : hi) / step) * step
  const ticks: number[] = []
  for (let v = a; v <= b + step / 2; v += step) ticks.push(Math.round(v * 100) / 100)
  return { lo: a, hi: b, ticks }
}

function Delta({ pct }: { pct: number | null }) {
  if (pct == null || !Number.isFinite(pct)) return <b className="pc-delta">—</b>
  const r = Math.round(pct * 10) / 10
  // a rise is not « good » here, so colour, sign and arrow only say the direction
  const dir = r > 0 ? 'up' : r < 0 ? 'down' : 'flat'
  return (
    <b className={`pc-delta is-${dir}`}>
      {dir === 'flat' ? null : <Icon name={dir === 'up' ? 'i-arrow-up' : 'i-arrow-down'} size={12} />}
      {r > 0 ? '+' : r < 0 ? '−' : ''}
      {num(Math.abs(r), 1)} %
    </b>
  )
}

export default function PriceChart({ kind, id, title, sub, onClose }: { kind: PriceChartKind; id: string; title: string; sub?: string; onClose: () => void }) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const head = useId()
  const [data, setData] = useState<PriceChartData | null | 'error' | undefined>(undefined)
  const period = periodStore.use()
  const [mode, setMode] = useState<'best' | 'avg'>('best')

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  useEffect(() => {
    let live = true
    fetch(`/api/prices/${kind}/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : r.status === 404 ? null : Promise.reject(new Error(String(r.status)))))
      .then((d: PriceChartData | null) => live && setData(d))
      .catch(() => live && setData('error'))
    return () => {
      live = false
    }
  }, [kind, id])

  const close = () => ref.current?.close()
  const ok = data && data !== 'error' ? data : null
  const hasAvg = Boolean(ok?.series.some((s) => s.group === 'avg'))
  const shown = ok ? ok.series.filter((s) => s.group === (hasAvg ? mode : 'best')) : []
  const first = shown.length ? Math.min(...shown.map((s) => s.points[0]?.[0] ?? Infinity)) : null
  const last = shown.length ? Math.max(...shown.map((s) => s.last)) : null
  const short = first == null || last == null || last - first < 1

  return (
    <dialog ref={ref} className="pc" aria-labelledby={head} onClick={(e) => e.target === ref.current && close()} onClose={onClose}>
      <div className="pc-box">
        <header className="pc-top">
          <span className="pc-top-icon">
            <Icon name="i-chart" size={18} />
          </span>
          <div className="pc-top-text">
            <p className="eyebrow">{t('Historique des prix')}</p>
            <h2 id={head}>{title}</h2>
            {sub ? <p className="pc-sub">{sub}</p> : null}
          </div>
          <button type="button" className="pc-close" onClick={close} aria-label={t('Fermer')}>
            ×
          </button>
        </header>

        {data === undefined ? (
          <Loader size="sm" label={t('Historique…')} />
        ) : data === 'error' ? (
          <p className="pc-empty">{t('L’historique ne répond pas pour le moment. Réessaie dans un instant.')}</p>
        ) : !ok || short ? (
          <Empty data={ok} first={first} shown={shown} />
        ) : (
          <>
            <div className="pc-tools">
              <div className="pc-seg" role="radiogroup" aria-label={t('Période')}>
                {PERIODS.map((p) => (
                  <button
                    key={p.days}
                    type="button"
                    role="radio"
                    aria-checked={period === p.days}
                    className={period === p.days ? 'is-on' : ''}
                    onClick={() => periodStore.set(p.days)}
                  >
                    {p.label ? t(p.label) : t('{n} j', { n: p.days })}
                  </button>
                ))}
              </div>
              {hasAvg ? (
                <div className="pc-seg" role="radiogroup" aria-label={t('Prix affichés')}>
                  <button type="button" role="radio" aria-checked={mode === 'best'} className={mode === 'best' ? 'is-on' : ''} onClick={() => setMode('best')}>
                    {t('Meilleur prix')}
                  </button>
                  <button type="button" role="radio" aria-checked={mode === 'avg'} className={mode === 'avg' ? 'is-on' : ''} onClick={() => setMode('avg')}>
                    {t('Prix moyen')}
                  </button>
                </div>
              ) : null}
            </div>
            <Chart series={shown} unit={t(ok.unit)} first={first!} last={last!} period={period} />
          </>
        )}

        <p className="pc-source">
          {t('Prix déclarés par les joueurs sur UEX')} · {ok ? t(ok.unit) : kind === 'item' ? 'aUEC' : 'aUEC/SCU'}
        </p>
      </div>
    </dialog>
  )
}

// too few days for a line: what is known, and since when it is recorded
function Empty({ data, first, shown }: { data: PriceChartData | null; first: number | null; shown: PriceChartSeries[] }) {
  const t = useT()
  return (
    <div className="pc-empty">
      <p>
        {first != null && Number.isFinite(first)
          ? t('Historique en cours de constitution : premiers relevés le {date}.', { date: date(first, true) })
          : t('Historique en cours de constitution : premiers relevés au prochain passage des données.')}
      </p>
      {data && shown.length ? (
        <dl className="pc-stats">
          {shown.map((s) => {
            const v = valueAt(s, s.last)
            return (
              <div key={s.id} className="pc-stat">
                <dt>
                  <i className={`pc-key is-${s.tone}`} /> {t(s.label)}
                </dt>
                <dd>
                  <b className="pc-big">{v != null ? price(v) : '—'}</b>
                </dd>
              </div>
            )
          })}
        </dl>
      ) : null}
    </div>
  )
}

function Chart({ series, unit, first, last, period }: { series: PriceChartSeries[]; unit: string; first: number; last: number; period: number }) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(720)
  const [cur, setCur] = useState<number | null>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const end = last
  const start = period ? Math.max(first, end - period + 1) : first
  const wide = w >= 560
  const h = wide ? 270 : 220
  const m = { t: 18, r: wide ? 78 : 14, b: 28, l: wide ? 58 : 46 }
  const iw = w - m.l - m.r
  const ih = h - m.t - m.b

  const view = useMemo(() => {
    const runs = series.map((s) => runsOf(s, start, end))
    const vals = runs.flat().map((r) => r.v)
    const y = vals.length ? niceTicks(Math.min(...vals), Math.max(...vals), wide ? 4 : 3) : niceTicks(0, 1, 2)
    return { runs, y }
  }, [series, start, end, wide])

  const x = (d: number) => m.l + (end === start ? iw / 2 : ((d - start) / (end - start)) * iw)
  const y = (v: number) => m.t + ih - ((v - view.y.lo) / (view.y.hi - view.y.lo || 1)) * ih

  // day ticks a round number of days apart, as many as the width allows
  const span = end - start
  const every = [1, 2, 7, 14, 30, 61, 91, 182].find((n) => span / n <= (wide ? 6 : 3)) ?? 365
  const dayTicks: number[] = []
  for (let d = end; d >= start; d -= every) dayTicks.unshift(d)

  const path = (runs: Run[]) => {
    let p = ''
    runs.forEach((r, i) => {
      const prev = runs[i - 1]
      p += prev && prev.to === r.from ? ` V${y(r.v).toFixed(1)}` : ` M${x(r.from).toFixed(1)} ${y(r.v).toFixed(1)}`
      p += ` H${x(r.to).toFixed(1)}`
    })
    return p.trim()
  }
  // a wash under each series' line
  const area = (runs: Run[]) => {
    if (!runs.length) return ''
    const base = (m.t + ih).toFixed(1)
    return `${path(runs)} V${base} H${x(runs[0].from).toFixed(1)} Z`
  }

  // what each series says over the window
  const stats = series.map((s, i) => {
    const runs = view.runs[i]
    const lastV = valueAt(s, end) ?? runs.at(-1)?.v ?? null
    const firstV = runs[0]?.v ?? null
    const vals = runs.map((r) => r.v)
    const min = vals.length ? Math.min(...vals) : null
    const max = vals.length ? Math.max(...vals) : null
    return {
      s,
      lastV,
      pct: firstV && lastV != null ? ((lastV - firstV) / firstV) * 100 : null,
      min,
      max,
      minAt: runs.find((r) => r.v === min),
      maxAt: runs.find((r) => r.v === max),
    }
  })

  const dayAt = (px: number) => Math.max(start, Math.min(end, Math.round(start + ((px - m.l) / (iw || 1)) * (end - start))))
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setCur(dayAt(((e.clientX - r.left) / r.width) * w))
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, PageUp: -7, PageDown: 7 }
    if (e.key in step) setCur((c) => Math.max(start, Math.min(end, (c ?? end) + step[e.key])))
    else if (e.key === 'Home') setCur(start)
    else if (e.key === 'End') setCur(end)
    else return
    e.preventDefault()
  }
  const readout = cur == null ? null : series.map((s) => ({ s, v: valueAt(s, cur) }))
  const single = series.length === 1
  const label = t('{series} du {from} au {to}, en {unit}', {
    series: series.map((s) => t(s.label)).join(', '),
    from: date(start, true),
    to: date(end, true),
    unit,
  })

  return (
    <>
      {series.length > 1 ? (
        <ul className="pc-legend">
          {series.map((s) => (
            <li key={s.id}>
              <i className={`pc-key is-${s.tone}`} /> {t(s.label)}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        ref={box}
        className="pc-plot"
        tabIndex={0}
        role="group"
        aria-label={`${label}. ${t('Flèches gauche et droite pour parcourir les jours.')}`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setCur(null)}
        onFocus={() => setCur((c) => c ?? end)}
        onBlur={() => setCur(null)}
        onKeyDown={onKey}
      >
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
          {view.y.ticks.map((v) => (
            <g key={v}>
              <line className="pc-grid" x1={m.l} x2={m.l + iw} y1={y(v)} y2={y(v)} />
              <text className="pc-ytick" x={m.l - 8} y={y(v)} dy="0.32em">
                {tick(v)}
              </text>
            </g>
          ))}
          {dayTicks.map((d) => (
            <text key={d} className="pc-xtick" x={x(d)} y={h - 8} textAnchor={d === start && d !== end ? 'start' : d === end ? 'end' : 'middle'}>
              {date(d)}
            </text>
          ))}
          {series.map((s, i) => (
            <g key={s.id} className={`pc-series is-${s.tone}`}>
              {single ? <path className="pc-area" d={area(view.runs[i])} /> : null}
              <path className="pc-line" d={path(view.runs[i])} />
            </g>
          ))}
          {/* lowest and highest of a lone series, marked where they happened */}
          {single && stats[0].min !== stats[0].max && stats[0].minAt && stats[0].maxAt
            ? (['min', 'max'] as const).map((k) => {
                const r = k === 'min' ? stats[0].minAt! : stats[0].maxAt!
                const cx = x(r.from)
                return (
                  <g key={k} className={`pc-mark is-${series[0].tone}`}>
                    <circle cx={cx} cy={y(r.v)} r={3.5} />
                    <text x={Math.min(Math.max(cx, m.l + 30), m.l + iw - 30)} y={y(r.v) + (k === 'max' ? -9 : 16)} textAnchor="middle">
                      {k} {price(r.v)}
                    </text>
                  </g>
                )
              })
            : null}
          {/* the last price, at the end of each line */}
          {stats.map((st) =>
            st.lastV != null ? (
              <g key={st.s.id} className={`pc-end is-${st.s.tone}`}>
                <circle cx={x(end)} cy={y(st.lastV)} r={4} />
                {wide ? (
                  <text x={x(end) + 9} y={y(st.lastV)} dy="0.32em">
                    {price(st.lastV)}
                  </text>
                ) : null}
              </g>
            ) : null,
          )}
          {cur != null ? (
            <g className="pc-cursor">
              <line x1={x(cur)} x2={x(cur)} y1={m.t} y2={m.t + ih} />
              {readout!.map(({ s, v }) => (v != null ? <circle key={s.id} className={`is-${s.tone}`} cx={x(cur)} cy={y(v)} r={4} /> : null))}
            </g>
          ) : null}
        </svg>
        {cur != null ? (
          <div className={`pc-tip${x(cur) > w / 2 ? ' is-left' : ''}`} style={{ left: x(cur) }} aria-hidden="true">
            <span className="pc-tip-date">{date(cur, true)}</span>
            {readout!.map(({ s, v }) => (
              <span key={s.id} className="pc-tip-row">
                <i className={`pc-key is-${s.tone}`} />
                <b>{v != null ? price(v) : '—'}</b>
                <small>{t(s.label)}</small>
              </span>
            ))}
          </div>
        ) : null}
        <span className="pc-live" aria-live="polite">
          {cur != null ? `${date(cur, true)} : ${readout!.map(({ s, v }) => `${t(s.label)} ${v != null ? price(v) : t('pas de prix')}`).join(', ')}` : ''}
        </span>
      </div>
      {period && end - first + 1 < period ? <p className="pc-note">{t('Historique disponible depuis le {date}.', { date: date(first, true) })}</p> : null}

      <dl className="pc-stats">
        {stats.map((st) => (
          <div key={st.s.id} className="pc-stat">
            <dt>
              <i className={`pc-key is-${st.s.tone}`} /> {t(st.s.label)}
            </dt>
            <dd>
              <span>
                {t('Dernier')} <b className="pc-big">{st.lastV != null ? price(st.lastV) : '—'}</b>
              </span>
              <span>
                {t('Sur la période')} <Delta pct={st.pct} />
              </span>
              <span>
                {t('Min')} <b>{st.min != null ? price(st.min) : '—'}</b>
              </span>
              <span>
                {t('Max')} <b>{st.max != null ? price(st.max) : '—'}</b>
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <Readings series={series} start={start} end={end} />
    </>
  )
}

// every day a price moved, newest first (the chart in figures)
function Readings({ series, start, end }: { series: PriceChartSeries[]; start: number; end: number }) {
  const t = useT()
  const days = [...new Set([start, ...series.flatMap((s) => s.points.map((p) => p[0]).filter((d) => d > start && d <= end))])]
    .sort((a, b) => b - a)
    .slice(0, 120)
  return (
    <details className="pc-table">
      <summary>{t('Voir les relevés ({n})', { n: days.length })}</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">{t('Date')}</th>
            {series.map((s) => (
              <th key={s.id} scope="col">
                {t(s.label)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d}>
              <th scope="row">{date(d, true)}</th>
              {series.map((s) => {
                const v = valueAt(s, d)
                return <td key={s.id}>{v != null ? price(v) : '—'}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
