import { useEffect, useRef, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { drawOverlay, drawScene, frameCaption, HALO, type DrawInput } from '@/lib/armada/draw'
import { cornerAt, legendBox, onEdge, resized } from '@/lib/armada/frames'
import type { Box, Layout, Measure } from '@/lib/armada/layout'
import { ACCENTS, type Scene } from '@/lib/armada/model'
import type { Sprites } from '@/lib/armada/sprites'
import { dropExtras, isFrame, isText, withShips, type SceneEditing } from './editing'

// the stage canvas: drawn on each change, and what the mouse, a finger or the keyboard do on it

// snap distance to the other ships' lines, in stage units
const SNAP = 9

interface Drag {
  // « resize » drags a corner of the one selected frame
  kind: 'move' | 'marquee' | 'resize'
  // pointer down and current position, stage units
  x0: number
  y0: number
  x: number
  y: number
  moved: boolean
  // the ship under the pointer, which snaps
  lead: Box | null
  dx: number
  dy: number
  guides: { x?: number; y?: number }[]
  // what the selected frames hold, moved with them
  carry: string[]
  corner: number
  // the frame being resized, as it is now
  frame: Box | null
}

export function useCanvas({
  paint,
  sprites,
  input,
  scene,
  layout,
  viewer,
  measure,
  selected,
  setSelected,
  hover,
  setHover,
  extraIds,
  edit,
  studio,
  panelOpen,
}: {
  // repaints on the next frame
  paint: RefObject<() => void>
  sprites: Sprites
  input: Omit<DrawInput, 'px' | 'placeholders' | 'sprite'> | null
  scene: Scene | null
  layout: Layout | null
  viewer: boolean
  measure: { fn: Measure }
  selected: string[]
  setSelected: Dispatch<SetStateAction<string[]>>
  hover: string | null
  setHover: Dispatch<SetStateAction<string | null>>
  extraIds: Set<string>
  edit: SceneEditing
  // the stage changes size with these
  studio: boolean
  panelOpen: boolean
}) {
  const { boxOf, carried, moveBy, patchFrames, commit, idsOf, undo, redo } = edit
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const frame = useRef(0)

  paint.current = () => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const c = canvas.current
      const g = c?.getContext('2d')
      if (!c || !g || !input) return
      const px = c.width / input.layout.W
      g.setTransform(px, 0, 0, px, 0, 0)
      const d = drag.current
      const moving = d?.kind === 'move' && d.moved ? d : null
      const sizing = d?.kind === 'resize' && d.frame ? d.frame : null
      // what is being moved is drawn where the pointer has it, the scene itself is unchanged until released
      const going = moving ? [...selected, ...moving.carry] : []
      const shift = (b: Box): Box => (moving ? { ...b, x: b.x + moving.dx, y: b.y + moving.dy } : b)
      const live: Layout = moving
        ? {
            ...input.layout,
            ships: input.layout.ships.map((p) =>
              going.includes(p.id) ? { ...p, box: shift(p.box), label: p.label && { ...p.label, cx: p.label.cx + moving.dx, y: p.label.y + moving.dy } } : p,
            ),
          }
        : input.layout
      const liveScene =
        moving || sizing
          ? {
              ...input.scene,
              texts: input.scene.texts.map((x) => (going.includes(`t:${x.id}`) ? { ...x, x: x.x + moving!.dx, y: x.y + moving!.dy } : x)),
              frames: input.scene.frames.map((f) =>
                sizing && selected[0] === `f:${f.id}`
                  ? { ...f, ...sizing }
                  : going.includes(`f:${f.id}`)
                    ? { ...f, x: f.x + moving!.dx, y: f.y + moving!.dy }
                    : f,
              ),
            }
          : input.scene
      drawScene(g, {
        ...input,
        scene: liveScene,
        layout: live,
        px,
        placeholders: true,
        sprite: (e, size) => (e.src ? sprites.get(e.src, size * (1 + 2 * HALO), input.scene.halo) : null),
      })
      if (viewer) return
      const marquee =
        d?.kind === 'marquee' && d.moved ? { x: Math.min(d.x0, d.x), y: Math.min(d.y0, d.y), w: Math.abs(d.x - d.x0), h: Math.abs(d.y - d.y0) } : null
      drawOverlay(g, live, {
        selected: selected.flatMap((id) => {
          const b = sizing && isFrame(id) ? sizing : boxOf(id)
          return b ? [shift(b)] : []
        }),
        hover: hover && !selected.includes(hover) ? boxOf(hover) : null,
        guides: moving?.guides ?? [],
        marquee,
        accent: ACCENTS[input.scene.accent],
      })
    })
  }
  useEffect(() => paint.current())

  // canvas pixels match its box on screen (twice at most on a dense screen)
  useEffect(() => {
    const el = stage.current
    const c = canvas.current
    if (!el || !c || !layout) return
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(1, Math.round(el.clientWidth * dpr))
      const h = Math.max(1, Math.round((w * layout.H) / layout.W))
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
      paint.current()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [layout?.W, layout?.H, layout, studio, panelOpen, paint])

  // ------------------------------------------------------------- the pointer --
  const point = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * (layout?.W ?? 1), y: ((e.clientY - r.top) / r.height) * (layout?.H ?? 1) }
  }
  const hit = (x: number, y: number): string | null => {
    if (!layout || !scene) return null
    const inside = (b: Box | null, m = 0) => Boolean(b && x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m)
    for (let i = scene.texts.length - 1; i >= 0; i -= 1) if (inside(boxOf(`t:${scene.texts[i].id}`), 6)) return `t:${scene.texts[i].id}`
    for (let i = layout.ships.length - 1; i >= 0; i -= 1) if (inside(layout.ships[i].box, 4)) return layout.ships[i].id
    // a frame is picked by its line or caption, so what is inside it stays in reach
    for (let i = scene.frames.length - 1; i >= 0; i -= 1) {
      const f = scene.frames[i]
      const text = frameCaption(f)
      if (onEdge(f, x, y, 10 * layout.u) || (text && inside(legendBox(f, measure.fn(text, f.size, 700))))) return `f:${f.id}`
    }
    return null
  }
  // the corner of the selected frame under the pointer, which resizes it
  const handle = (x: number, y: number): number | null => {
    if (selected.length !== 1 || !isFrame(selected[0]) || !layout) return null
    const b = boxOf(selected[0])
    return b ? cornerAt({ x: b.x - 5 * layout.u, y: b.y - 5 * layout.u, w: b.w + 10 * layout.u, h: b.h + 10 * layout.u }, x, y, 12 * layout.u) : null
  }

  // snap targets: the stage centre, and the centres, keels and edges of the still ships
  const snap = (lead: Box, dx: number, dy: number, going: string[]) => {
    if (!layout) return { dx, dy, guides: [] }
    const xs: number[] = [layout.W / 2]
    const ys: number[] = [layout.H / 2]
    for (const p of layout.ships) {
      if (going.includes(p.id)) continue
      xs.push(p.box.x, p.box.x + p.box.w / 2, p.box.x + p.box.w)
      ys.push(p.box.y, p.box.y + p.box.h / 2, p.box.y + p.box.h)
    }
    const near = (lines: number[], mine: number[]) => {
      let best: { d: number; line: number } | null = null
      for (const l of lines) for (const m of mine) if (Math.abs(l - m) <= SNAP && (!best || Math.abs(l - m) < Math.abs(best.d))) best = { d: l - m, line: l }
      return best
    }
    const sx = near(xs, [lead.x + dx, lead.x + lead.w / 2 + dx, lead.x + lead.w + dx])
    const sy = near(ys, [lead.y + dy, lead.y + lead.h / 2 + dy, lead.y + lead.h + dy])
    return { dx: dx + (sx?.d ?? 0), dy: dy + (sy?.d ?? 0), guides: [...(sx ? [{ x: sx.line }] : []), ...(sy ? [{ y: sy.line }] : [])] }
  }

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (viewer || e.button !== 0) return
    const { x, y } = point(e)
    const base = { x0: x, y0: y, x, y, moved: false, dx: 0, dy: 0, guides: [], carry: [], corner: 0, frame: null }
    const corner = handle(x, y)
    if (corner !== null) {
      drag.current = { ...base, kind: 'resize', lead: null, corner }
      e.currentTarget.setPointerCapture(e.pointerId)
      return
    }
    const id = hit(x, y)
    let sel = selected
    if (id) {
      if (e.shiftKey || e.ctrlKey || e.metaKey) sel = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]
      else if (!selected.includes(id)) sel = [id]
      setSelected(sel)
    }
    const kind = id && sel.includes(id) ? 'move' : 'marquee'
    drag.current = { ...base, kind, lead: id ? boxOf(id) : null, carry: kind === 'move' ? carried(sel) : [] }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (viewer) return
    const { x, y } = point(e)
    const d = drag.current
    if (!d) {
      const corner = handle(x, y)
      e.currentTarget.style.cursor = corner === null ? '' : corner % 2 ? 'nesw-resize' : 'nwse-resize'
      const id = corner === null ? hit(x, y) : selected[0]
      if (id !== hover) setHover(id)
      return
    }
    d.x = x
    d.y = y
    if (!d.moved && Math.hypot(x - d.x0, y - d.y0) < (layout?.W ?? 2000) * 0.004) return
    d.moved = true
    if (d.kind === 'move') {
      const s = d.lead && !e.altKey ? snap(d.lead, x - d.x0, y - d.y0, [...selected, ...d.carry]) : { dx: x - d.x0, dy: y - d.y0, guides: [] }
      Object.assign(d, s)
    } else if (d.kind === 'resize') {
      const b = boxOf(selected[0])
      // Shift keeps width equal to height (a square or a circle)
      if (b && layout) d.frame = resized(b, d.corner, x, y, e.shiftKey, 40 * layout.u)
    }
    paint.current()
  }
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current
    drag.current = null
    if (!d || viewer) return
    if (d.kind === 'move' && d.moved) moveBy(selected, d.dx, d.dy)
    else if (d.kind === 'resize') {
      if (d.frame) patchFrames([selected[0].slice(2)], d.frame)
    } else if (d.kind === 'marquee') {
      if (!d.moved) {
        if (!e.shiftKey) setSelected([])
      } else if (layout) {
        const m = { x0: Math.min(d.x0, d.x), y0: Math.min(d.y0, d.y), x1: Math.max(d.x0, d.x), y1: Math.max(d.y0, d.y) }
        setSelected(layout.ships.filter((p) => p.box.x < m.x1 && p.box.x + p.box.w > m.x0 && p.box.y < m.y1 && p.box.y + p.box.h > m.y0).map((p) => p.id))
      }
    }
    paint.current()
  }
  // a finger on a selected ship moves it; anywhere else it scrolls the page
  useEffect(() => {
    const c = canvas.current
    if (!c || viewer) return
    const start = (e: TouchEvent) => {
      const touch = e.touches[0]
      const r = c.getBoundingClientRect()
      const id = touch && layout ? hit(((touch.clientX - r.left) / r.width) * layout.W, ((touch.clientY - r.top) / r.height) * layout.H) : null
      if (id && selected.includes(id)) e.preventDefault()
    }
    c.addEventListener('touchstart', start, { passive: false })
    return () => c.removeEventListener('touchstart', start)
  })

  const onKey = (e: React.KeyboardEvent) => {
    if (viewer || !scene) return
    const mod = e.ctrlKey || e.metaKey
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault()
      redo()
    } else if (mod && e.key.toLowerCase() === 'a') {
      e.preventDefault()
      setSelected(layout?.ships.map((p) => p.id) ?? [])
    } else if (e.key === 'Escape') setSelected([])
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selected.length) {
      // a ship of the fleet is hidden, a ship added to the scene leaves it
      e.preventDefault()
      const texts = new Set(selected.filter(isText).map((s) => s.slice(2)))
      const frames = new Set(selected.filter(isFrame).map((s) => s.slice(2)))
      const ids = idsOf(selected)
      const next = dropExtras(
        withShips(
          scene,
          ids.filter((id) => !extraIds.has(id)),
          { hidden: true },
        ),
        ids.filter((id) => extraIds.has(id)),
      )
      commit({ ...next, texts: next.texts.filter((x) => !texts.has(x.id)), frames: next.frames.filter((f) => !frames.has(f.id)) })
      setSelected([])
    } else if (e.key.startsWith('Arrow') && selected.length) {
      e.preventDefault()
      const step = e.shiftKey ? 20 : 2
      moveBy(
        selected,
        e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0,
        e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0,
        'nudge',
      )
    }
  }

  return { canvas, stage, drag, onDown, onMove, onUp, onKey }
}
