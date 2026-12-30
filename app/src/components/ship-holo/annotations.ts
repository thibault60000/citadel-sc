import { intlLocale, t as translate } from '@/i18n/runtime'
import type { HoloDims, HoloFact } from './types'

type Three = typeof import('three')
type V3 = import('three').Vector3
type Mesh = import('three').Mesh

const metres = (n: number) => `${new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 1 }).format(n)} m`
const dimTexts = (length: number, beam: number, height: number) => [
  translate('Longueur {m}', { m: metres(length) }),
  translate('Largeur {m}', { m: metres(beam) }),
  translate('Hauteur {m}', { m: metres(height) }),
]

// dimension lines as on a plan (length and beam on the floor beside the hull, height at a corner, ticks at the ends),
// labelled with the game's figures, the model scaled on the game's length (in flight, wings out, it can be wider);
// `mids` are where their labels go
export function dimensionLines(THREE: Three, size: V3, radius: number, floor: number, dims: HoloDims) {
  const along = new THREE.Vector3(1, 0, 0)
  const across = new THREE.Vector3(0, 0, 1)
  const hl = size.x / 2
  const hb = size.z / 2
  const k = dims.length / size.x
  const half = (n: number) => Math.round(n * k * 2) / 2
  const texts = dimTexts(dims.length, half(size.z), half(size.y))
  const gap = radius * 0.14
  const tick = gap * 0.35
  const y = floor + radius * 0.004
  const at = (l: number, b: number, h = y) => along.clone().multiplyScalar(l).add(across.clone().multiplyScalar(b)).setY(h)
  const pts: V3[] = []
  const mids: V3[] = []
  const seg = (a: V3, b: V3) => pts.push(a, b)
  const dimLine = (a: V3, b: V3, tickDir: V3) => {
    seg(a, b)
    seg(a.clone().addScaledVector(tickDir, -tick), a.clone().addScaledVector(tickDir, tick))
    seg(b.clone().addScaledVector(tickDir, -tick), b.clone().addScaledVector(tickDir, tick))
    mids.push(a.clone().add(b).multiplyScalar(0.5))
  }
  dimLine(at(-hl, -(hb + gap)), at(hl, -(hb + gap)), across)
  dimLine(at(hl + gap, -hb), at(hl + gap, hb), along)
  dimLine(at(hl + gap, -(hb + gap)), at(hl + gap, -(hb + gap), y + size.y), along)
  // thin extension lines from the hull's box to the dimension lines
  seg(at(-hl, -hb), at(-hl, -(hb + gap + tick)))
  seg(at(hl, -hb), at(hl + gap + tick, -hb))
  seg(at(hl, hb), at(hl + gap + tick, hb))
  const geo = new THREE.BufferGeometry().setFromPoints(pts)
  const mat = new THREE.LineBasicMaterial({ color: 0x46d3ea, transparent: true, opacity: 0.75 })
  return { lines: new THREE.LineSegments(geo, mat), geo, mat, mids, texts }
}

// the notes' points: for each direction around the hull (every other one higher), the hull's outermost point
// that way, among a sample of its vertices (a ray cast through millions of triangles would hold the page)
export function noteAnchors(THREE: Three, meshes: { mesh: Mesh }[], facts: HoloFact[]): V3[] {
  const dirs = facts.map((_, i) => {
    const a = Math.PI / 4 + (i * 2 * Math.PI) / facts.length
    return new THREE.Vector3(Math.cos(a), i % 2 ? 0.15 : 0.6, Math.sin(a)).normalize()
  })
  const best = dirs.map(() => ({ d: -Infinity, p: new THREE.Vector3() }))
  const p = new THREE.Vector3()
  for (const { mesh } of meshes) {
    const pos = mesh.geometry.attributes.position
    const stride = Math.max(1, Math.floor(pos.count / 20_000))
    for (let i = 0; i < pos.count; i += stride) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      dirs.forEach((d, k) => {
        const dot = p.dot(d)
        if (dot > best[k].d) best[k] = { d: dot, p: p.clone() }
      })
    }
  }
  return best.map((b) => b.p)
}
