'use client'

import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { CRATE_SIZES, crateCounts, type CrateSize } from '@/lib/ships/cargo'
import { layoutHold, packHold, type PackMode, type Placed } from '@/lib/ships/packing'
import type { HoldGrid } from '@/lib/ships/types'
import { num, plural } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { t } from '@/i18n/runtime'
import { Icon } from './icon'
import '@/styles/cargo-hold.css'

// inline SVG, faces sorted back to front; faces hidden by a neighbour are left out, so a 4 608 SCU hold of
// 1 SCU crates stays a couple of thousand polygons

// cold for the small crates, warm for the big ones
const COLOR: Record<CrateSize, string> = {
  1: '#a3e635',
  2: '#22d3ee',
  4: '#60a5fa',
  8: '#a78bfa',
  16: '#e879f9',
  24: '#fb7185',
  32: '#fbbf24',
}

// a colour towards white (f > 0) or black (f < 0)
function shade(hex: string, f: number) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const to = f > 0 ? 255 : 0
  return `rgb(${c.map((v) => Math.round(v + (to - v) * Math.abs(f))).join(',')})`
}
const FACES = Object.fromEntries(
  CRATE_SIZES.map((s) => [s, { top: shade(COLOR[s], 0.16), left: shade(COLOR[s], -0.2), right: shade(COLOR[s], -0.45), edge: shade(COLOR[s], -0.7) }]),
) as Record<CrateSize, { top: string; left: string; right: string; edge: string }>

// SVG units per SCU cube, and the gap around each crate (in cubes)
const K = 10
const GAP = 0.06
// azimuth from the grid's length axis, and elevation; a long hold is seen from the side (three quarters on a
// phone, so it comes out bigger) and dragging never turns it far enough to hide a face
const EL = [26, 40]
const TURN = 12
const START = { az: 0, el: 32 }
const clamp = (v: number, [a, b]: number[]) => Math.min(b, Math.max(a, v))

