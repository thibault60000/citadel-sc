// hand-drawn frames around ships, like a fieldset; pure, shared by the drawing, the page and the tests
import type { Box } from './layout'
import type { FrameShape, SceneFrame } from './model'

type Shaped = Box & { shape: FrameShape }

// a round frame tests its ellipse
export function holds(f: Shaped, x: number, y: number): boolean {
  if (f.shape === 'round') {
    const nx = (x - f.x - f.w / 2) / (f.w / 2)
    const ny = (y - f.y - f.h / 2) / (f.h / 2)
    return nx * nx + ny * ny <= 1
  }
  return x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h
}

// within `tol` of the frame's line
export function onEdge(f: Shaped, x: number, y: number, tol: number): boolean {
  if (f.shape === 'round') {
    const rx = f.w / 2
    const ry = f.h / 2
    const dx = x - f.x - rx
    const dy = y - f.y - ry
    // approximate distance to the ellipse along the ray from its centre
    const r = Math.hypot(dx / rx, dy / ry)
    if (!r) return false
    return Math.abs(Math.hypot(dx, dy) * (1 - 1 / r)) <= tol
  }
  const inOuter = x >= f.x - tol && x <= f.x + f.w + tol && y >= f.y - tol && y <= f.y + f.h + tol
  const inInner = x > f.x + tol && x < f.x + f.w - tol && y > f.y + tol && y < f.y + f.h - tol
  return inOuter && !inInner
}

// caption box on the top edge, left on a rectangle, centred on a round
export function legendBox(f: Shaped & Pick<SceneFrame, 'size'>, width: number): Box {
  const pad = f.size * 0.35
  const w = width + 2 * pad
  const x = f.shape === 'round' ? f.x + (f.w - w) / 2 : f.x + Math.min(Math.max(f.size * 0.6, 16), Math.max(0, f.w - w) / 2)
  return { x, y: f.y - f.size * 0.62, w, h: f.size * 1.24 }
}
// left end and baseline of the caption text
export const legendText = (f: Pick<SceneFrame, 'y' | 'size'>, box: Box) => ({ x: box.x + f.size * 0.35, y: f.y + f.size * 0.35 })

// leaves room for a caption on top; a round frame contains the boxes' corners
export function around(boxes: Box[], shape: FrameShape, size: number, margin: number): Box {
  const x0 = Math.min(...boxes.map((b) => b.x)) - margin
  const y0 = Math.min(...boxes.map((b) => b.y)) - margin - size * 0.4
  const x1 = Math.max(...boxes.map((b) => b.x + b.w)) + margin
  const y1 = Math.max(...boxes.map((b) => b.y + b.h)) + margin
  let w = x1 - x0
  let h = y1 - y0
  if (shape === 'round') {
    w *= Math.SQRT2
    h *= Math.SQRT2
  }
  const r = (v: number) => Math.round(v * 10) / 10
  return { x: r((x0 + x1 - w) / 2), y: r((y0 + y1 - h) / 2), w: r(w), h: r(h) }
}

// switches shape around the centre; a round grows to keep what the rectangle held, a rectangle shrinks to the round
export function reshaped<F extends Shaped>(f: F, shape: FrameShape): F {
  if (f.shape === shape) return f
  const k = shape === 'round' ? Math.SQRT2 : Math.SQRT1_2
  const r = (v: number) => Math.round(v * 10) / 10
  const w = r(f.w * k)
  const h = r(f.h * k)
  return { ...f, shape, x: r(f.x + (f.w - w) / 2), y: r(f.y + (f.h - h) / 2), w, h }
}

// 0 top left, 1 top right, 2 bottom right, 3 bottom left
export function cornerAt(b: Box, x: number, y: number, tol: number): number | null {
  const corners = [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x + b.w, b.y + b.h],
    [b.x, b.y + b.h],
  ]
  const i = corners.findIndex(([cx, cy]) => Math.abs(x - cx) <= tol && Math.abs(y - cy) <= tol)
  return i < 0 ? null : i
}

// drags one corner, the opposite stays put; `square` keeps it as wide as high
export function resized(b: Box, corner: number, x: number, y: number, square: boolean, min: number): Box {
  const ax = corner === 1 || corner === 2 ? b.x : b.x + b.w
  const ay = corner === 2 || corner === 3 ? b.y : b.y + b.h
  const sx = corner === 1 || corner === 2 ? 1 : -1
  const sy = corner === 2 || corner === 3 ? 1 : -1
  let w = Math.max(min, (x - ax) * sx)
  let h = Math.max(min, (y - ay) * sy)
  if (square) w = h = Math.max(w, h)
  const r = (v: number) => Math.round(v * 10) / 10
  return { x: r(sx > 0 ? ax : ax - w), y: r(sy > 0 ? ay : ay - h), w: r(w), h: r(h) }
}
