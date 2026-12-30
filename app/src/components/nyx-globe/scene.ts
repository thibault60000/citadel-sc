import { H, W } from './raster'

export interface LatLon {
  lat: number
  lon: number
}
export interface GlobeScene {
  backend: string
  setBiomes: (north: Uint8Array) => void
  /** outlines a biome under the pointer, -1 for none */
  setHover: (biome: number) => void
  setMask: (north: Uint8Array | null, color: string) => void
  /** where a point of the ground falls on the stage, null behind the planet */
  project: (p: LatLon) => { x: number; y: number } | null
  pick: (x: number, y: number) => LatLon | null
  flyTo: (p: LatLon, near?: boolean) => void
  zoom: (k: number) => void
  dispose: () => void
}

const RAD = Math.PI / 180
const RELIEF = 0.045

// three's WebGPU renderer, which falls back to WebGL 2 on its own where the browser has no WebGPU
export async function buildGlobe(host: HTMLElement, onFrame: () => void, still: boolean): Promise<GlobeScene> {
  const [THREE, tsl, { OrbitControls }] = await Promise.all([import('three/webgpu'), import('three/tsl'), import('three/addons/controls/OrbitControls.js')])
  const renderer = new THREE.WebGPURenderer({ antialias: true, alpha: true })
  await renderer.init()
  const canvas = renderer.domElement
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const owned: { dispose: () => void }[] = []

  const loader = new THREE.TextureLoader()
  const small = Math.min(window.innerWidth, window.innerHeight) < 700
  const [surface, climate] = await Promise.all([
    loader.loadAsync(small ? '/nyx-i/surface-m.webp' : '/nyx-i/surface.webp'),
    loader.loadAsync('/nyx-i/climate.webp'),
  ]).catch((e) => {
    renderer.dispose()
    throw e
  })
  surface.colorSpace = THREE.SRGBColorSpace
  surface.anisotropy = 8
  for (const x of [surface, climate]) x.wrapS = THREE.RepeatWrapping
  const maskData = new Uint8Array(W * H)
  const mask = new THREE.DataTexture(maskData, W, H, THREE.RedFormat)
  mask.wrapS = THREE.RepeatWrapping
  mask.magFilter = THREE.LinearFilter
  mask.minFilter = THREE.LinearFilter
  mask.needsUpdate = true
  const biomeData = new Uint8Array(W * H)
  const biomes = new THREE.DataTexture(biomeData, W, H, THREE.RedFormat)
  biomes.wrapS = THREE.RepeatWrapping
  owned.push(surface, climate, mask, biomes)

  const on = tsl.uniform(0)
  const tint = tsl.uniform(new THREE.Color('#f2c230'))
  const uv = tsl.uv()
  const painted = tsl.texture(surface, uv)
  // up close, roughness smaller than the painting fades in, lit from the same side; 0 once a texel is under a pixel
  const spotAt = tsl.positionGeometry
  const near = tsl.float(1).sub(tsl.smoothstep(0.35, 1.6, tsl.fwidth(uv.y).mul(4096)))
  const rough = (d: number) => tsl.mx_fractal_noise_float(spotAt.add(tsl.vec3(d, -d, d * 0.7)).mul(420), 5, 2.1, 0.55)
  const bump = tsl.clamp(rough(0).sub(rough(0.0006)), -0.6, 0.6)
  const isLand = tsl.smoothstep(0.497, 0.503, tsl.texture(climate, uv).r)
  const ground = painted.rgb.mul(bump.mul(near).mul(isLand.mul(0.8).add(0.2)).mul(0.42).add(1))
  // the zones are stored 3 km wide: a wavy border hides their steps
  const wave = tsl.vec2(tsl.mx_noise_float(spotAt.mul(300)), tsl.mx_noise_float(spotAt.mul(300).add(31))).mul(tsl.vec2(0.9 / W, 0.9 / H))
  const zoneUv = uv.add(wave)
  const lit = tsl.texture(mask, zoneUv).r.mul(on)
  const grey = tsl.dot(ground, tsl.vec3(0.3, 0.59, 0.11))
  const dimmed = tsl.mix(ground, tsl.vec3(grey).mul(0.62), on.mul(0.6))
  const shown = tsl.mix(dimmed, tint.mul(grey.mul(1.5).add(0.45)), lit.mul(0.88))
  // the biome under the pointer keeps its real colours, edged in light where a neighbour is another biome
  const hovered = tsl.uniform(-1)
  const hoverIn = tsl.uniform(0)
  let pointed = -1
  const inside = (du: number, dv: number) => {
    const step = tsl.fwidth(uv).mul(1.25).mul(tsl.vec2(du, dv))
    return tsl.float(1).sub(tsl.step(0.5, tsl.abs(tsl.texture(biomes, zoneUv.add(step)).r.mul(255).sub(hovered))))
  }
  const own = inside(0, 0)
  const inner = inside(1, 0).mul(inside(-1, 0)).mul(inside(0, 1)).mul(inside(0, -1))
  const lifted = tsl.mix(shown, ground.mul(1.05), own.mul(tsl.float(1).sub(lit)).mul(0.4).mul(hoverIn))
  const edged = tsl.mix(lifted, tsl.vec3(1, 0.98, 0.92), own.mul(tsl.float(1).sub(inner)).mul(0.62).mul(hoverIn))
  const facing = tsl.clamp(tsl.dot(tsl.normalView, tsl.positionViewDirection), 0, 1)
  const material = new THREE.MeshBasicNodeMaterial()
  // the sun stays over the viewer's left shoulder, so the side being read is never in the dark
  const sun = tsl.normalize(tsl.vec3(-0.55, 0.5, 0.75))
  const day = tsl.smoothstep(-0.35, 0.75, tsl.dot(tsl.normalView, sun))
  const water = tsl.float(1).sub(isLand)
  const glint = tsl.pow(tsl.clamp(tsl.dot(tsl.normalView, tsl.normalize(sun.add(tsl.positionViewDirection))), 0, 1), 28).mul(water)
  const air = tsl.pow(tsl.float(1).sub(facing), 3).mul(day).mul(0.2)
  const shaded = edged.mul(tsl.mix(tsl.float(0.42), tsl.float(1.15), day)).add(tsl.vec3(0.75, 0.88, 1).mul(glint).mul(0.07))
  material.colorNode = tsl.mix(shaded, tsl.vec3(0.4, 0.6, 0.75), air)
  // only the land rises: the sea level sits at half the range
  const height = tsl.max(tsl.texture(climate, uv).r.sub(0.5), 0).mul(2 * RELIEF)
  material.positionNode = tsl.positionLocal.add(tsl.normalLocal.mul(height))
  const sphere = new THREE.SphereGeometry(1, small ? 256 : 512, small ? 128 : 256)
  owned.push(material, sphere)
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(sphere, material))

  const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 20)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.minDistance = 1.28
  controls.autoRotate = !still
  controls.autoRotateSpeed = 0.35
  const at = (p: LatLon, r = 1) => {
    const c = Math.cos(p.lat * RAD)
    return new THREE.Vector3(-c * Math.cos(p.lon * RAD), Math.sin(p.lat * RAD), c * Math.sin(p.lon * RAD)).multiplyScalar(r)
  }
  camera.position.copy(at({ lat: 12, lon: -130 }, 4))

  let dirty = true
  let gone = false
  let last = 0
  let visible = true
  let flight: { from: InstanceType<typeof THREE.Vector3>; to: InstanceType<typeof THREE.Vector3>; t0: number } | null = null
  let far = 4
  const fit = () => {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // the whole planet fits the narrow side
    const was = far
    far = 1.13 / Math.sin(Math.atan(Math.tan((camera.fov / 2) * RAD) * Math.min(1, camera.aspect)))
    controls.maxDistance = far * 1.15
    camera.position.multiplyScalar(far / was)
    // rotating close to the ground must not race past it
    dirty = true
  }
  fit()
  const ro = new ResizeObserver(fit)
  ro.observe(host)
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
  io.observe(host)
  const stopSpin = () => {
    controls.autoRotate = false
    flight = null
  }
  controls.addEventListener('start', stopSpin)
  controls.addEventListener('change', () => (dirty = true))

  // the fine painting (3 MB) is fetched the first time someone comes close, never on a phone
  let fine = small
  const refine = async () => {
    fine = true
    const t = await loader.loadAsync('/nyx-i/surface-l.webp').catch(() => null)
    if (!t) return
    await (t.image as HTMLImageElement).decode().catch(() => undefined)
    if (gone) return t.dispose()
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    t.wrapS = THREE.RepeatWrapping
    owned.push(t)
    painted.value = t
    dirty = true
  }

  const frame = () => {
    if (!visible) return
    if (!fine && camera.position.length() < Math.max(2.3, far * 0.72)) void refine()
    if (flight) {
      const k = Math.min(1, (performance.now() - flight.t0) / 900)
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
      const a = flight.from.clone().normalize()
      const b = flight.to.clone().normalize()
      const turn = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(a, b), e)
      const r = THREE.MathUtils.lerp(flight.from.length(), flight.to.length(), e)
      camera.position.copy(a.applyQuaternion(turn).multiplyScalar(r))
      dirty = true
      if (k === 1) flight = null
    }
    // the outline fades out, then in on the next biome
    const goal = pointed >= 0 && hovered.value === pointed ? 1 : 0
    if (hoverIn.value !== goal) {
      const step = still ? 1 : Math.min(0.05, (performance.now() - last) / 1000) / 0.16
      hoverIn.value = goal ? Math.min(1, hoverIn.value + step) : Math.max(0, hoverIn.value - step)
      dirty = true
    }
    if (hoverIn.value === 0) hovered.value = pointed
    last = performance.now()
    controls.rotateSpeed = Math.min(1, (camera.position.length() - 1) / 2.2)
    controls.update()
    if (!dirty) return
    dirty = false
    renderer.render(scene, camera)
    onFrame()
  }
  await renderer.setAnimationLoop(frame)
  canvas.setAttribute('aria-hidden', 'true')
  host.prepend(canvas)

  const v = new THREE.Vector3()
  return {
    backend: (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL 2',
    setBiomes(north) {
      for (let y = 0; y < H; y += 1) biomeData.set(north.subarray(y * W, (y + 1) * W), (H - 1 - y) * W)
      biomes.needsUpdate = true
      dirty = true
    },
    setHover(biome) {
      // the ground must not slide away under the pointer
      if (biome >= 0) controls.autoRotate = false
      pointed = biome
    },
    setMask(north, color) {
      on.value = north ? 1 : 0
      if (north) {
        tint.value.set(color)
        // textures start from the south
        for (let y = 0; y < H; y += 1) maskData.set(north.subarray(y * W, (y + 1) * W), (H - 1 - y) * W)
        mask.needsUpdate = true
      }
      dirty = true
    },
    project(p) {
      v.copy(at(p, 1.004))
      if (v.dot(camera.position) < 1.02) return null
      v.project(camera)
      return { x: ((v.x + 1) / 2) * host.clientWidth, y: ((1 - v.y) / 2) * host.clientHeight }
    },
    pick(x, y) {
      const dir = v
        .set((x / host.clientWidth) * 2 - 1, 1 - (y / host.clientHeight) * 2, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize()
      const b = camera.position.dot(dir)
      const d = b * b - camera.position.lengthSq() + 1
      if (d < 0) return null
      const q = dir.multiplyScalar(-b - Math.sqrt(d)).add(camera.position)
      return { lat: Math.asin(Math.max(-1, Math.min(1, q.y))) / RAD, lon: Math.atan2(q.z, -q.x) / RAD }
    },
    flyTo(p, near) {
      controls.autoRotate = false
      const r = near ? Math.min(camera.position.length(), 2.1) : camera.position.length()
      const to = at(p, r)
      if (still) {
        camera.position.copy(to)
        dirty = true
      } else flight = { from: camera.position.clone(), to, t0: performance.now() }
    },
    zoom(k) {
      controls.autoRotate = false
      const r = Math.max(controls.minDistance, Math.min(controls.maxDistance, 1 + (camera.position.length() - 1) * k))
      camera.position.setLength(r)
      dirty = true
    },
    dispose() {
      gone = true
      void renderer.setAnimationLoop(null)
      ro.disconnect()
      io.disconnect()
      controls.dispose()
      for (const o of owned) o.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
