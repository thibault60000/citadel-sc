// geometry shared by a ship's 3D view and plan. three.js is passed in so this module stays out of the first load
type Three = typeof import('three')
type Object3D = import('three').Object3D
type Mesh = import('three').Mesh
type BufferGeometry = import('three').BufferGeometry

// three's EdgesGeometry keyed in a Map, since a plain object overflows the engine's key limit on the biggest models
// ("Too many properties to enumerate")
function creases(THREE: Three, geo: BufferGeometry, angle: number) {
  const pos = geo.attributes.position
  const index = geo.index
  const count = index ? index.count : pos.count
  const at = (i: number) => (index ? index.getX(i) : i)
  const key = (v: number) => `${Math.round(pos.getX(v) * 1e4)},${Math.round(pos.getY(v) * 1e4)},${Math.round(pos.getZ(v) * 1e4)}`
  const cos = Math.cos(THREE.MathUtils.degToRad(angle))
  const tri = new THREE.Triangle()
  const normal = new THREE.Vector3()
  const open = new Map<string, { a: number; b: number; x: number; y: number; z: number }>()
  const out: number[] = []
  const push = (a: number, b: number) => out.push(pos.getX(a), pos.getY(a), pos.getZ(a), pos.getX(b), pos.getY(b), pos.getZ(b))
  for (let i = 0; i + 2 < count; i += 3) {
    const v = [at(i), at(i + 1), at(i + 2)]
    const k = v.map(key)
    // a triangle folded on itself has no direction
    if (k[0] === k[1] || k[1] === k[2] || k[2] === k[0]) continue
    tri.setFromAttributeAndIndices(pos, v[0], v[1], v[2]).getNormal(normal)
    for (let e = 0; e < 3; e += 1) {
      const n = (e + 1) % 3
      // the same edge met from the neighbouring triangle runs the other way
      const back = `${k[n]}_${k[e]}`
      const other = open.get(back)
      if (other) {
        if (normal.x * other.x + normal.y * other.y + normal.z * other.z <= cos) push(other.a, other.b)
        open.delete(back)
      } else open.set(`${k[e]}_${k[n]}`, { a: v[e], b: v[n], x: normal.x, y: normal.y, z: normal.z })
    }
  }
  // edges no other triangle shares outline an open part
  for (const o of open.values()) push(o.a, o.b)
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(out, 3))
}

// cached per geometry, so a ship's view and plan share them
const creased = new WeakMap<object, BufferGeometry>()
export function creasesOf(THREE: Three, geo: BufferGeometry) {
  const found = creased.get(geo) ?? creases(THREE, geo, 30)
  creased.set(geo, found)
  return found
}

export const triangles = (geo: BufferGeometry) => (geo.index ? geo.index.count : geo.attributes.position.count) / 3

const materialName = (o: Mesh) => {
  const m = Array.isArray(o.material) ? o.material[0] : o.material
  return m?.name ?? ''
}

// glass by material name when the model names them (the game's "cockpit_glass"), else by a see-through or black colour
// (the holoviewer's plain models, "Glass.001" black at 80 % opacity); decals are see-through too
export function glassTest(meshes: Mesh[]) {
  const named = meshes.some((o) => /glass|canopy|window/i.test(materialName(o)))
  return (o: Mesh) => {
    if (named) return /glass|canopy|window|vitre/i.test(materialName(o))
    const m = (Array.isArray(o.material) ? o.material[0] : o.material) as import('three').MeshStandardMaterial
    return (m?.opacity ?? 1) < 0.95 || m?.color?.getHex() === 0
  }
}

export function centre(THREE: Three, model: Object3D) {
  model.updateMatrixWorld(true)
  model.position.sub(new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3()))
  model.updateMatrixWorld(true)
}

// world-space vertices, sampled to about 20 000 per mesh at most
function sampleOf(model: Object3D, cb: (p: import('three').Vector3, o: Mesh) => void, v: import('three').Vector3) {
  const meshes: Mesh[] = []
  model.traverse((o) => void ((o as Mesh).isMesh && meshes.push(o as Mesh)))
  for (const o of meshes) {
    const p = o.geometry.attributes.position
    const stride = Math.max(1, Math.floor(p.count / 20_000))
    for (let i = 0; i < p.count; i += stride) cb(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), o)
  }
}

