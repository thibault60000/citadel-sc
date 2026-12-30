// renders official paints in the browser, since FleetYards only renders the factory livery but serves the textured
// model and paint textures. Same cameras as FleetYards, cropped and graded like site images, then cached.
// three.js loads only when a paint is asked. The model is the slow part (5 to 17 MB, then decoding), so all files
// download at once, the model is kept while paints and sides are tried, and only the renders queue
import type { ViewId } from '../fleet/media'
import { gradePixels } from '../images/grade-pixels'
import { HALO } from './draw'
import { paintTexture as texture, paintedMaterial, prefetchTexture } from '../ships/paint-textures'

interface PaintJob {
  // site URLs; without textures, a plain holoviewer model rendered in painted metal (ship not in the game yet)
  model: string
  base: string | null
  orm: string | null
  stencil: string | null
  view: ViewId
  // cache key from ship, paint and side
  key: string
}

// FleetYards' render cameras in its model frame (nose -Z, up +Y, starboard +X)
// angled views are true isometric, matching FleetYards' renders within one percent
const YAW = Math.PI / 4
const PITCH = Math.atan(Math.SQRT1_2)
const CAMERAS: Record<ViewId, { from: [number, number, number]; up: [number, number, number] }> = {
  side: { from: [-1, 0, 0], up: [0, 1, 0] },
  starboard: { from: [1, 0, 0], up: [0, 1, 0] },
  front: { from: [0, 0, -1], up: [0, 1, 0] },
  rear: { from: [0, 0, 1], up: [0, 1, 0] },
  top: { from: [0, 1, 0], up: [1, 0, 0] },
  bottom: { from: [0, -1, 0], up: [-1, 0, 0] },
  angled: { from: [-Math.cos(YAW) * Math.cos(PITCH), Math.sin(PITCH), -Math.sin(YAW) * Math.cos(PITCH)], up: [0, 1, 0] },
  angledRear: { from: [Math.cos(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.sin(YAW) * Math.cos(PITCH)], up: [0, 1, 0] },
}

// px on the longest side, sharper than any ship is drawn in a multi-ship picture
const SIZE = 1280
const CACHE = 'armada-paints-v4'

export type PaintProgress = { step: 'download'; ratio: number } | { step: 'render' }

const importEngine = () =>
  Promise.all([
    import('three'),
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/loaders/DRACOLoader.js'),
    import('three/addons/environments/RoomEnvironment.js'),
  ])
let engine: ReturnType<typeof importEngine> | null = null

type Three = typeof import('three')
type GLTF = import('three/addons/loaders/GLTFLoader.js').GLTF
interface Studio {
  THREE: Three
  renderer: import('three').WebGLRenderer
  scene: import('three').Scene
  parse: (file: ArrayBuffer) => Promise<GLTF>
}
let studio: Promise<Studio> | null = null
let idle: ReturnType<typeof setTimeout> | null = null

// fetched once each; raw bytes keep the last three models, decoded GLTF the last two
const files = new Map<string, { bytes: Promise<ArrayBuffer>; ratio: number; watchers: Set<(ratio: number) => void> }>()
const models = new Map<string, Promise<GLTF>>()

function download(url: string, watch?: (ratio: number) => void): Promise<ArrayBuffer> {
  let f = files.get(url)
  if (!f) {
    const entry = { bytes: Promise.resolve(new ArrayBuffer(0)), ratio: 0, watchers: new Set<(ratio: number) => void>() }
    entry.bytes = (async () => {
      const res = await fetch(url)
      if (!res.ok || !res.body) throw new Error(`model ${res.status}`)
      const total = Number(res.headers.get('content-length')) || 0
      const reader = res.body.getReader()
      const parts: Uint8Array[] = []
      let size = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        parts.push(value)
        size += value.length
        entry.ratio = total ? Math.min(1, size / total) : 0
        for (const w of entry.watchers) w(entry.ratio)
      }
      entry.ratio = 1
      for (const w of entry.watchers) w(1)
      const out = new Uint8Array(size)
      let at = 0
      for (const p of parts) {
        out.set(p, at)
        at += p.length
      }
      return out.buffer
    })()
    entry.bytes.catch(() => files.delete(url))
    files.set(url, entry)
    if (files.size > 3) files.delete(files.keys().next().value!)
    f = entry
  }
  if (watch) {
    f.watchers.add(watch)
    watch(f.ratio)
  }
  return f.bytes
}

