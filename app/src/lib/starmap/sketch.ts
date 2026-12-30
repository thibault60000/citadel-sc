// flat system sketch shared by the star map and the cart's route map. One ring per world by distance rank, each world
// at its real angle (y grows downward, as on screen); the sketch keeps ranks, not distances

// side of the box, in px, with the star at its centre
export const SKETCH = 600

export const ringCount = (worlds: { ring: number }[]) => Math.max(1, ...worlds.map((w) => w.ring))

// the widest ring sits a little inside the box
export const orbit = (ring: number, rings: number) => 70 + (ring - 0.4) * (210 / rings)

export const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180
  return { x: Math.cos(a) * r, y: -Math.sin(a) * r }
}

// wide enough to clear the world's disc
export const moonOrbit = (ring: number) => 24 + ring * 4.5

// L1 inside the world's ring, L2 outside, L3 opposite, L4 ahead, L5 behind
export function lagrange(angle: number, radius: number, n: number, gap: number) {
  if (n === 1) return polar(angle, radius - gap)
  if (n === 2) return polar(angle, radius + gap)
  if (n === 3) return polar(angle + 180, radius)
  return polar(angle + (n === 4 ? 60 : -60), radius)
}

// a stable angle for what has no position of its own (gateways, lone stations)
export const angleOf = (s: string) => Math.abs([...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 360
