// engineering sheet of a ship (top, side and front views, dimensions, title block) as one SVG
// drawn with orthographic cameras from the same RSI holoviewer model as the 3D view
import { creasesOf, orient } from '@/lib/ships/hull'
import { intlLocale, t } from '@/i18n/runtime'

type Three = typeof import('three')
type GLTF = import('three/addons/loaders/GLTFLoader.js').GLTF
interface PlanShip {
  name: string
  maker?: string | null
  role?: string | null
  dims?: { length: number; beam: number; height: number } | null
}

const W = 1600
const H = 1000
// Hangar palette (design/HANGAR.md); the ships' blue is the only accent
const BG = '#12110e'
const PANEL = '#1c1a16'
const BLUE = '#55b4e0'
const INK = '#ece6d8'
const INK2 = '#b3ac9c'
const LINE = 'rgba(236,230,216,0.12)'
const LINE2 = 'rgba(236,230,216,0.24)'
const num = (n: number) => new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 2 }).format(n)
const xml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`)

export async function drawPlan(THREE: Three, gltf: GLTF, ship: PlanShip, stop: () => boolean): Promise<string | null> {
  const model = gltf.scene.clone(true)
  const size = orient(THREE, model)
  const meshes: import('three').Mesh[] = []
  model.traverse((o) => void ((o as import('three').Mesh).isMesh && meshes.push(o as import('three').Mesh)))
  const fill = new THREE.MeshBasicMaterial({ color: 0x1c1a16, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  const ink = new THREE.LineBasicMaterial({ color: 0x55b4e0, transparent: true, opacity: 0.8 })
  // yield between meshes, the biggest models take seconds
  for (const m of meshes) {
    await new Promise((r) => setTimeout(r, 0))
    if (stop()) return null
    m.material = fill
    m.add(new THREE.LineSegments(creasesOf(THREE, m.geometry), ink))
  }
  const scene = new THREE.Scene()
  scene.add(model)

  // scale dimensions to the game's length (a model in flight, wings out, can be wider than the parked figure);
  // without it, model units
  const k = ship.dims ? ship.dims.length / size.x : 1
  const half = (n: number) => Math.round(n * k * 2) / 2
  const views = [
    {
      label: 'VUE DE DESSUS',
      x: 60,
      y: 70,
      w: 1000,
      h: 520,
      pos: [0, 1, 0],
      up: [0, 0, -1],
      across: size.x,
      tall: size.z,
      a: [t('Longueur'), half(size.x)],
      b: [t('Largeur'), half(size.z)],
    },
    {
      label: 'PROFIL',
      x: 60,
      y: 640,
      w: 1000,
      h: 300,
      pos: [0, 0, 1],
      up: [0, 1, 0],
      across: size.x,
      tall: size.y,
      a: [t('Longueur'), half(size.x)],
      b: [t('Hauteur'), half(size.y)],
    },
    {
      label: 'FACE',
      x: 1110,
      y: 70,
      w: 430,
      h: 520,
      pos: [-1, 0, 0],
      up: [0, 1, 0],
      across: size.z,
      tall: size.y,
      a: [t('Largeur'), half(size.z)],
      b: [t('Hauteur'), half(size.y)],
    },
  ] as const
  const pad = 70
  const fitScale = (v: (typeof views)[number]) => Math.max(v.across / (v.w - pad * 2), v.tall / (v.h - pad * 2))
  // top and side share one scale and line up, as on a drawing board
  const shared = Math.max(fitScale(views[0]), fitScale(views[1]))

  const ratio = 2
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(ratio)
  renderer.setSize(W, H, false)
  renderer.setClearColor(0x000000, 0)
  renderer.autoClear = false
  renderer.clear()
  const reach = size.length()
  const parts: string[] = []
  for (const v of views) {
    const scale = v.label === 'FACE' ? fitScale(v) : shared
    const cam = new THREE.OrthographicCamera((-v.w / 2) * scale, (v.w / 2) * scale, (v.h / 2) * scale, (-v.h / 2) * scale, reach / 100, reach * 4)
    cam.position.set(v.pos[0], v.pos[1], v.pos[2]).multiplyScalar(reach * 2)
    cam.up.set(v.up[0], v.up[1], v.up[2])
    cam.lookAt(0, 0, 0)
    // the viewport origin is the bottom of the canvas
    renderer.setViewport(v.x, H - v.y - v.h, v.w, v.h)
    renderer.setScissor(v.x, H - v.y - v.h, v.w, v.h)
    renderer.setScissorTest(true)
    renderer.render(scene, cam)
    const cx = v.x + v.w / 2
    const cy = v.y + v.h / 2
    const hw = v.across / scale / 2
    const hh = v.tall / scale / 2
    const by = cy + hh + 30
    const rx = cx + hw + 30
    parts.push(`<g stroke="${BLUE}" stroke-width="1" opacity="0.85">