type Pt = [number, number]
function projector(az: number, el: number) {
  const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180]
  const [ca, sa, se, ce] = [Math.cos(a), Math.sin(a), Math.sin(e), Math.cos(e)]
  return (x: number, y: number, z: number): Pt => [(x * ca - z * sa) * K, ((x * sa + z * ca) * se - y * ce) * K]
}
const pts = (list: Pt[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

// SCU cubes to metres
const m = (cubes: number) => num(cubes * 1.25, 2)
const crates = (n: number, s: number) => t('× {n} {crates} de {s} SCU', { n: num(n), crates: plural(n, 'caisse'), s })

// faces: 1 top, 2 right side, 4 left side
interface Box {
  slot: number
  c: Placed
  faces: number
}

// children: notes on crate sizes, under the legend
// fold: puts that text and the grid list behind a chevron where room is short (the comparator)
export function CargoHold({ hold: given, sizes: allowed, children, fold }: { hold: HoldGrid[]; sizes: CrateSize[]; children?: ReactNode; fold?: boolean }) {
  const t = useT()
  const [mode, setMode] = useState<PackMode>('mix')
  // the game's crate limit binds the freight terminal; by hand, with a tractor beam, what physically fits the grid goes in
  const top = Math.max(0, ...allowed)
  const byHand = useMemo(() => CRATE_SIZES.filter((c) => given.some((g) => crateCounts([[g.w, g.h, g.l]], [c])[c])), [given])
  const limited = byHand.some((c) => c > top)
  const [hand, setHand] = useState(false)
  const hold = useMemo(() => (hand ? given.map((g) => ({ ...g, box: null })) : given), [hand, given])
  const sizes = hand ? byHand : allowed
  const slots = useMemo(() => layoutHold(hold), [hold])
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const q = window.matchMedia('(max-width: 560px)')
    const on = () => setNarrow(q.matches)
    on()
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  const base = useMemo(() => {
    const across = Math.max(...slots.map((s) => s.x + s.a)) - Math.min(...slots.map((s) => s.x))
    const along = Math.max(...slots.map((s) => s.z + s.b))
    const az = along > across * 1.4 ? (narrow ? 46 : 58) : across > along * 1.4 ? (narrow ? 36 : 30) : 42
    return { az, range: [-Math.min(TURN, az - 14), Math.min(TURN, 76 - az)] }
  }, [slots, narrow])
  // drag state: azimuth turned from the base one, and elevation
  const [turn, setTurn] = useState(START)
  const view = { az: base.az + clamp(turn.az, base.range), el: turn.el }
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null)
  // the grid pointed at in the list, lit in the picture
  const [lit, setLit] = useState<number | null>(null)
  const drag = useRef<{ x: number; y: number; az: number; el: number; touch: boolean } | null>(null)
  // one redraw per frame while dragging
  const pending = useRef<typeof START | null>(null)
  const stage = useRef<HTMLDivElement>(null)

  const pack = useMemo(() => packHold(hold, mode, sizes), [hold, mode, sizes])
  const capacity = hold.reduce((a, g) => a + g.w * g.h * g.l * g.n, 0)
  // with several grids, number each one, or only the front one of each kind when there are many
  const labelled = hold.length > 1 || hold[0]?.n > 1
  const labels = useMemo(() => {
    const front = new Map(slots.map((s, i) => [s.g, i]))
    return slots.map((s, i) => labelled && (slots.length <= 8 || front.get(s.g) === i))
  }, [slots, labelled])

  // crates with a face in sight; a face touching a neighbour all over is hidden
  const boxes = useMemo(() => {
    const visible = pack.grids.map((p, g) => {
      const { w, h, l } = hold[g]
      const occ = new Uint8Array(w * h * l)
      // the cubes of a box, by their index in occ
      const cubes = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
        const out: number[] = []
        for (let x = x0; x < x1; x += 1) {
          for (let y = y0; y < y1; y += 1) {
            for (let z = z0; z < z1; z += 1) out.push((x * h + y) * l + z)
          }
        }
        return out
      }
      for (const c of p.crates) for (const k of cubes(c.x, c.x + c.w, c.y, c.y + c.h, c.z, c.z + c.l)) occ[k] = 1
      const full = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => cubes(x0, x1, y0, y1, z0, z1).every((k) => occ[k])
      return p.crates
        .map((c) => {
          const [x1, y1, z1] = [c.x + c.w, c.y + c.h, c.z + c.l]
          const top = y1 >= h || !full(c.x, x1, y1, y1 + 1, c.z, z1)
          const right = x1 >= w || !full(x1, x1 + 1, c.y, y1, c.z, z1)
          const left = z1 >= l || !full(c.x, x1, c.y, y1, z1, z1 + 1)
          return { c, faces: (top ? 1 : 0) | (right ? 2 : 0) | (left ? 4 : 0) }
        })
        .filter((b) => b.faces)
    })
    return slots.flatMap((s, slot) => visible[s.g].map((b): Box => ({ slot, ...b })))
  }, [pack, hold, slots])

  // fits the grids at every angle the drag allows, so turning never crops nor zooms
  const frame = useMemo(() => {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const az of [base.az + base.range[0], base.az, base.az + base.range[1]]) {
      for (const el of EL) {
        const P = projector(az, el)
        for (const s of slots) {
          const h = hold[s.g].h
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
        }
      }
    }
    // a small hold is not blown up past a few cubes wide, and the picture stays wider than tall
    const pad = K * 0.8
    let [w, h] = [x1 - x0 + 2 * pad, y1 - y0 + 2 * pad]
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
    w = Math.max(w, 13 * K, h / 0.72)
    h = Math.max(h, w * 0.42)
    return { x: cx - w / 2, y: cy - h / 2, w, h }
  }, [slots, hold, base])

  const P = useMemo(() => projector(view.az, view.el), [view.az, view.el])
  // the polygons, back to front: per crate its two sides then its top
  const faces = useMemo(
    () =>
      boxes.map(({ slot, c, faces: f }) => {
        const s = slots[slot]
        const [x0, x1] = [s.x + c.x + GAP, s.x + c.x + c.w - GAP]
        const [z0, z1] = [s.z + c.z + GAP, s.z + c.z + c.l - GAP]
        const [y0, y1] = [s.y + c.y + GAP * 0.4, s.y + c.y + c.h - GAP * 0.6]
        return {
          right: f & 2 ? pts([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)]) : null,
          left: f & 4 ? pts([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]) : null,
          top: f & 1 ? pts([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)]) : null,
          // the lid of a big enough crate, a thin inset line
          lid:
            f & 1 && boxes.length < 700 && c.w + c.l >= 3
              ? pts([P(x0 + 0.22, y1, z0 + 0.22), P(x1 - 0.22, y1, z0 + 0.22), P(x1 - 0.22, y1, z1 - 0.22), P(x0 + 0.22, y1, z1 - 0.22)])
              : null,
        }
      }),
    [boxes, slots, P],
  )
  // floors (a line per SCU cube), and the cage of each grid: back post first, the rest over the crates
  const grids = useMemo(
    () =>
      slots.map((s) => {
        const g = hold[s.g]
        const [x1, z1, y0, y1] = [s.x + s.a, s.z + s.b, s.y, s.y + g.h]
        let lines = ''
        for (let i = 1; i < s.a; i += 1) lines += `M${pts([P(s.x + i, y0, s.z), P(s.x + i, y0, z1)])}`
        for (let j = 1; j < s.b; j += 1) lines += `M${pts([P(s.x, y0, s.z + j), P(x1, y0, s.z + j)])}`
        const top = [P(s.x, y1, s.z), P(x1, y1, s.z), P(x1, y1, z1), P(s.x, y1, z1)]
        return {
          ext: Boolean(g.ext),
          floor: pts([P(s.x, y0, s.z), P(x1, y0, s.z), P(x1, y0, z1), P(s.x, y0, z1)]),
          lines: lines.replace(/ /g, 'L'),
          back: `M${pts([P(s.x, y0, s.z), top[0]]).replace(' ', 'L')}`,
          cage:
            `M${pts([...top, top[0]]).replace(/ /g, 'L')}` +
            [
              [x1, s.z],
              [s.x, z1],
              [x1, z1],
            ]
              .map(([x, z]) => `M${pts([P(x, y0, z), P(x, y1, z)]).replace(' ', 'L')}`)
              .join(''),
          label: P(s.x + s.a / 2, y1, s.z + s.b / 2),
        }
      }),
    [slots, hold, P],
  )

  const floor = (si: number) => {
    const g = grids[si]
    return (
      <g key={`f${si}`} className={`ch3d-floor${g.ext ? ' is-ext' : ''}${lit === slots[si].g ? ' is-lit' : ''}`}>
        <polygon points={g.floor} />
        <path d={g.lines} />
        <path className="ch3d-post" d={g.back} />
      </g>
    )
  }
  // crates grid by grid (boxes come in slot order), each cage over its own crates; floors on the hold floor go
  // first, and a grid set over another gets its floor over the crates below
  const scene = useMemo(() => {
    const out: ReactNode[] = []
    let i = 0
    slots.forEach((s, si) => {
      if (s.y) out.push(floor(si))
      for (; i < boxes.length && boxes[i].slot === si; i += 1) {
        const f = faces[i]
        const c = FACES[boxes[i].c.size]
        if (f.right) out.push(<polygon key={`${i}r`} data-i={i} points={f.right} fill={c.right} stroke={c.edge} />)
        if (f.left) out.push(<polygon key={`${i}l`} data-i={i} points={f.left} fill={c.left} stroke={c.edge} />)
        if (f.top) out.push(<polygon key={`${i}t`} data-i={i} points={f.top} fill={c.top} stroke={c.edge} />)
        if (f.lid) out.push(<polygon key={`${i}d`} className="ch3d-lid" points={f.lid} stroke={c.edge} />)
      }
      const cls = `ch3d-cage${grids[si].ext ? ' is-ext' : ''}${lit === slots[si].g ? ' is-lit' : ''}`
      out.push(<path key={`c${si}`} className={cls} d={grids[si].cage} />)
    })
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps -- floor only reads grids, lit and slots, listed here
  }, [slots, boxes, faces, grids, lit])

  const pct = (p: Pt): Pt => [((p[0] - frame.x) / frame.w) * 100, ((p[1] - frame.y) / frame.h) * 100]
  const pick = (e: PointerEvent) => {
    const i = Number((e.target as Element).getAttribute?.('data-i') ?? NaN)
    const r = stage.current?.getBoundingClientRect()
    if (!Number.isFinite(i) || !r) return setHover(null)
    // the tip stays inside the picture
    setHover({ i, x: clamp(e.clientX - r.left, [110, r.width - 110]), y: Math.max(e.clientY - r.top, 84) })
  }
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return
    drag.current = { x: e.clientX, y: e.clientY, az: clamp(turn.az, base.range), el: turn.el, touch: e.pointerType !== 'mouse' }
    pick(e)
  }
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d) return pick(e)
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y]
    if (Math.abs(dx) + Math.abs(dy) < 4) return
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId)
    setHover(null)
    const next = { az: clamp(d.az - dx * 0.3, base.range), el: d.touch ? d.el : clamp(d.el + dy * 0.25, EL) }
    if (!pending.current)
      requestAnimationFrame(() => {
        setTurn(pending.current!)
        pending.current = null
      })
    pending.current = next
  }
  const up = () => {
    drag.current = null
  }

  const hovered = hover ? boxes[hover.i] : null
  const used = CRATE_SIZES.filter((s) => pack.counts[s]).reverse()
  const ext = hold.some((g) => g.ext)
  const modes: PackMode[] = ['mix', ...sizes]

  const more = (
    <>
      {children}

      <ol className="ch3d-grids">
        {hold.map((g, i) => {
          const p = pack.grids[i]
          const fill = CRATE_SIZES.filter((s) => p.counts[s]).reverse()
          return (
            <li key={i} onPointerEnter={() => setLit(i)} onPointerLeave={() => setLit(null)}>
              {labelled ? <span className="ch3d-num">{i + 1}</span> : null}
              <div>
                <p className="ch3d-grid-head">
                  <b>
                    {g.n > 1 ? `${g.n} × ` : ''}
                    {num(g.w * g.h * g.l)} SCU
                  </b>
                  {g.ext ? <span className="chip chip--violet">{t('Extérieure')}</span> : null}
                  {g.box && g.box < 32 ? <span className="chip chip--amber">{t('Caisse max {n} SCU', { n: g.box })}</span> : null}
                </p>
                <p className="ch3d-grid-dims muted">{t('{w} × {l} m au sol · {h} m de haut', { w: m(g.w), l: m(g.l), h: m(g.h) })}</p>
                <p className="ch3d-grid-fill">
                  {fill.length ? (
                    fill.map((s) => (
                      <span key={s}>
                        <i className="ch3d-dot" style={{ background: COLOR[s] }} />
                        {num(p.counts[s]!)} × {s} SCU
                      </span>
                    ))
                  ) : (
                    <span className="muted">{t('vide avec cette taille')}</span>
                  )}
                  {g.n > 1 && fill.length ? <em>{t('par grille')}</em> : null}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
  return (
    <div className="ch3d">
      {limited ? (
        <div className="ch3d-load" role="group" aria-label={t('Façon de charger')}>
          <button
            type="button"
            className={hand ? undefined : 'is-on'}
            aria-pressed={!hand}
            onClick={() => (setHand(false), setMode((m) => (m === 'mix' || allowed.includes(m as CrateSize) ? m : 'mix')))}
          >
            {t('Au terminal')} <span>{t('jusqu’à {n} SCU', { n: top })}</span>
          </button>
          <button type="button" className={hand ? 'is-on' : undefined} aria-pressed={hand} onClick={() => setHand(true)}>
            {t('À la main')} <span>{t('jusqu’à {n} SCU', { n: Math.max(...byHand) })}</span>
          </button>
        </div>
      ) : null}
      {hand ? (
        <p className="ch3d-hand muted">
          {t('Au rayon tracteur, ces caisses tiennent physiquement dans la soute. Le terminal de fret, lui, ne charge pas plus de {n} SCU par caisse ici.', {
            n: top,
          })}
        </p>
      ) : null}
      <div className="ch3d-modes" role="group" aria-label={t('Remplir la soute avec')}>
        {modes.map((md) => (
          <button
            key={md}
            type="button"
            className={`chip${mode === md ? ' is-on' : ''}`}
            aria-pressed={mode === md}
            onClick={() => {
              setMode(md)
              setHover(null)
            }}
          >
            {md === 'mix' ? (
              t('Mix optimal')
            ) : (
              <>
                <i className="ch3d-dot" style={{ background: COLOR[md] }} />
                {md} SCU
              </>
            )}
          </button>
        ))}
      </div>

      <div className="ch3d-stage" ref={stage}>
        <svg
          viewBox={`${frame.x.toFixed(1)} ${frame.y.toFixed(1)} ${frame.w.toFixed(1)} ${frame.h.toFixed(1)}`}
          role="img"
          aria-label={t('Soute de {cap} SCU chargée de {scu} SCU de caisses', { cap: num(capacity), scu: num(pack.scu) })}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={() => !drag.current && setHover(null)}
          onDoubleClick={() => setTurn(START)}
        >
          {slots.map((s, i) => (s.y ? null : floor(i)))}
          {scene}
          {hovered ? (
            <g className="ch3d-hi">
              {(['right', 'left', 'top'] as const).map((k) => (faces[hover!.i][k] ? <polygon key={k} points={faces[hover!.i][k]!} /> : null))}
            </g>
          ) : null}
        </svg>
        {grids.map((g, i) => {
          if (!labels[i]) return null
          const [x, y] = pct(g.label)
          return (
            <span
              key={i}
              className={`ch3d-label${lit === slots[i].g ? ' is-lit' : ''}`}
              style={{ left: `${x.toFixed(3)}%`, top: `${y.toFixed(3)}%` }}
              aria-hidden="true"
            >
              {slots[i].g + 1}
            </span>
          )
        })}
        {hovered ? (
          <p className="ch3d-tip" style={{ left: hover!.x, top: hover!.y }}>
            <b>{t('Caisse de {n} SCU', { n: hovered.c.size })}</b>
            <span>{t('{w} × {l} m au sol · {h} m de haut', { w: m(hovered.c.w), l: m(hovered.c.l), h: m(hovered.c.h) })}</span>
            {labelled || hold[slots[hovered.slot].g].ext ? (
              <span>
                {hold[slots[hovered.slot].g].ext
                  ? labelled
                    ? t('Grille {n} extérieure', { n: slots[hovered.slot].g + 1 })
                    : t('Grille extérieure')
                  : labelled
                    ? t('Grille {n}', { n: slots[hovered.slot].g + 1 })
                    : t('Grille')}
              </span>
            ) : null}
          </p>
        ) : null}
      </div>

      <div className="ch3d-sum">
        <p className="ch3d-total">
          <b>{num(pack.scu)}</b> / {t('{n} SCU chargés', { n: num(capacity) })}
          <span className="ch3d-bar" aria-hidden="true">
            <i style={{ width: `${capacity ? (pack.scu / capacity) * 100 : 0}%` }} />
          </span>
        </p>
        <ul className="ch3d-legend">
          {used.map((s) => (
            <li key={s}>
              <Swatch size={s} />
              {crates(pack.counts[s]!, s)}
            </li>
          ))}
          {!used.length ? <li className="muted">{t('Aucune caisse de cette taille ne tient dans ces grilles.')}</li> : null}
          {ext ? (
            <li className="ch3d-legend-ext">
              <i aria-hidden="true" /> {t('grille extérieure')}
            </li>
          ) : null}
        </ul>
      </div>

      {fold ? (
        <details className="ch3d-fold">
          <summary>
            {t('Détail : caisses et grilles')}
            <Icon name="i-chevron" size={13} />
          </summary>
          {more}
        </details>
      ) : (
        more
      )}
    </div>
  )
}

function Swatch({ size }: { size: CrateSize }) {
  const c = FACES[size]
  return (
    <svg className="ch3d-swatch" viewBox="0 0 16 16" aria-hidden="true">
      <polygon points="8,1 15,4.5 8,8 1,4.5" fill={c.top} />
      <polygon points="1,4.5 8,8 8,15 1,11.5" fill={c.left} />
      <polygon points="15,4.5 8,8 8,15 15,11.5" fill={c.right} />
    </svg>
  )
}
