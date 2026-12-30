import type { RefObject } from 'react'
import { centre, facing, gridFacing, lengthProfile, orient, shapeGrid } from '@/lib/ships/hull'
import { paintable, paintTextures, type Paintable, type PaintTextures } from '@/lib/ships/paint-textures'
import { paintSize, texturedModel } from './engine'
import type { HoloSkinPaint, HoloSkins, SkinLoad } from './types'

type Three = typeof import('three')

interface PaintScene {
  THREE: Three
  loader: import('three/addons/loaders/GLTFLoader.js').GLTFLoader
  renderer: import('three').WebGLRenderer
  scene: import('three').Scene
  camera: import('three').PerspectiveCamera
  key: import('three').DirectionalLight
  rim: import('three').DirectionalLight
  sky: import('three').HemisphereLight
  fit: () => void
  owned: { dispose: () => void }[]
  // the plain model, already oriented, and its size
  model: import('three').Object3D
  size: import('three').Vector3
  skins: HoloSkins | null
  lite: boolean
  livery: HoloSkins | false | null
  stopped: () => boolean
  setSkinLoad: (s: SkinLoad) => void
  skin: RefObject<((want: { paint: HoloSkinPaint | null } | null) => void) | null>
  prepareSkin: RefObject<(() => void) | null>
}

// paints: the textured model comes in on the first ask (or ahead, see prepareSkin), turned like the plain one
// (nose guess, shapes compared when they disagree) and scaled like it (both to scale, a few percent apart), so
// camera, dimension lines and notes stay put. Each paint swaps the textures of materials made once
// (lib/ships/paint-textures), no shader recompile
export function addPaints({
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
  stopped,
  setSkinLoad,
  skin,
  prepareSkin,
}: PaintScene) {
  let painted: InstanceType<typeof THREE.Group> | null = null
  let paints: Paintable | null = null
  let worn: (InstanceType<typeof THREE.Texture> | null)[] = []
  let ask = 0
  // hangar lighting for paints, fitted on the official renders (key light, white fill behind, a little room light);
  // plain looks keep the cyan rim. The textured model costs more to draw, so fewer pixels on a sharp screen
  const ratio = renderer.getPixelRatio()
  const lit = (on: boolean) => {
    renderer.toneMappingExposure = on ? 1 : 0.9
    scene.environmentIntensity = on ? 0.35 : 1
    key.intensity = on ? 3 : 2.2
    rim.color.set(on ? 0xffffff : 0x46d3ea)
    rim.intensity = on ? 0.9 : 3
    sky.intensity = on ? 0.45 : 0.4
    renderer.setPixelRatio(on ? Math.min(ratio, 1.25) : ratio)
    fit()
  }
  if (livery) lit(true)
  owned.push({ dispose: () => worn.forEach((x) => x?.dispose()) })
  const build = async () => {
    if (painted) return painted
    const gltf = await texturedModel(loader, skins!.model)
    if (painted || stopped()) return painted
    const m = gltf.scene.clone(true)
    orient(THREE, m)
    // the nose guess of each model can differ (9 ships in 131, by their materials' names): their shapes settle it when
    // they clearly disagree, in volume first (a coarse grid of each), else by their outline along the length
    const grid = gridFacing(shapeGrid(THREE, model), shapeGrid(THREE, m))
    const turned = Math.abs(grid) >= 0.15 ? grid < 0 : facing(lengthProfile(THREE, model), lengthProfile(THREE, m)) < -0.5
    if (turned) {
      m.rotation.y += Math.PI
      centre(THREE, m)
    }
    const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3())
    const k = size.x / s.x
    if (k > 0.5 && k < 2) {
      m.scale.multiplyScalar(k)
      centre(THREE, m)
    }
    m.traverse((o) => void ((o as import('three').Mesh).isMesh && owned.push((o as import('three').Mesh).geometry)))
    paints = paintable(m)
    await renderer.compileAsync(m, camera, scene).catch(() => null)
    if (painted || stopped()) return painted
    const group = new THREE.Group()
    group.add(m)
    group.visible = false
    scene.add(group)
    painted = group
    return group
  }
  prepareSkin.current = () => {
    if (skins && !painted) void build().catch(() => null)
  }
  skin.current = async (want) => {
    const id = (ask += 1)
    const current = () => !stopped() && id === ask
    if (!want || !skins) {
      if (painted) painted.visible = false
      model.visible = true
      lit(false)
      setSkinLoad({ state: 'idle' })
      return
    }
    try {
      if (!painted) {
        setSkinLoad({ state: 'model', ratio: 0 })
        void texturedModel(loader, skins.model, (r) => current() && !painted && setSkinLoad({ state: 'model', ratio: r }))
        await build()
        if (!current()) return
      }
      setSkinLoad({ state: 'paint' })
      let tex: PaintTextures | null = null
      if (want.paint) {
        tex = await paintTextures(THREE, want.paint, paintSize())
        // the textures go to the graphics card one per frame before they show: no single long freeze
        for (const t of [tex.base, tex.orm, tex.stencil]) {
          if (!t || !current()) continue
          renderer.initTexture(t)
          await new Promise((r) => requestAnimationFrame(r))
        }
      }
      if (!current()) {
        for (const x of [tex?.base, tex?.orm, tex?.stencil]) x?.dispose()
        return
      }
      // the paint before goes once the new one is on: no flash of the factory livery in between
      const before = worn
      paints!.set(tex)
      worn = tex ? [tex.base, tex.orm, tex.stencil] : []
      for (const x of before) x?.dispose()
      model.visible = false
      painted!.visible = true
      lit(true)
      setSkinLoad({ state: 'idle' })
    } catch {
      if (current()) setSkinLoad({ state: 'error' })
    }
  }
  // on a fast connection, preload the textured model while the plain one is viewed so paints are a click away;
  // never on a metered or slow one
  const link = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (skins && !lite && link && !link.saveData && link.effectiveType === '4g') {
    const later = setTimeout(() => !stopped() && void fetch(skins.model).catch(() => null), 2500)
    owned.push({ dispose: () => clearTimeout(later) })
  }
}