<line x1="${cx - hw}" y1="${by}" x2="${cx + hw}" y2="${by}"/><line x1="${cx - hw}" y1="${by - 7}" x2="${cx - hw}" y2="${by + 7}"/><line x1="${cx + hw}" y1="${by - 7}" x2="${cx + hw}" y2="${by + 7}"/>
<line x1="${cx - hw}" y1="${cy + hh + 6}" x2="${cx - hw}" y2="${by + 10}" stroke-dasharray="3 4" opacity="0.6"/><line x1="${cx + hw}" y1="${cy + hh + 6}" x2="${cx + hw}" y2="${by + 10}" stroke-dasharray="3 4" opacity="0.6"/>
<line x1="${rx}" y1="${cy - hh}" x2="${rx}" y2="${cy + hh}"/><line x1="${rx - 7}" y1="${cy - hh}" x2="${rx + 7}" y2="${cy - hh}"/><line x1="${rx - 7}" y1="${cy + hh}" x2="${rx + 7}" y2="${cy + hh}"/>
<line x1="${cx + hw + 6}" y1="${cy - hh}" x2="${rx + 10}" y2="${cy - hh}" stroke-dasharray="3 4" opacity="0.6"/><line x1="${cx + hw + 6}" y1="${cy + hh}" x2="${rx + 10}" y2="${cy + hh}" stroke-dasharray="3 4" opacity="0.6"/>
</g>
<rect x="${cx - 75}" y="${by - 11}" width="150" height="22" fill="${BG}"/><text x="${cx}" y="${by + 5}" text-anchor="middle" class="m">${xml(v.a[0])} ${num(v.a[1])} m</text>
<g transform="translate(${rx + 18} ${cy}) rotate(-90)"><rect x="-75" y="-11" width="150" height="22" fill="${BG}"/><text x="0" y="5" text-anchor="middle" class="m">${xml(v.b[0])} ${num(v.b[1])} m</text></g>
<text class="cap" x="${v.x + 8}" y="${v.y + 18}">${xml(t(v.label))}</text><line x1="${v.x + 8}" y1="${v.y + 26}" x2="${v.x + 120}" y2="${v.y + 26}" stroke="${BLUE}" opacity="0.5"/>
<g stroke="rgba(85,180,224,0.35)"><line x1="${cx - 8}" y1="${cy}" x2="${cx + 8}" y2="${cy}"/><line x1="${cx}" y1="${cy - 8}" x2="${cx}" y2="${cy + 8}"/></g>`)
  }
  const hull = renderer.domElement.toDataURL('image/png')
  renderer.dispose()
  renderer.forceContextLoss()
  fill.dispose()
  ink.dispose()

  // title block
  const tx = 1110
  const ty = 640
  const tw = 430
  const cell = 24 * shared * k
  const title = ship.name.length > 24 ? 24 : 34
  const d = ship.dims
  const block = `<rect x="${tx}" y="${ty}" width="${tw}" height="300" fill="${PANEL}" stroke="${LINE2}"/>
