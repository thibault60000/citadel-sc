import type { Dispatch, RefObject, SetStateAction } from 'react'
import { creasesOf, glassTest, orient, triangles } from '@/lib/ships/hull'
import { paintable } from '@/lib/ships/paint-textures'
import { dimensionLines, noteAnchors } from './annotations'
import { decoded, dropEngine, loadEngine } from './engine'
import { holoMaterials } from './materials'
import { addPaints } from './paints'
import type { HoloDims, HoloFact, HoloSkinPaint, HoloSkins, Load, Look, Mode, SkinLoad, State } from './types'

// what the scene reads from the view and the hooks it sets once built
interface SceneView {
  host: HTMLDivElement
  src: string
  skins: HoloSkins | null
  dims?: HoloDims | null
  facts: HoloFact[]
  liteRef: RefObject<boolean>
  modeRef: RefObject<Mode>
  lookRef: RefObject<Look>
  showDimsRef: RefObject<boolean>
  apply: RefObject<((l: Look) => void) | null>
  skin: RefObject<((want: { paint: HoloSkinPaint | null } | null) => void) | null>
  prepareSkin: RefObject<(() => void) | null>
  dimsGroup: RefObject<{ visible: boolean } | null>
  notes: RefObject<(HTMLDivElement | null)[]>
  leads: RefObject<(SVGLineElement | null)[]>
  dots: RefObject<(SVGCircleElement | null)[]>
  dimLabels: RefObject<(HTMLSpanElement | null)[]>
  setState: Dispatch<SetStateAction<State>>
  setLoad: Dispatch<SetStateAction<Load>>
  setDimText: Dispatch<SetStateAction<string[]>>
  setSkinLoad: Dispatch<SetStateAction<SkinLoad>>
}

