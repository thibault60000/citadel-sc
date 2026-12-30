import { useEffect, useRef, useState } from 'react'
import { MAX_ZOOM, type Hit, type Pt, type View } from './types'

const hitOf = (t: EventTarget | null): Hit | null => {
  const el = (t as Element | null)?.closest?.('[data-hit]')
  if (!el) return null
  const [type, ...rest] = (el.getAttribute('data-hit') ?? '').split(':')
  return { type: type as Hit['type'], id: rest.join(':') }
}

// `bound`: how far the sketch spreads from its centre, in world units
export function usePanZoom(bound: number, onTap: (h: Hit | null) => void, onHover: (h: Hit | null) => void) {
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 600, h: 480 })
  const [view, setView] = useState<View>({ cx: 0, cy: 0, k: 1 })
  const cur = useRef(view)
  const goal = useRef(view)
  const raf = useRef(0)
  const fit = Math.min(size.w, size.h) / (bound * 2)

  const clamp = (v: View): View => {
    const k = Math.max(fit * 0.85, Math.min(fit * MAX_ZOOM, v.k))
    const b = bound
    return { k, cx: Math.max(-b, Math.min(b, v.cx)), cy: Math.max(-b, Math.min(b, v.cy)) }
  }

  // eased toward the goal, frame after frame; drags move both at once
  const animate = (to: View, instant = false) => {
    goal.current = clamp(to)
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (instant || reduce) {
      cur.current = goal.current
      setView(goal.current)
      return
    }
    if (raf.current) return
    const tick = () => {
      const c = cur.current
      const g = goal.current
      const lk = Math.log(c.k) + (Math.log(g.k) - Math.log(c.k)) * 0.22
      const next = { cx: c.cx + (g.cx - c.cx) * 0.22, cy: c.cy + (g.cy - c.cy) * 0.22, k: Math.exp(lk) }
      const done = Math.abs(next.cx - g.cx) * next.k < 0.4 && Math.abs(next.cy - g.cy) * next.k < 0.4 && Math.abs(next.k / g.k - 1) < 0.002
      cur.current = done ? g : next
      setView(cur.current)
      raf.current = done ? 0 : requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  // zoom by a factor, keeping the point under (sx, sy) in place
  const zoomAt = (factor: number, sx = size.w / 2, sy = size.h / 2) => {
    const g = goal.current
    const k = Math.max(fit * 0.85, Math.min(fit * MAX_ZOOM, g.k * factor))
    const wx = g.cx + (sx - size.w / 2) / g.k
    const wy = g.cy + (sy - size.h / 2) / g.k
    animate({ k, cx: wx - (sx - size.w / 2) / k, cy: wy - (sy - size.h / 2) / k })
  }

  // follow the frame's size
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const pointers = useRef(new Map<number, Pt>())
  const gesture = useRef<{ view: View; pts: Pt[]; moved: boolean; hit: Hit | null } | null>(null)

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = stage.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const down = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('a, button, .rmap-card')) return
    stage.current?.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, local(e))
    cancelAnimationFrame(raf.current)
    raf.current = 0
    goal.current = cur.current
    gesture.current = {
      view: cur.current,
      pts: [...pointers.current.values()],
      moved: false,
      hit: pointers.current.size === 1 ? hitOf(e.target) : null,
    }
  }
  const move = (e: React.PointerEvent) => {
    const g = gesture.current
    if (!g || !pointers.current.has(e.pointerId)) {
      if (e.pointerType === 'mouse') onHover(hitOf(e.target))
      return
    }
    pointers.current.set(e.pointerId, local(e))
    const pts = [...pointers.current.values()]
    if (pts.length !== g.pts.length) {
      gesture.current = { view: cur.current, pts, moved: true, hit: null }
      return
    }
    const v = g.view
    if (pts.length === 1) {
      const dx = pts[0].x - g.pts[0].x
      const dy = pts[0].y - g.pts[0].y
      if (Math.abs(dx) + Math.abs(dy) > 4) g.moved = true
      if (!g.moved) return
      const next = clamp({ ...v, cx: v.cx - dx / v.k, cy: v.cy - dy / v.k })
      cur.current = goal.current = next
      setView(next)
    } else {
      // pinch: the zoom follows the spread of the fingers, the view their middle
      g.moved = true
      const [a, b] = pts
      const [a0, b0] = g.pts
      const ratio = Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, Math.hypot(a0.x - b0.x, a0.y - b0.y))
      const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const k = Math.max(fit * 0.85, Math.min(fit * MAX_ZOOM, v.k * ratio))
      const wx = v.cx + (m0.x - size.w / 2) / v.k
      const wy = v.cy + (m0.y - size.h / 2) / v.k
      const next = clamp({ k, cx: wx - (m.x - size.w / 2) / k, cy: wy - (m.y - size.h / 2) / k })
      cur.current = goal.current = next
      setView(next)
    }
  }
  const up = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    if (pointers.current.size) {
      if (g) gesture.current = { view: cur.current, pts: [...pointers.current.values()], moved: true, hit: null }
      return
    }
    gesture.current = null
    if (!g || g.moved) return
    onTap(g.hit)
  }

  // the wheel zooms at the pointer (a native listener, so the page does not scroll meanwhile)
  const zoomRef = useRef(zoomAt)
  zoomRef.current = zoomAt
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      zoomRef.current(Math.exp(-Math.max(-300, Math.min(300, d)) * 0.0022), e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  return { stage, size, fit, view, goal, animate, clamp, zoomAt, down, move, up }
}
