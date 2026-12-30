// official paints on a ship's textured 3D model, shared by the « Armada » (lib/armada/paint-render.ts) and the ship
// pages' 3D view (components/ship-holo/). three.js is passed in so this module stays out of the first load
type Three = typeof import('three')
type Object3D = import('three').Object3D
type Mesh = import('three').Mesh
type Material = import('three').Material
type Std = import('three').MeshStandardMaterial
type Texture = import('three').Texture

// fetched as a file (the security policy lets pictures in from the site only), decoded off the main thread the way
// glTF wants (no flip, no colour conversion). Phones ask for half size, a quarter of the memory. The last few are kept
const bitmaps = new Map<string, Promise<ImageBitmap>>()
function bitmap(url: string, size?: number): Promise<ImageBitmap> {
  const key = size ? `${url}@${size}` : url
  let b = bitmaps.get(key)
  if (!b) {
    b = fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`texture ${res.status}`)
      const resize = size ? { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' as const } : {}
      return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...resize })
    })
    b.catch(() => bitmaps.delete(key))
    bitmaps.set(key, b)
    if (bitmaps.size > 9) bitmaps.delete(bitmaps.keys().next().value!)
  }
  return b
}

// warms the cache when the player is about to pick a paint
export const prefetchTexture = (url: string, size?: number) => void bitmap(url, size).catch(() => null)

export async function paintTexture(THREE: Three, url: string, color: boolean, size?: number): Promise<Texture> {
  const t = new THREE.Texture(await bitmap(url, size))
  t.flipY = false
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

export interface PaintTextures {
  base: Texture
  orm: Texture | null
  stencil: Texture | null
}

// orm (metal and roughness) and stencil are optional and may fail to load
export async function paintTextures(THREE: Three, p: { base: string; orm: string | null; stencil: string | null }, size?: number): Promise<PaintTextures> {
  const [base, orm, stencil] = await Promise.all([
    paintTexture(THREE, p.base, true, size),
    p.orm ? paintTexture(THREE, p.orm, false, size).catch(() => null) : null,
    p.stencil ? paintTexture(THREE, p.stencil, true, size).catch(() => null) : null,
  ])
  return { base, orm, stencil }
}

// the hull atlas takes the paint's colours, the stencils its stencil; decals and glass stay. Null when the material
// keeps its own
export function paintedMaterial(m: Std, tex: PaintTextures): Std | null {
  const name = m.name ?? ''
  if (/_atlas$/i.test(name)) {
    const c = m.clone()
    c.map = tex.base
    if (tex.orm) c.aoMap = c.roughnessMap = c.metalnessMap = tex.orm
    return c
  }
  if (tex.stencil && /_stencil$/i.test(name)) {
    const c = m.clone()
    c.map = tex.stencil
    return c
  }
  return null
}

// the hull atlas and stencils get one material each, made once, whose textures are then swapped, so no shader
// compiles again between paints. The factory livery is the model's own textures put back
export interface Paintable {
  // null puts the factory livery back
  set(tex: PaintTextures | null): void
}
export function paintable(model: Object3D): Paintable {
  const slots: { mat: Std; stencil: boolean; base: Texture | null; orm: Texture | null }[] = []
  const made = new Map<Material, Std>()
  const own = (m: Material): Material => {
    const name = m.name ?? ''
    const atlas = /_atlas$/i.test(name)
    if (!atlas && !/_stencil$/i.test(name)) return m
    let c = made.get(m)
    if (!c) {
      c = (m as Std).clone()
      // the factory livery reads its occlusion where a paint does: the red of the same metal and roughness texture
      if (atlas) c.aoMap = c.roughnessMap ?? c.metalnessMap ?? null
      slots.push({ mat: c, stencil: !atlas, base: c.map, orm: atlas ? c.aoMap : null })
      made.set(m, c)
    }
    return c
  }
  model.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh) return
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material)
  })
  return {
    set(tex) {
      for (const s of slots) {
        if (s.stencil) {
          s.mat.map = tex?.stencil ?? s.base
          continue
        }
        s.mat.map = tex?.base ?? s.base
        const orm = tex?.orm ?? s.orm
        s.mat.aoMap = s.mat.roughnessMap = s.mat.metalnessMap = orm
      }
    },
  }
}
