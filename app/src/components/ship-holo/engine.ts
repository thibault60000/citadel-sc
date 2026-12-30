// three.js and its loaders (~190 kB), fetched once per visit on intent (hover, focus, touch), never ahead:
// most ship page visits never open the 3D view
const importEngine = () =>
  Promise.all([
    import('three'),
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/loaders/DRACOLoader.js'),
    import('three/addons/controls/OrbitControls.js'),
    import('three/addons/environments/RoomEnvironment.js'),
  ])
let engine: ReturnType<typeof importEngine> | null = null
export const loadEngine = () => (engine ??= importEngine())
// a failed download is fetched again on the next ask
export const dropEngine = () => (engine = null)
// models decoded this visit (the last two), so reopening is instant; each scene clones them, meshes sharing
// the decoded geometry (and its creases, kept per geometry in lib/ships/hull)
export const decoded = new Map<string, import('three/addons/loaders/GLTFLoader.js').GLTF>()
// textured models likewise (last two): one download and decode shared by every request meanwhile
// (hovering « Peinture » starts it, the click then follows its progress)
type GLTF = import('three/addons/loaders/GLTFLoader.js').GLTF
const textured = new Map<string, { model: Promise<GLTF>; ratio: number; watchers: Set<(ratio: number) => void> }>()
export function texturedModel(loader: import('three/addons/loaders/GLTFLoader.js').GLTFLoader, url: string, watch?: (ratio: number) => void): Promise<GLTF> {
  let t = textured.get(url)
  if (!t) {
    const entry = { model: Promise.resolve(null as unknown as GLTF), ratio: 0, watchers: new Set<(ratio: number) => void>() }
    entry.model = loader.loadAsync(url, (e) => {
      if (!(e.total > 0)) return
      entry.ratio = Math.min(1, e.loaded / e.total)
      for (const w of entry.watchers) w(entry.ratio)
    })
    entry.model.catch(() => textured.delete(url))
    textured.set(url, entry)
    for (const k of [...textured.keys()].slice(0, -2)) textured.delete(k)
    t = entry
  }
  if (watch) {
    t.watchers.add(watch)
    watch(t.ratio)
  }
  return t.model
}
// a phone gets the paints at half their size: a quarter of the memory to fill, the same look on its screen
export const paintSize = () => (Math.min(window.innerWidth, window.innerHeight) < 700 ? 1024 : undefined)
// warm the model into the browser cache (FleetYards' storage keeps it a month) so the loader reads it from there
const warmed = new Set<string>()
export function warm(src: string) {
  void loadEngine().catch(() => (engine = null))
  if (warmed.has(src)) return
  warmed.add(src)
  fetch(src)
    .then((r) => r.arrayBuffer())
    .catch(() => warmed.delete(src))
}
