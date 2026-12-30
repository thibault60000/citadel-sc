export interface Box {
  x: number
  y: number
  w: number
  h: number
}

// selectors are tried in order
function findEl(sel: string): HTMLElement | null {
  for (const el of sel.split(',').flatMap((one) => [...document.querySelectorAll<HTMLElement>(one)])) {
    const r = el.getBoundingClientRect()
    if (r.width < 4 || r.height < 4) continue
    if (r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) continue
    if (getComputedStyle(el).visibility === 'hidden') continue
    return el
  }
  return null
}
export function findTarget(sel: string): Box | null {
  const r = findEl(sel)?.getBoundingClientRect()
  return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null
}

export const PAD = 8
// a full-screen veil with a rounded hole; with no hole the same path shrinks to a point, so the change animates
export function veilPath(W: number, H: number, b: Box | null) {
  const x = b ? b.x - PAD : W / 2
  const y = b ? b.y - PAD : H / 2
  const w = b ? b.w + PAD * 2 : 0
  const h = b ? b.h + PAD * 2 : 0
  const r = Math.min(w, h) / 2
  const f = (n: number) => Math.round(n * 10) / 10
  return (
    `path(evenodd, "M0 0H${W}V${H}H0Z` +
    `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}` +
    `A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}` +
    `V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z")`
  )
}