<line x1="${tx}" y1="${ty + 96}" x2="${tx + tw}" y2="${ty + 96}" stroke="${LINE}"/><line x1="${tx}" y1="${ty + 200}" x2="${tx + tw}" y2="${ty + 200}" stroke="${LINE}"/><line x1="${tx + 215}" y1="${ty + 96}" x2="${tx + 215}" y2="${ty + 200}" stroke="${LINE}"/>
<text class="cap" x="${tx + 18}" y="${ty + 30}" style="font-size:12px">${xml((ship.maker ?? '').toUpperCase())}</text>
<text x="${tx + 18}" y="${ty + 72}" class="t" style="font-size:${title}px">${xml(ship.name)}</text>
<text x="${tx + 18}" y="${ty + 124}" class="s">${xml(t('COTES DU JEU (L × l × h)'))}</text>
<text x="${tx + 18}" y="${ty + 150}" class="m" style="font-size:16px">${d ? `${num(d.length)} × ${num(d.beam)} m` : '—'}</text>
<text x="${tx + 18}" y="${ty + 176}" class="s">${d ? xml(t('HAUTEUR {n} m', { n: num(d.height) })) : ''}</text>
<text x="${tx + 233}" y="${ty + 124}" class="s">${xml(t('ÉCHELLE (DESSUS, PROFIL)'))}</text>
<text x="${tx + 233}" y="${ty + 150}" class="m" style="font-size:16px">${d ? xml(t('1 carreau ≈ {n} m', { n: num(Math.round(cell * 10) / 10) })) : '—'}</text>
<text x="${tx + 233}" y="${ty + 176}" class="s">${xml((t(ship.role) ?? '').toUpperCase().slice(0, 26))}</text>
<text x="${tx + 18}" y="${ty + 232}" class="s">${xml(t("PLAN TRACÉ D'APRÈS LA MAQUETTE HOLOVIEWER RSI"))}</text>
<text x="${tx + 18}" y="${ty + 252}" class="s">${xml(t('(VIA FLEETYARDS) · TRAITS MESURÉS SUR LA MAQUETTE'))}</text>
<text class="cap" x="${tx + 18}" y="${ty + 282}" style="font-size:12px">${xml(t('LA CITADELLE · PLANCHE 01'))}</text>
<text x="${tx + tw - 18}" y="${ty + 282}" text-anchor="end" class="s">${new Date().toISOString().slice(0, 10)}</text>`

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(t('Plan du {name}', { name: ship.name }))}">
<style>.m{font-family:'JetBrains Mono',ui-monospace,monospace;fill:${INK};font-size:13px}.s{font-family:Barlow,system-ui,sans-serif;font-weight:600;letter-spacing:.04em;fill:${INK2};font-size:12px}.cap{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:600;letter-spacing:.12em;font-size:13px;fill:${INK2}}.t{font-family:'Big Shoulders Display',Barlow,sans-serif;font-weight:800;text-transform:uppercase;fill:${INK}}</style>
<defs><pattern id="pg" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="rgba(236,230,216,0.05)"/></pattern><pattern id="pG" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" fill="url(#pg)"/><path d="M120 0H0V120" fill="none" stroke="${LINE}"/></pattern></defs>
<rect width="${W}" height="${H}" fill="${BG}"/><rect width="${W}" height="${H}" fill="url(#pG)"/>
<rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="none" stroke="${LINE}"/>
<image href="${hull}" xlink:href="${hull}" x="0" y="0" width="${W}" height="${H}"/>
${parts.join('\n')}
${block}
</svg>`
}

// PNG at twice the size, with the fonts embedded since an SVG drawn as an image cannot load the page's fonts
export async function savePlan(svg: string, file: string) {
  const font = async (url: string, family: string, weight: number) => {
    const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer())
    let bin = ''
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${btoa(bin)}) format('woff2')}`
  }
  const faces = await Promise.all([
    font('/fonts/big-shoulders-display-800.woff2', 'Big Shoulders Display', 800),
    font('/fonts/barlow-600.woff2', 'Barlow', 600),
    font('/fonts/jetbrains-mono-400.woff2', 'JetBrains Mono', 400),
    font('/fonts/jetbrains-mono-600.woff2', 'JetBrains Mono', 600),
  ]).catch(() => [])
  const full = svg.replace('<style>', `<style>${faces.join('')}`)
  const url = URL.createObjectURL(new Blob([full], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = W * 2
    canvas.height = H * 2
    canvas.getContext('2d')!.drawImage(img, 0, 0, W * 2, H * 2)
    const png = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
    if (!png) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(png)
    a.download = file
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  } finally {
    URL.revokeObjectURL(url)
  }
}