// hull width and height slice by slice along X, as shares of its length. Tells two models of one ship apart when
// one faces the other way
export function lengthProfile(THREE: Three, model: Object3D, bins = 24): number[] {
  model.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(model)
  const length = box.max.x - box.min.x || 1
  const wide = new Array<number>(bins).fill(0)
  const top = new Array<number>(bins).fill(-Infinity)
  const bottom = new Array<number>(bins).fill(Infinity)
  sampleOf(
    model,
    (p) => {
      const i = Math.min(bins - 1, Math.max(0, Math.floor(((p.x - box.min.x) / length) * bins)))
      wide[i] = Math.max(wide[i], Math.abs(p.z))
      top[i] = Math.max(top[i], p.y)
      bottom[i] = Math.min(bottom[i], p.y)
    },
    new THREE.Vector3(),
  )
  return [...wide.map((w) => w / length), ...top.map((t, i) => (Number.isFinite(t) ? (t - bottom[i]) / length : 0))]
}

// which cells of a coarse grid of the box hold any vertex. Two models of a ship mesh it differently, so only whether
// a cell is filled compares, not how densely
export function shapeGrid(THREE: Three, model: Object3D, nx = 16, ny = 8, nz = 8): Uint8Array {
  model.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(model)
  const size = box.getSize(new THREE.Vector3())
  const grid = new Uint8Array(nx * ny * nz)
  const cell = (v: number, min: number, span: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(((v - min) / (span || 1)) * n)))
  sampleOf(
    model,
    (p) => {
      grid[(cell(p.x, box.min.x, size.x, nx) * ny + cell(p.y, box.min.y, size.y, ny)) * nz + cell(p.z, box.min.z, size.z, nz)] = 1
    },
    new THREE.Vector3(),
  )
  return grid
}

// how much more alike two grids are as they stand than with the second turned half a turn about the vertical, in
// shares of the filled cells. Clearly below zero, the second faces the other way
export function gridFacing(a: Uint8Array, b: Uint8Array, nx = 16, ny = 8, nz = 8): number {
  let same = 0
  let turned = 0
  let filled = 0
  for (let x = 0; x < nx; x += 1)
    for (let y = 0; y < ny; y += 1)
      for (let z = 0; z < nz; z += 1) {
        const i = (x * ny + y) * nz + z
        const j = ((nx - 1 - x) * ny + y) * nz + (nz - 1 - z)
        if (a[i] !== b[i]) same += 1
        if (a[i] !== b[j]) turned += 1
        filled += a[i]
      }
  return (turned - same) / (filled || 1)
}

// how much more alike two profiles are as they run than with the second reversed. Clearly below zero, the second
// faces the other way; near zero, the silhouette reads the same both ways (the Hornet Mk II)
export function facing(a: number[], b: number[]): number {
  const n = a.length / 2
  const back = [...b.slice(0, n).reverse(), ...b.slice(n).reverse()]
  const gap = (x: number[]) => x.reduce((s, v, i) => s + Math.abs(v - a[i]), 0)
  return gap(back) - gap(b)
}

// turns the model so its length runs along X with the nose to -X, centred; returns its size.
// the length is the horizontal axis where vertices spread most, snapped to the model's axes (a bounding box would
// take deployed wings for it). The nose is the cockpit's side, else away from the thrusters, else the glass's side
export function orient(THREE: Three, model: Object3D) {
  const recentre = () => {
    model.updateMatrixWorld(true)
    model.position.sub(new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3()))
    model.updateMatrixWorld(true)
  }
  const meshes: Mesh[] = []
  model.traverse((o) => void ((o as Mesh).isMesh && meshes.push(o as Mesh)))
  const v = new THREE.Vector3()
  const sample = (cb: (p: import('three').Vector3, o: Mesh) => void) => {
    for (const o of meshes) {
      const p = o.geometry.attributes.position
      const stride = Math.max(1, Math.floor(p.count / 20_000))
      for (let i = 0; i < p.count; i += stride) cb(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), o)
    }
  }
  recentre()
  let n = 0
  let mx = 0
  let mz = 0
  let xx = 0
  let zz = 0
  sample((p) => {
    n += 1
    mx += p.x
    mz += p.z
    xx += p.x * p.x
    zz += p.z * p.z
  })
  if (n && zz / n - (mz / n) ** 2 > xx / n - (mx / n) ** 2) {
    model.rotation.y += Math.PI / 2
    recentre()
  }
  const sideOf = (re: RegExp) => {
    let k = 0
    let sx = 0
    sample((p, o) => {
      if (!re.test(materialName(o))) return
      k += 1
      sx += p.x
    })
    return k ? sx / k : null
  }
  const cockpit = sideOf(/cockpit|canopy/i)
  const thrust = cockpit == null ? sideOf(/thruster|engine|nozzle/i) : null
  const noseX = cockpit ?? (thrust != null ? -thrust : sideOf(/glass|window/i))
  if (noseX != null && noseX > 0) {
    model.rotation.y += Math.PI
    recentre()
  }
  return new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
}