// builds the 3D scene in `host`; returns what tears it down
export function openScene(view: SceneView): () => void {
  const { host, src, skins, dims, facts, liteRef, modeRef, lookRef, showDimsRef, apply, skin, prepareSkin, dimsGroup, notes, leads, dots, dimLabels } = view
  const { setState, setLoad, setDimText, setSkinLoad } = view
  let stop = false
  let cleanup = () => {}
  ;(async () => {
    let mods
    try {
      mods = await loadEngine()
    } catch {
      dropEngine()
      if (!stop) setState('error')
      return
    }
    const [THREE, { GLTFLoader }, { DRACOLoader }, { OrbitControls }, { RoomEnvironment }] = mods
    if (stop) return
    setLoad((l) => ({ ...l, step: 1 }))
    // the model downloads and decodes while the scene is set up (the WebGL context and the lighting take as long)
    const draco = new DRACOLoader().setDecoderPath('/draco/')
    const loader = new GLTFLoader().setDRACOLoader(draco)
    // the light view of a ship with paints opens its textured model straight away (its factory livery): one file only
    const lite = liteRef.current
    const plain = lite && skins ? skins.model : src
    const cached = decoded.get(plain)
    const pending = cached
      ? Promise.resolve(cached)
      : loader.loadAsync(plain, (e) => {
          if (stop) return
          // the Draco decoding starts once every byte is in (the file announces its size)
          const done = e.total > 0 && e.loaded >= e.total
          setLoad({ step: done ? 2 : 1, loaded: e.loaded, total: e.total })
        })
    // a failure is read below, once the scene waits for the model: never an unhandled rejection meanwhile
    pending.catch(() => null)
    type V3 = InstanceType<typeof THREE.Vector3>
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.5 : 1.75))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.9
    host.prepend(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x04070c)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    const key = new THREE.DirectionalLight(0xffffff, 2.2)
    const rim = new THREE.DirectionalLight(0x46d3ea, 3)
    const sky = new THREE.HemisphereLight(0x9fb4cc, 0x05070c, 0.4)
    scene.add(key, rim, sky)

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 1000)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.8
    controls.enablePan = false
    // a touch or drag stops the turntable so the visitor looks where they want
    controls.addEventListener('start', () => (controls.autoRotate = false))

    const fit = () => {
      const w = host.clientWidth
      const h = host.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(host)

    // overlay anchors, set once the model is in: hull points for notes, midpoints of dimension lines
    const anchors: V3[] = []
    const dimMids: V3[] = []
    let radius = 1
    const v = new THREE.Vector3()
    const side = new THREE.Vector3()
    const screen = (p: V3) => {
      v.copy(p).project(camera)
      return { x: ((v.x + 1) / 2) * host.clientWidth, y: ((1 - v.y) / 2) * host.clientHeight }
    }
    const overlay = () => {
      const w = host.clientWidth
      const h = host.clientHeight
      for (let i = 0; i < dimMids.length; i += 1) {
        const el = dimLabels.current[i]
        if (!el) continue
        // kept inside the stage when the line runs out of it (its near end close to the camera)
        const p = screen(dimMids[i])
        const hw = el.offsetWidth / 2 + 6
        const hh = el.offsetHeight / 2 + 6
        const x = Math.min(Math.max(p.x, hw), w - hw)
        const y = Math.min(Math.max(p.y, hh), h - hh)
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
      }
      if (!anchors.length) return
      // the notes float outside the hull, each on the side of its point as seen now, kept inside the stage
      const c = screen(new THREE.Vector3())
      side.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(radius)
      const r = Math.hypot(screen(side).x - c.x, screen(side).y - c.y)
      const centre = camera.position.length()
      const boxes = anchors.map((a, i) => {
        const el = notes.current[i]
        const p = screen(a)
        let dx = p.x - c.x
        let dy = p.y - c.y
        const d = Math.hypot(dx, dy) || 1
        dx /= d
        dy /= d
        const bw = el?.offsetWidth ?? 150
        const bh = el?.offsetHeight ?? 50
        const reach = Math.max(r * 0.85, d) + 28
        return {
          p,
          x: c.x + dx * reach - bw / 2 + (dx * bw) / 2,
          y: c.y + dy * reach - bh / 2 + (dy * bh) / 2,
          bw,
          bh,
          far: a.distanceTo(camera.position) > centre,
        }
      })
      // overlapping notes are pushed apart vertically; a few passes are enough for six notes
      for (let pass = 0; pass < 4; pass += 1) {
        for (let i = 0; i < boxes.length; i += 1) {
          for (let j = i + 1; j < boxes.length; j += 1) {
            const a = boxes[i]
            const b = boxes[j]
            const ox = Math.min(a.x + a.bw, b.x + b.bw) - Math.max(a.x, b.x)
            const oy = Math.min(a.y + a.bh, b.y + b.bh) - Math.max(a.y, b.y)
            if (ox <= 0 || oy <= 0) continue
            const push = (oy + 6) / 2
            if (a.y <= b.y) {
              a.y -= push
              b.y += push
            } else {
              a.y += push
              b.y -= push
            }
          }
        }
      }
      boxes.forEach((b, i) => {
        const x = Math.min(Math.max(b.x, 8), w - b.bw - 8)
        const y = Math.min(Math.max(b.y, 8), h - b.bh - 8)
        const el = notes.current[i]
        if (el) {
          el.style.transform = `translate(${x}px, ${y}px)`
          el.style.opacity = b.far ? '0.55' : '1'
        }
        // the leader runs from the hull point to the nearest edge of its note
        const ex = Math.min(Math.max(b.p.x, x), x + b.bw)
        const ey = Math.min(Math.max(b.p.y, y), y + b.bh)
        const line = leads.current[i]
        line?.setAttribute('x1', String(b.p.x))
        line?.setAttribute('y1', String(b.p.y))
        line?.setAttribute('x2', String(ex))
        line?.setAttribute('y2', String(ey))
        line?.setAttribute('opacity', b.far ? '0.35' : '0.8')
        dots.current[i]?.setAttribute('cx', String(b.p.x))
        dots.current[i]?.setAttribute('cy', String(b.p.y))
        dots.current[i]?.setAttribute('opacity', b.far ? '0.35' : '1')
      })
    }

    let frame = 0
    const loop = () => {
      frame = requestAnimationFrame(loop)
      // the plan covers the scene: nothing to draw under it
      if (modeRef.current === 'plan') return
      controls.update()
      renderer.render(scene, camera)
      overlay()
    }
    loop()

    const owned: { dispose: () => void }[] = [env, pmrem, draco, controls]
    cleanup = () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      for (const o of owned) o.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      apply.current = null
      skin.current = null
      prepareSkin.current = null
      dimsGroup.current = null
    }

    let gltf
    try {
      gltf = await pending
    } catch {
      if (!stop) setState('error')
      return
    }
    if (stop) return
    decoded.delete(plain)
    decoded.set(plain, gltf)
    for (const k of [...decoded.keys()].slice(0, -2)) decoded.delete(k)
    setLoad((l) => ({ ...l, step: 3 }))
    // one frame for the loader to show the step before the work that follows holds the page
    await new Promise((r) => requestAnimationFrame(r))
    if (stop) return
    const model = gltf.scene.clone(true)

    const { paint, glass, glow, gunmetal, tinted, edgeMat } = holoMaterials(THREE)
    owned.push(paint, glass, glow, gunmetal, tinted, edgeMat)
    // the creases, found once the model shows (none past 400 000 triangles, where they take seconds)
    const edges: InstanceType<typeof THREE.LineSegments>[] = []
    const meshes: { mesh: InstanceType<typeof THREE.Mesh>; glass: boolean }[] = []
    const found: InstanceType<typeof THREE.Mesh>[] = []
    model.traverse((o) => void (o instanceof THREE.Mesh && found.push(o)))
    const isGlass = glassTest(found)
    for (const o of found) {
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals()
      meshes.push({ mesh: o, glass: isGlass(o) })
      owned.push(o.geometry)
      for (const m of [o.material].flat()) owned.push(m)
    }
    const livery = lite && skins
    if (livery) {
      // the model's own materials (its factory livery), read as the paints read them
      paintable(model)
      apply.current = () => {}
    } else
      apply.current = (look) => {
        // the paint look shows the textured model; the hidden plain one keeps the site's look
        const l = look === 'paint' ? 'citadelle' : look
        for (const m of meshes) m.mesh.material = l === 'holo' ? glow : l === 'citadelle' ? (m.glass ? tinted : gunmetal) : m.glass ? glass : paint
        for (const e of edges) e.visible = l === 'citadelle'
        lookNow = l
      }
    let lookNow: Look = lookRef.current
    apply.current?.(lookRef.current)

    // length along X, nose to -X, centred on the origin (lib/ships/hull); camera at three quarters front, far enough
    // to see the whole hull (a little closer than the bounding sphere's tangent, which is wider than the ship from any side)
    const size = orient(THREE, model)
    radius = size.length() / 2
    // on a screen taller than wide (a phone held upright) the narrower angle is across: the hull fits that one
    const half = Math.min(THREE.MathUtils.degToRad(camera.fov / 2), Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect))
    const dist = ((dims && !lite ? 0.9 : 0.7) * radius) / Math.sin(half)
    camera.near = radius / 100
    camera.far = radius * 100
    camera.position.set(dist * 0.55, dist * 0.35, dist * 0.75)
    camera.updateProjectionMatrix()
    controls.minDistance = radius * 0.6
    controls.maxDistance = dist * 2.5
    key.position.set(radius * 2, radius * 3, radius * 2)
    rim.position.set(-radius * 2, radius, -radius * 3)
    // the technical grid of the site under the ship
    const floor = -size.y / 2 - radius * 0.05
    const grid = new THREE.GridHelper(radius * 6, 24, 0x1c3a48, 0x0f1c26)
    grid.position.y = floor
    scene.add(grid)
    owned.push(grid.geometry, grid.material as InstanceType<typeof THREE.Material>)

    if (dims && !lite) {
      const d = dimensionLines(THREE, size, radius, floor, dims)
      setDimText(d.texts)
      dimMids.push(...d.mids)
      d.lines.visible = showDimsRef.current
      scene.add(d.lines)
      dimsGroup.current = d.lines
      owned.push(d.geo, d.mat)
    }
    if (facts.length && !lite) anchors.push(...noteAnchors(THREE, meshes, facts))
    // the shaders compiled off the main thread where the browser can, before the model joins the scene
    await renderer.compileAsync(model, camera, scene).catch(() => null)
    if (stop) return
    scene.add(model)

    addPaints({
      THREE,
      loader,
      renderer,
      scene,
      camera,
      key,
      rim,
      sky,
      fit,
      owned,
      model,
      size,
      skins,
      lite,
      livery,
      stopped: () => stop,
      setSkinLoad,
      skin,
      prepareSkin,
    })
    setState('ready')

    // the creases, mesh after mesh between two frames, where the mesh is small enough (never in the light view)
    for (let i = 0; !lite && i < meshes.length; i += 1) {
      const { mesh } = meshes[i]
      if (triangles(mesh.geometry) > 400_000) continue
      await new Promise((r) => setTimeout(r, 0))
      if (stop) return
      const eg = creasesOf(THREE, mesh.geometry)
      owned.push(eg)
      const line = new THREE.LineSegments(eg, edgeMat)
      mesh.add(line)
      edges.push(line)
      line.visible = lookNow === 'citadelle'
    }
  })()
  return () => {
    stop = true
    cleanup()
  }
}
