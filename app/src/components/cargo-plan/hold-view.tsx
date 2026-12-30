'use client'

import { useMemo, type ReactNode } from 'react'
import type { Bay, planBays } from '@/lib/cargo-plan/place'
import { layoutHold, paintOrder } from '@/lib/ships/packing'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { FACE } from './shared'

// view from the front right and above, like the ship pages' hold
const K = 10
const GAP = 0.06
const AZ = 24
const EL = 32
type Pt = [number, number]
const P = (x: number, y: number, z: number): Pt => {
  const [a, e] = [(AZ * Math.PI) / 180, (EL * Math.PI) / 180]
  return [(x * Math.cos(a) - z * Math.sin(a)) * K, ((x * Math.sin(a) + z * Math.cos(a)) * Math.sin(e) - y * Math.cos(e)) * K]
}
const pts = (list: Pt[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

export function HoldView({
  bays,
  slots,
  put,
  index,
  focus,
  used,
}: {
  bays: Bay[]
  slots: ReturnType<typeof layoutHold>
  put: ReturnType<typeof planBays>['put']
  index: Map<string, number>
  focus: string | null
  used: number[]
}) {
  const t = useT()
  const scene = useMemo(() => {
    // crates of every grid in the layout's shared frame, back to front
    // `bay` is the grid's index in the hold's list and the layout lists grids in drawing order, so join on it
    const at = new Map(slots.map((s) => [s.i, s]))
    const all = put.map((p) => {
      const s = at.get(p.bay)!
      return { ...p, x: s.x + p.x, z: s.z + p.z, y: s.y + p.y, a: p.w, b: p.l }
    })
    return paintOrder(all)
  }, [put, slots])
  const frame = useMemo(() => {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
    slots.forEach((s) => {
      const h = bays[s.i].h
      for (const [x, z] of [
        [s.x, s.z],
        [s.x + s.a, s.z],
        [s.x, s.z + s.b],
        [s.x + s.a, s.z + s.b],
      ])
        for (const y of [s.y, s.y + h]) {
          const [px, py] = P(x, y, z)
          ;[x0, y0, x1, y1] = [Math.min(x0, px), Math.min(y0, py), Math.max(x1, px), Math.max(y1, py)]
        }
    })
    const pad = K * 0.8
    let [w, h] = [x1 - x0 + 2 * pad, y1 - y0 + 2 * pad]
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
    w = Math.max(w, 13 * K, h / 0.72)
    h = Math.max(h, w * 0.42)
    return { x: cx - w / 2, y: cy - h / 2, w, h }
  }, [slots, bays])

  const floors: ReactNode[] = []
  const cages: ReactNode[] = []
  slots.forEach((s) => {
    const i = s.i
    const h = bays[i].h
    const [x1, z1, y0, y1] = [s.x + s.a, s.z + s.b, s.y, s.y + h]
    let lines = ''
    for (let k = 1; k < s.a; k += 1) lines += `M${pts([P(s.x + k, y0, s.z), P(s.x + k, y0, z1)]).replace(' ', 'L')}`
    for (let k = 1; k < s.b; k += 1) lines += `M${pts([P(s.x, y0, s.z + k), P(x1, y0, s.z + k)]).replace(' ', 'L')}`
    const top = [P(s.x, y1, s.z), P(x1, y1, s.z), P(x1, y1, z1), P(s.x, y1, z1)]
    const cage =
      `M${pts([...top, top[0]]).replace(/ /g, 'L')}` +
      [
        [x1, s.z],
        [s.x, z1],
        [x1, z1],
      ]
        .map(([x, z]) => `M${pts([P(x, y0, z), P(x, y1, z)]).replace(' ', 'L')}`)
        .join('')
    floors.push(
      <g key={`f${i}`} className="ch3d-floor">
        <polygon points={pts([P(s.x, y0, s.z), P(x1, y0, s.z), P(x1, y0, z1), P(s.x, y0, z1)])} />
        <path d={lines} />
      </g>,
    )
    const [lx, ly] = P(s.x + s.a / 2, y1, s.z + s.b / 2)
    cages.push(
      <g key={`c${i}`}>
        <path className="ch3d-cage" d={cage} />
        {slots.length > 1 ? (
          <text x={lx} y={ly} className="cp-bay-no" textAnchor="middle" dominantBaseline="middle">
            {i + 1}
          </text>
        ) : null}
      </g>,
    )
  })

  return (
    <div className="ch3d-stage cp-stage">
      <svg
        viewBox={`${frame.x.toFixed(1)} ${frame.y.toFixed(1)} ${frame.w.toFixed(1)} ${frame.h.toFixed(1)}`}
        role="img"
        aria-label={t('Soute chargée de {scu} SCU', { scu: num(used.reduce((a, b) => a + b, 0)) })}
      >
        {floors}
        {scene.map((c, i) => {
          const n = index.get(c.load) ?? 0
          const f = FACE(n)
          const dim = focus != null && focus !== c.load
          const [x0, x1] = [c.x + GAP, c.x + c.w - GAP]
          const [z0, z1] = [c.z + GAP, c.z + c.l - GAP]
          const [y0, y1] = [c.y + GAP * 0.4, c.y + c.h - GAP * 0.6]
          return (
            <g key={i} className={dim ? 'cp-dim' : undefined}>
              <polygon points={pts([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)])} fill={f.right} stroke={f.edge} />
              <polygon points={pts([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)])} fill={f.left} stroke={f.edge} />
              <polygon points={pts([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)])} fill={f.top} stroke={f.edge} />
            </g>
          )
        })}
        {cages}
      </svg>
      {!put.length ? <p className="cp-stage-empty muted">{t('La soute est vide. Ajoute une livraison pour voir ses caisses.')}</p> : null}
    </div>
  )
}

export function BayList({ bays, used }: { bays: Bay[]; used: number[] }) {
  const t = useT()
  if (bays.length < 2) return null
  return (
    <details className="cp-bays-wrap" open={bays.length <= 4}>
      <summary>{t('Détail par grille ({n})', { n: bays.length })}</summary>
      <ul className="cp-bays">
        {bays.map((b, i) => {
          const vol = b.w * b.h * b.l
          return (
            <li key={i}>
              <span>{t('Grille {n}', { n: i + 1 })}</span>
              <i style={{ '--w': `${vol ? Math.min(100, Math.round((used[i] / vol) * 100)) : 0}%` }} aria-hidden="true" />
              <b>
                {num(used[i])} / {num(vol)} SCU
              </b>
              {b.box ? <small>{t('caisses de {size} SCU au plus', { size: b.box })}</small> : null}
            </li>
          )
        })}
      </ul>
    </details>
  )
}
