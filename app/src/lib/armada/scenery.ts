// procedural Armada backdrop, a jump point tinted by the scene colour, in stage units
// painted once per size and colour (draw.ts caches it); planet backdrops are game images (BG_IMAGE, model.ts)
const jumpPoint = (W: number, H: number) => ({ x: W * 0.74, y: H * 0.27 })

type G = CanvasRenderingContext2D

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
function mix(a: string, b: string, t: number, alpha = 1): string {
  const x = rgb(a)
  const y = rgb(b)
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t))
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`
}

function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function vignette(g: G, W: number, H: number, strength: number) {
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.6)
  v.addColorStop(0, 'rgba(0,0,0,0)')
  v.addColorStop(1, `rgba(0,0,0,${strength})`)
  g.fillStyle = v
  g.fillRect(0, 0, W, H)
}

// ------------------------------------------------------------------ jump point --
export function paintJump(g: G, W: number, H: number, accent: string) {
  const v = jumpPoint(W, H)
  const R = Math.min(W, H) * 0.36
  const r = seeded(77_31)
  const space = g.createRadialGradient(v.x, v.y, 0, v.x, v.y, Math.hypot(W, H))
  space.addColorStop(0, mix('#0e1c33', accent, 0.25))
  space.addColorStop(0.35, '#081120')
  space.addColorStop(1, '#03050b')
  g.fillStyle = space
  g.fillRect(0, 0, W, H)

  // stars stretch more the nearer they are to the vortex
  for (let i = 0; i < Math.round((W * H) / 6500); i += 1) {
    const x = r() * W
    const y = r() * H
    const d = Math.hypot(x - v.x, y - v.y)
    const pull = Math.max(0, 1 - d / (R * 3.2))
    const len = 1 + pull * pull * 90 * r()
    const a = (0.25 + r() * 0.7) * (1 - pull * 0.3)
    g.strokeStyle = `rgba(${205 + Math.round(r() * 50)},${225 + Math.round(r() * 30)},255,${a})`
    g.lineWidth = 0.8 + r() * 1.6
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + ((x - v.x) / (d || 1)) * len, y + ((y - v.y) / (d || 1)) * len)
    g.stroke()
  }

  // the tunnel mouth faces where the fleet goes, down to the left
  const facing = Math.atan2(H * 0.47, -W * 0.5)
  g.save()
  g.translate(v.x, v.y)
  g.rotate(facing + Math.PI / 2)
  g.scale(1, 0.6)
  g.globalCompositeOperation = 'lighter'
  const halo = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.9)
  halo.addColorStop(0, mix(accent, '#ffffff', 0.2, 0.55))
  halo.addColorStop(0.4, mix(accent, '#000000', 0.1, 0.22))
  halo.addColorStop(1, mix(accent, '#000000', 0.2, 0))
  g.fillStyle = halo
  g.beginPath()
  g.arc(0, 0, R * 1.9, 0, Math.PI * 2)
  g.fill()
  // swirl arms
  for (let arm = 0; arm < 7; arm += 1) {
    const start = (arm / 7) * Math.PI * 2 + r() * 0.5
    g.beginPath()
    for (let s = 0; s <= 60; s += 1) {
      const t = s / 60
      const rad = R * (0.1 + 1.05 * t)
      const a = start + 3.4 * Math.log(1 + t * 3.2)
      const x = Math.cos(a) * rad
      const y = Math.sin(a) * rad
      if (s) g.lineTo(x, y)
      else g.moveTo(x, y)
    }
    g.strokeStyle = mix(accent, '#ffffff', 0.35, 0.1 + r() * 0.12)
    g.lineWidth = R * (0.02 + r() * 0.05)
    g.stroke()
  }
  // broken rings, brighter towards the heart
  for (let i = 0; i < 22; i += 1) {
    const t = i / 22
    const from = r() * Math.PI * 2
    g.beginPath()
    g.arc(0, 0, R * (0.16 + 0.95 * t ** 1.25), from, from + Math.PI * (0.5 + r() * 1.3))
    g.strokeStyle = mix(accent, '#ffffff', 0.5 * (1 - t), (1 - t) * 0.42 + 0.05)
    g.lineWidth = R * (0.006 + r() * 0.02)
    g.stroke()
  }
  const core = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.62)
  core.addColorStop(0, 'rgba(255,255,255,1)')
  core.addColorStop(0.2, mix(accent, '#ffffff', 0.75, 0.95))
  core.addColorStop(0.55, mix(accent, '#ffffff', 0.15, 0.4))
  core.addColorStop(1, mix(accent, '#000000', 0, 0))
  g.fillStyle = core
  g.beginPath()
  g.arc(0, 0, R * 0.62, 0, Math.PI * 2)
  g.fill()
  g.restore()

  // light rays, mostly thrown the way the fleet goes
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.lineCap = 'round'
  for (let i = 0; i < 90; i += 1) {
    const a = i < 60 ? facing + (r() - 0.5) * 1.5 : r() * Math.PI * 2
    const len = R * (0.8 + r() * 2.6)
    const ray = g.createLinearGradient(v.x, v.y, v.x + Math.cos(a) * len, v.y + Math.sin(a) * len)
    ray.addColorStop(0, mix(accent, '#ffffff', 0.6, 0.05 + r() * 0.16))
    ray.addColorStop(1, mix(accent, '#ffffff', 0.2, 0))
    g.strokeStyle = ray
    g.lineWidth = 1 + r() * 4
    g.beginPath()
    g.moveTo(v.x, v.y)
    g.lineTo(v.x + Math.cos(a) * len, v.y + Math.sin(a) * len)
    g.stroke()
  }
  // lens flare across the heart
  const flare = g.createLinearGradient(v.x - R * 2.2, 0, v.x + R * 2.2, 0)
  flare.addColorStop(0, 'rgba(255,255,255,0)')
  flare.addColorStop(0.5, mix(accent, '#ffffff', 0.7, 0.5))
  flare.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = flare
  g.fillRect(v.x - R * 2.2, v.y - R * 0.012, R * 4.4, R * 0.024)
  g.restore()
  vignette(g, W, H, 0.55)
}
