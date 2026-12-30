import type { Mesh, MeshPhysicalMaterial, Sprite, Vector3, WebGLRenderer } from 'three'
import type { RoomEnvironment as Room } from 'three/addons/environments/RoomEnvironment.js'
import { num } from '@/lib/ui'
import { MAX_H, MIN_H, SANS, valueOf, type Metric, type OreBar, type OreRow } from './model'

export type Bar = {
  bar: OreBar
  mesh: Mesh
  mat: MeshPhysicalMaterial
  cap: Mesh
  pool: Mesh
  label: Sprite
  h: number
  to: number
  // seconds before the column starts to rise on arrival
  delay: number
  base: Vector3
}

export function buildScene(
  THREE: typeof import('three'),
  RoomEnvironment: typeof Room,
  renderer: WebGLRenderer,
  cells: { bar: OreBar; row: number; col: number }[],
  rowsUsed: OreRow[],
  metric: () => Metric,
) {
  const scene = new THREE.Scene()
  const owned: { dispose: () => void }[] = []
  // reflections of a lit room on the glossy columns, as on the ship view
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = env
  owned.push(pmrem, env)
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x0a1018, 0.35))
  const sun = new THREE.DirectionalLight(0xffffff, 1.3)
  sun.position.set(-6, 12, 8)
  scene.add(sun)
  const back = new THREE.DirectionalLight(0x46d3ea, 1.6)
  back.position.set(8, 5, -8)
  scene.add(back)

  const css = getComputedStyle(document.documentElement)

  // a cell per ore centred on the origin, rarity rows going away from the camera
  const cols = Math.max(...rowsUsed.map((r) => cells.filter((c) => c.bar.rarity === r.id).length))
  const pitch = 1.12
  const width = cols * pitch
  const rowPitch = 1.55
  const depth = rowsUsed.length * rowPitch
  const rowOf = new Map(rowsUsed.map((r, i) => [r.id, i]))
  const pos = (row: number, col: number) => new THREE.Vector3((col + 0.5) * pitch - width / 2, 0, (row + 0.5) * rowPitch - depth / 2)

  // columns darken toward the foot; the shade is baked in the vertices so it follows the height
  const unit = new THREE.BoxGeometry(0.86, 1, 0.86)
  unit.translate(0, 0.5, 0)
  {
    const p = unit.attributes.position
    const shade = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i += 1) shade.fill(0.28 + 0.72 * p.getY(i), i * 3, i * 3 + 3)
    unit.setAttribute('color', new THREE.BufferAttribute(shade, 3))
  }
  const edgesGeo = new THREE.EdgesGeometry(unit)
  const plateGeo = new THREE.BoxGeometry(0.98, 0.04, 0.98)
  const flat = new THREE.PlaneGeometry(1, 1)
  flat.rotateX(-Math.PI / 2)
  owned.push(unit, edgesGeo, plateGeo, flat)
  // a soft round glow, one texture for every light pool
  const glowTex = (() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 128
    const g = cv.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.35, 'rgba(255,255,255,0.35)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  })()
  owned.push(glowTex)

  const items: Bar[] = []
  const hit: InstanceType<typeof THREE.Object3D>[] = []

  const ink = () => css.getPropertyValue('--ink').trim() || '#e6edf5'
  const plate = () => `rgba(${css.getPropertyValue('--surface-rgb').trim() || '15, 23, 34'}, 0.86)`
  // labels are canvases on sprites: a plate edged in the rarity colour, the ore code over its figure
  const paint = (cv: HTMLCanvasElement, top: string, bottom: string, color: string) => {
    const g = cv.getContext('2d')!
    g.clearRect(0, 0, cv.width, cv.height)
    g.beginPath()
    g.roundRect(6, 6, cv.width - 12, cv.height - 12, 22)
    g.fillStyle = plate()
    g.fill()
    g.lineWidth = 4
    g.strokeStyle = color
    g.globalAlpha = 0.75
    g.stroke()
    g.globalAlpha = 1
    g.textAlign = 'center'
    g.font = '700 50px ui-monospace, SFMono-Regular, Menlo, monospace'
    g.fillStyle = ink()
    g.fillText(top, cv.width / 2, 58)
    g.font = '600 34px ui-monospace, SFMono-Regular, Menlo, monospace'
    g.fillStyle = color
    g.fillText(bottom, cv.width / 2, 102)
  }
  const compactFigure = (b: OreBar, m: Metric) => {
    const v = valueOf(b, m)
    if (v == null) return '—'
    if (m !== 'price') return m === 'resistance' ? `${num(v)} %` : num(v)
    return v >= 1e6 ? `${num(v / 1e6, 1)} M` : v >= 1e4 ? `${num(v / 1e3, 0)} k` : num(v)
  }
  const canvases = new Map<InstanceType<typeof THREE.Sprite>, HTMLCanvasElement>()
  const drawLabels = () => {
    for (const it of items) {
      const cv = canvases.get(it.label)!
      paint(cv, it.bar.code, compactFigure(it.bar, metric()), it.bar.color)
      ;(it.label.material.map as InstanceType<typeof THREE.CanvasTexture>).needsUpdate = true
    }
  }

  // a strip of the floor under each rarity, with a bright mark at its head
  for (const r of rowsUsed) {
    const z = pos(rowOf.get(r.id)!, 0).z
    const col = new THREE.Color(r.color)
    const strip = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.07, depthWrite: false, toneMapped: false }))
    strip.scale.set(width + 0.5, 1, rowPitch * 0.9)
    strip.position.set(0, 0.004, z)
    const mark = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, toneMapped: false }))
    mark.scale.set(0.07, 1, rowPitch * 0.9)
    mark.position.set(-width / 2 - 0.25, 0.006, z)
    scene.add(strip, mark)
    owned.push(strip.material as InstanceType<typeof THREE.Material>, mark.material as InstanceType<typeof THREE.Material>)
  }

  for (const c of cells) {
    const row = rowOf.get(c.bar.rarity) ?? 0
    const base = pos(row, c.col)
    const color = new THREE.Color(c.bar.color)
    const tile = new THREE.Mesh(plateGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, toneMapped: false }))
    tile.position.copy(base).setY(0.02)
    scene.add(tile)
    owned.push(tile.material as InstanceType<typeof THREE.Material>)
    // the pool of light the column casts on the floor
    const pool = new THREE.Mesh(
      flat,
      new THREE.MeshBasicMaterial({
        color,
        map: glowTex,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    pool.scale.set(2.3, 1, 2.3)
    pool.position.copy(base).setY(0.03)
    scene.add(pool)
    owned.push(pool.material as InstanceType<typeof THREE.Material>)
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      vertexColors: true,
      metalness: 0.1,
      roughness: 0.36,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
      emissive: color,
      emissiveIntensity: 0.1,
      envMapIntensity: 0.4,
      transparent: true,
      opacity: 0.96,
    })
    const mesh = new THREE.Mesh(unit, mat)
    mesh.position.copy(base).setY(0.04)
    const edge = new THREE.LineSegments(
      edgesGeo,
      new THREE.LineBasicMaterial({ color: color.clone().lerp(new THREE.Color(0xffffff), 0.35), transparent: true, opacity: 0.8 }),
    )
    mesh.add(edge)
    owned.push(mat, edge.material as InstanceType<typeof THREE.Material>)
    scene.add(mesh)
    // the lit top of the column
    const cap = new THREE.Mesh(
      flat,
      new THREE.MeshBasicMaterial({ color: color.clone().lerp(new THREE.Color(0xffffff), 0.25), transparent: true, opacity: 0.5, toneMapped: false }),
    )
    cap.scale.set(0.8, 1, 0.8)
    scene.add(cap)
    owned.push(cap.material as InstanceType<typeof THREE.Material>)
    const cv = document.createElement('canvas')
    cv.width = 256
    cv.height = 128
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, toneMapped: false }))
    label.scale.set(1.25, 0.625, 1)
    label.renderOrder = 10
    canvases.set(label, cv)
    scene.add(label)
    owned.push(tex, label.material)
    const it: Bar = { bar: c.bar, mesh, mat, cap, pool, label, h: MIN_H, to: MIN_H, delay: row * 0.14 + c.col * 0.05, base }
    mesh.userData.item = it
    items.push(it)
    hit.push(mesh)
  }

  // the rarity at the head of each row
  for (const r of rowsUsed) {
    const cv = document.createElement('canvas')
    cv.width = 256
    cv.height = 64
    const g = cv.getContext('2d')!
    g.font = `600 38px ${SANS}`
    g.textAlign = 'right'
    g.fillStyle = r.color
    g.fillText(r.label, 244, 44)
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false }))
    s.scale.set(2.4, 0.6, 1)
    const p = pos(rowOf.get(r.id)!, 0)
    s.position.set(-width / 2 - 2.5, 0.05, p.z)
    s.renderOrder = 10
    scene.add(s)
    owned.push(tex, s.material)
  }

  // the site's grid fading into a pool of cyan light under the table
  const reach = Math.max(width, depth) + 6
  const grid = new THREE.GridHelper(reach, Math.round(reach), 0x1c3a48, 0x0f1c26)
  grid.position.y = -0.01
  ;(grid.material as InstanceType<typeof THREE.Material>).transparent = true
  ;(grid.material as InstanceType<typeof THREE.Material>).opacity = 0.4
  scene.add(grid)
  const floorGlow = new THREE.Mesh(
    flat,
    new THREE.MeshBasicMaterial({
      color: 0x46d3ea,
      map: glowTex,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  floorGlow.scale.set(reach * 1.5, 1, reach * 1.2)
  floorGlow.position.y = -0.005
  scene.add(floorGlow)
  owned.push(grid.geometry, grid.material as InstanceType<typeof THREE.Material>, floorGlow.material as InstanceType<typeof THREE.Material>)

  // a few motes drifting up through the light
  const N = 90
  const dust = new Float32Array(N * 3)
  for (let i = 0; i < N; i += 1) dust.set([(Math.random() - 0.5) * width * 1.3, Math.random() * (MAX_H + 2), (Math.random() - 0.5) * depth * 1.5], i * 3)
  const dustGeo = new THREE.BufferGeometry()
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3))
  const dustMat = new THREE.PointsMaterial({
    color: 0x9fe8f5,
    size: 0.07,
    map: glowTex,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  scene.add(new THREE.Points(dustGeo, dustMat))
  owned.push(dustGeo, dustMat)

  return { scene, owned, items, hit, drawLabels, width, depth, dustGeo, N }
}