function decoded(s: Studio, url: string): Promise<GLTF> {
  let m = models.get(url)
  if (!m) {
    m = download(url).then((bytes) => s.parse(bytes))
    m.catch(() => models.delete(url))
    models.set(url, m)
    if (models.size > 2) models.delete(models.keys().next().value!)
  }
  return m
}

// warms up the engine and model when the player opens a ship's paints
export function warmPaints(model: string) {
  void (studio ??= openStudio()).catch(() => (studio = null))
  void download(model).catch(() => null)
}

async function openStudio(): Promise<Studio> {
  const [THREE, { GLTFLoader }, { DRACOLoader }, { RoomEnvironment }] = await (engine ??= importEngine())
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.25
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 1.5
  pmrem.dispose()
  const draco = new DRACOLoader().setDecoderPath('/draco/')
  const loader = new GLTFLoader().setDRACOLoader(draco)
  return { THREE, renderer, scene, parse: (file) => loader.parseAsync(file, '') }
}

// closes the WebGL context a while after the last render
function rest() {
  if (idle) clearTimeout(idle)
  idle = setTimeout(() => {
    void studio?.then((s) => {
      s.renderer.dispose()
      s.renderer.forceContextLoss()
    })
    studio = null
    models.clear()
    files.clear()
  }, 60_000)
}

// the model is to scale, so the render knows its metres across
interface Painted {
  url: string
  aspect: number
  across: number
}
type Made = { blob: Blob; aspect: number; across: number }

// downloads of several paints run side by side
function fetchAll(job: PaintJob, watch?: (ratio: number) => void) {
  void download(job.model, watch).catch(() => null)
  for (const u of [job.base, job.orm, job.stencil]) if (u) prefetchTexture(u)
}

async function render(job: PaintJob, tell?: (p: PaintProgress) => void): Promise<Made | null> {
  const s = await (studio ??= openStudio())
  const { THREE, renderer, scene } = s
  const [gltf, base, orm, stencil] = await Promise.all([
    decoded(s, job.model),
    job.base ? texture(THREE, job.base, true) : null,
    job.orm ? texture(THREE, job.orm, false).catch(() => null) : null,
    job.stencil ? texture(THREE, job.stencil, true).catch(() => null) : null,
  ])
  tell?.({ step: 'render' })
  // let the page paint the status before the render blocks
  await new Promise((r) => setTimeout(r, 0))
  const model = gltf.scene.clone(true)
  type Std = import('three').MeshStandardMaterial
  const made: Std[] = []
  // untextured models get a gunmetal hull and dark glass, like a ship fresh out of the factory
  const hull = new THREE.MeshStandardMaterial({ color: 0x3e454d, metalness: 0.6, roughness: 0.5, envMapIntensity: 0.55, side: THREE.DoubleSide })
  const glass = new THREE.MeshStandardMaterial({ color: 0x0d1720, metalness: 0.2, roughness: 0.08, side: THREE.DoubleSide })
  made.push(hull, glass)
  model.traverse((o) => {
    const mesh = o as import('three').Mesh
    if (!mesh.isMesh) return
    const swap = (m: Std): Std => {
      const name = m.name ?? ''
      if (!base) return /glass|window/i.test(`${name} ${mesh.name}`) ? glass : hull
      // the hull atlas takes the paint's colours and the stencils the paint's own; decals and glass stay
      const c = paintedMaterial(m, { base, orm, stencil })
      if (!c) return m
      made.push(c)
      return c
    }
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map((m) => swap(m as Std)) : swap(mesh.material as Std)
  })
  scene.add(model)
  try {
    const box = new THREE.Box3().setFromObject(model)
    const centre = box.getCenter(new THREE.Vector3())
    const radius = box.getSize(new THREE.Vector3()).length() / 2
    const cam = CAMERAS[job.view]
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, radius * 4)
    camera.up.set(...cam.up)
    camera.position.copy(centre).add(new THREE.Vector3(...cam.from).normalize().multiplyScalar(radius * 2))
    camera.lookAt(centre)
    camera.updateMatrixWorld(true)
    // the ship's box as the camera sees it
    const inv = camera.matrixWorldInverse
    let x0 = Infinity
    let x1 = -Infinity
    let y0 = Infinity
    let y1 = -Infinity
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) {
          const p = new THREE.Vector3(x, y, z).applyMatrix4(inv)
          x0 = Math.min(x0, p.x)
          x1 = Math.max(x1, p.x)
          y0 = Math.min(y0, p.y)
          y1 = Math.max(y1, p.y)
        }
    const w = x1 - x0
    const h = y1 - y0
    if (!(w > 0) || !(h > 0)) return null
    const k = SIZE / Math.max(w, h)
    const pw = Math.max(2, Math.round(w * k))
    const ph = Math.max(2, Math.round(h * k))
    camera.left = x0
    camera.right = x1
    camera.top = y1
    camera.bottom = y0
    camera.updateProjectionMatrix()
    renderer.setSize(pw, ph, false)
    // key light from the camera's shoulder, so the visible side is lit
    const key = new THREE.DirectionalLight(0xffffff, 1.8)
    key.position.copy(camera.position).add(new THREE.Vector3(...cam.up).multiplyScalar(radius * 1.5))
    const fill = new THREE.HemisphereLight(0xeef4fa, 0x6b7785, 2.2)
    scene.add(key, fill)
    renderer.render(scene, camera)
    scene.remove(key, fill)
    return await finish(renderer.domElement, pw, ph, k)
  } finally {
    scene.remove(model)
    for (const m of made) m.dispose()
    base?.dispose()
    orm?.dispose()
    stencil?.dispose()
    rest()
  }
}

// crops and grades the render, keeping the margin other renders have for their halo (added when drawn, sprites.ts)
async function finish(gl: HTMLCanvasElement, pw: number, ph: number, perMetre: number): Promise<Made | null> {
  const raw = document.createElement('canvas')
  raw.width = pw
  raw.height = ph
  const rg = raw.getContext('2d', { willReadFrequently: true })
  if (!rg) return null
  rg.drawImage(gl, 0, 0)
  const img = rg.getImageData(0, 0, pw, ph)
  const d = img.data
  let x0 = pw
  let x1 = -1
  let y0 = ph
  let y1 = -1
  for (let y = 0; y < ph; y += 1) {
    const row = y * pw * 4 + 3
    for (let x = 0; x < pw; x += 1)
      if (d[row + x * 4] > 8) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  }
  if (x1 < x0 || y1 < y0) return null
  // the canvas returns un-premultiplied colours, so grade them as they are
  gradePixels(d, pw, ph, false)
  const cw = x1 - x0 + 1
  const ch = y1 - y0 + 1
  const pad = Math.max(6, Math.round(Math.max(cw, ch) * HALO))
  const out = document.createElement('canvas')
  out.width = cw + pad * 2
  out.height = ch + pad * 2
  const g = out.getContext('2d')
  if (!g) return null
  g.putImageData(img, pad - x0, pad - y0, x0, y0, cw, ch)
  const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/webp', 0.86))
  return blob ? { blob, aspect: ch / cw, across: cw / perMetre } : null
}

const cacheUrl = (key: string) => `/__armada-paint/${encodeURIComponent(key)}`
async function cached(key: string): Promise<Made | null> {
  try {
    const hit = await (await caches.open(CACHE)).match(cacheUrl(key))
    const aspect = Number(hit?.headers.get('x-aspect'))
    const across = Number(hit?.headers.get('x-across'))
    return hit && aspect > 0 && across > 0 ? { blob: await hit.blob(), aspect, across } : null
  } catch {
    return null
  }
}
async function keep(key: string, m: Made) {
  try {
    const headers = { 'content-type': m.blob.type, 'x-aspect': String(m.aspect), 'x-across': String(m.across) }
    await (await caches.open(CACHE)).put(cacheUrl(key), new Response(m.blob, { headers }))
  } catch {
    // no cache (private mode), so render again next visit
  }
}

// one render at a time, since each fills GPU memory with a model and its textures
let line: Promise<unknown> = Promise.resolve()
const urls = new Map<string, Promise<Painted | null>>()

// blob URL from the cache, else rendered now; null when the browser cannot (no WebGL, model fails to load)
export function paintedSprite(job: PaintJob, tell?: (p: PaintProgress) => void): Promise<Painted | null> {
  let p = urls.get(job.key)
  if (!p) {
    p = (async () => {
      const kept = await cached(job.key)
      if (kept) return { url: URL.createObjectURL(kept.blob), aspect: kept.aspect, across: kept.across }
      tell?.({ step: 'download', ratio: 0 })
      fetchAll(job, (ratio) => ratio < 1 && tell?.({ step: 'download', ratio }))
      const run = (line = line.then(
        () => render(job, tell),
        () => render(job, tell),
      )) as Promise<Made | null>
      const made = await run.catch(() => null)
      if (!made) {
        // retry next time
        urls.delete(job.key)
        return null
      }
      void keep(job.key, made)
      return { url: URL.createObjectURL(made.blob), aspect: made.aspect, across: made.across }
    })()
    urls.set(job.key, p)
  }
  return p
}
