'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import Link from '@/components/link'
import { useHref, useT } from '@/i18n/client'
import { num } from '@/lib/ui'
import { MAX_H, METRICS, MIN_H, share, valueOf, type Metric, type OreBar, type OreRow, type State } from './model'
import { buildScene, type Bar } from './scene'
import '@/styles/ore-table-3d.css'

// compact ore view as a 3D table of columns (after sael.net/periodic-table), a row per rarity, each column as tall
// as the picked figure (best sale price, resistance, instability). Drag to turn, wheel to zoom, click to fly in and open
// three.js loads only when the view shows; the flat tiles (children) stay for no-WebGL visitors and the page's links

export function OreTable3D({ bars, rows, children }: { bars: OreBar[]; rows: OreRow[]; children: ReactNode }) {
  const t = useT()
  const router = useRouter()
  const href = useHref()
  const stage = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<State>('loading')
  const [metric, setMetric] = useState<Metric>('price')
  const [shown, setShown] = useState<{ bar: OreBar; sticky: boolean } | null>(null)
  const metricRef = useRef(metric)
  metricRef.current = metric
  // set by the scene once built, retargets the heights
  const retarget = useRef<(() => void) | null>(null)
  const hrefRef = useRef(href)
  hrefRef.current = href

  const label: Record<Metric, string> = { price: t('Prix de vente'), resistance: t('Résistance'), instability: t('Instabilité') }
  const text = (b: OreBar, m: Metric) => {
    const v = valueOf(b, m)
    if (v == null) return '—'
    return m === 'price' ? `${num(v)} aUEC` : m === 'resistance' ? `${num(v)} %` : num(v)
  }

  // a row per rarity (in page order), dearest first within it
  const cells = useMemo(
    () =>
      rows.flatMap((r, ri) =>
        bars
          .filter((b) => b.rarity === r.id)
          .sort((a, b) => (b.price ?? -1) - (a.price ?? -1))
          .map((bar, ci) => ({ bar, row: ri, col: ci })),
      ),
    [bars, rows],
  )
  const rowsUsed = useMemo(() => rows.filter((r) => cells.some((c) => c.bar.rarity === r.id)), [rows, cells])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const m = METRICS[Number(e.key) - 1]
      if (m) setMetric(m)
    }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [])

  useEffect(() => retarget.current?.(), [metric])

  useEffect(() => {
    if (!stage.current || !cells.length) return
    const host = stage.current
    let stop = false
    let cleanup = () => {}
    setState('loading')
    ;(async () => {
      let THREE: typeof import('three')
      let OrbitControls: typeof import('three/addons/controls/OrbitControls.js').OrbitControls
      let RoomEnvironment: typeof import('three/addons/environments/RoomEnvironment.js').RoomEnvironment
      try {
        const [three, controlsMod, envMod] = await Promise.all([
          import('three'),
          import('three/addons/controls/OrbitControls.js'),
          import('three/addons/environments/RoomEnvironment.js'),
        ])
        THREE = three
        OrbitControls = controlsMod.OrbitControls
        RoomEnvironment = envMod.RoomEnvironment
      } catch {
        if (!stop) setState('flat')
        return
      }
      if (stop) return
      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
      } catch {
        // no WebGL: the flat tiles stay
        if (!stop) setState('flat')
        return
      }
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
      renderer.setClearColor(0x000000, 0)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 0.8
      host.prepend(renderer.domElement)
      const { scene, owned, items, hit, drawLabels, width, depth, dustGeo, N } = buildScene(
        THREE,
        RoomEnvironment,
        renderer,
        cells,
        rowsUsed,
        () => metricRef.current,
      )
      const maxOf = (m: Metric) => Math.max(...bars.map((b) => valueOf(b, m) ?? 0))
      const minOf = (m: Metric) => Math.min(...bars.map((b) => valueOf(b, m) ?? Infinity).filter((v) => (m === 'price' ? v > 0 : true)))

      const setTargets = () => {
        const m = metricRef.current
        const max = maxOf(m)
        const min = minOf(m)
        for (const it of items) it.to = MIN_H + share(m, valueOf(it.bar, m), max, min) * MAX_H
        if (still) for (const it of items) it.h = it.to
        drawLabels()
      }
      retarget.current = setTargets
      setTargets()
      // the columns rise from the floor on arrival, one after the other
      if (!still) for (const it of items) it.h = 0.02

      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200)
      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.enablePan = true
      controls.screenSpacePanning = true
      controls.maxPolarAngle = Math.PI * 0.47
      controls.minPolarAngle = 0.15
      controls.target.set(0, MAX_H * 0.25, 0)
      // a slow sway until the visitor takes hold
      controls.autoRotate = !still
      controls.autoRotateSpeed = 0.6
      let touched = false
      controls.addEventListener('start', () => (touched = true))
      // fit the whole table (stepped back on a phone, where it is wider than tall)
      const fit = () => {
        const w = host.clientWidth
        const h = host.clientHeight || 1
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        const vfov = THREE.MathUtils.degToRad(camera.fov)
        const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect)
        const need = Math.max((width / 2 + 4) / Math.tan(hfov / 2), (depth / 2 + MAX_H) / Math.tan(vfov / 2))
        controls.minDistance = need * 0.35
        controls.maxDistance = need * 1.6
        if (!touched) {
          const dir = new THREE.Vector3(0, 1, 0.62).normalize()
          camera.position.copy(controls.target).addScaledVector(dir, need * 0.95)
        }
      }
      fit()
      const ro = new ResizeObserver(fit)
      ro.observe(host)

      // hovering lights a column and describes it; a click opens the ore (on touch, a first tap only selects)
      const ray = new THREE.Raycaster()
      const ndc = new THREE.Vector2()
      let hover: Bar | null = null
      let selected: Bar | null = null
      let moved = false
      let down = { x: 0, y: 0 }
      const pick = (e: PointerEvent) => {
        const r = renderer.domElement.getBoundingClientRect()
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        ray.setFromCamera(ndc, camera)
        const h = ray.intersectObjects(hit, false)[0]
        return (h?.object.userData.item as Bar | undefined) ?? null
      }
      const show = () => {
        const b = hover ?? selected
        setShown(b ? { bar: b.bar, sticky: !hover && !!selected } : null)
      }
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch' || e.buttons) return
        const b = pick(e)
        if (b !== hover) {
          hover = b
          renderer.domElement.style.cursor = b ? 'pointer' : ''
          show()
        }
      }
      const onLeave = () => {
        if (!hover) return
        hover = null
        renderer.domElement.style.cursor = ''
        show()
      }
      const onDown = (e: PointerEvent) => {
        down = { x: e.clientX, y: e.clientY }
        moved = false
      }
      let leaving = false
      const open = (b: Bar) => {
        if (leaving) return
        leaving = true
        const go = () => router.push(hrefRef.current(`/minerals/${b.bar.slug}`))
        if (still) return go()
        // the camera flies to the column, then the ore's page opens
        const from = camera.position.clone()
        const fromT = controls.target.clone()
        const toT = b.base.clone().setY(b.h * 0.6)
        const toP = toT.clone().add(from.clone().sub(fromT).normalize().multiplyScalar(4.2))
        controls.enabled = false
        const t0 = performance.now()
        const step = () => {
          if (stop) return
          const k = Math.min(1, (performance.now() - t0) / 520)
          const e = 1 - Math.pow(1 - k, 3)
          camera.position.lerpVectors(from, toP, e)
          controls.target.lerpVectors(fromT, toT, e)
          if (k < 1) requestAnimationFrame(step)
          else go()
        }
        step()
      }
      const onUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) moved = true
        if (moved || e.button > 0) return
        const b = pick(e)
        if (!b) {
          selected = null
          show()
          return
        }
        if (e.pointerType === 'mouse' || selected === b) open(b)
        else {
          selected = b
          show()
        }
      }
      const el = renderer.domElement
      el.addEventListener('pointermove', onMove)
      el.addEventListener('pointerleave', onLeave)
      el.addEventListener('pointerdown', onDown)
      el.addEventListener('pointerup', onUp)

      // the loop runs only while the table is on screen
      let frame = 0
      let visible = true
      const io = new IntersectionObserver(([x]) => (visible = x.isIntersecting))
      io.observe(host)
      const born = performance.now()
      const loop = () => {
        frame = requestAnimationFrame(loop)
        if (!visible) return
        const age = (performance.now() - born) / 1000
        for (const it of items) {
          // each column waits for its turn, then rises
          const live = still || age >= it.delay
          it.h += ((live ? it.to : 0.02) - it.h) * (still ? 1 : 0.09)
          it.mesh.scale.y = it.h
          const on = it === hover || it === selected
          it.mat.emissiveIntensity += ((on ? 0.6 : 0.1) - it.mat.emissiveIntensity) * 0.25
          it.mat.opacity = hover && !on ? 0.5 : 0.96
          const pool = it.pool.material as InstanceType<typeof THREE.MeshBasicMaterial>
          pool.opacity += ((on ? 0.95 : hover ? 0.2 : 0.5) - pool.opacity) * 0.2
          const cap = it.cap.material as InstanceType<typeof THREE.MeshBasicMaterial>
          cap.opacity += ((on ? 0.95 : 0.5) - cap.opacity) * 0.25
          it.cap.position.set(it.base.x, it.h + 0.042, it.base.z)
          const s = it.label.scale.x + ((on ? 1.5 : 1.25) - it.label.scale.x) * 0.25
          it.label.scale.set(s, s / 2, 1)
          it.label.position.set(it.base.x, it.h + 0.42 + (s - 1.25) * 0.2, it.base.z)
        }
        // the sway turns back at the sides, and rests while the pointer is on a column
        if (controls.autoRotate) {
          const az = controls.getAzimuthalAngle()
          if (az > 0.38) controls.autoRotateSpeed = Math.abs(controls.autoRotateSpeed)
          else if (az < -0.38) controls.autoRotateSpeed = -Math.abs(controls.autoRotateSpeed)
        }
        const hold = Boolean(hover) || touched
        controls.autoRotate = !still && !hold
        const dp = dustGeo.attributes.position
        if (!still) {
          for (let i = 0; i < N; i += 1) {
            const y = dp.getY(i) + 0.004
            dp.setY(i, y > MAX_H + 2 ? 0 : y)
          }
          dp.needsUpdate = true
        }
        controls.update()
        renderer.render(scene, camera)
      }
      loop()
      setState('ready')

      const themes = new MutationObserver(() => drawLabels())
      themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })

      cleanup = () => {
        cancelAnimationFrame(frame)
        ro.disconnect()
        io.disconnect()
        themes.disconnect()
        el.removeEventListener('pointermove', onMove)
        el.removeEventListener('pointerleave', onLeave)
        el.removeEventListener('pointerdown', onDown)
        el.removeEventListener('pointerup', onUp)
        retarget.current = null
        controls.dispose()
        for (const o of owned) o.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      }
    })()
    return () => {
      stop = true
      cleanup()
    }
  }, [cells, rowsUsed, bars, router])

  const on = state === 'ready'
  const info = shown?.bar
  return (
    <div className="ore3d">
      <div className="ore3d-bar">
        <div className="ore3d-metrics" role="group" aria-label={t('Hauteur des colonnes')}>
          <span className="ore3d-bar-label">{t('Hauteur')}</span>
          {METRICS.map((m, i) => (
            <button
              key={m}
              type="button"
              className={metric === m ? 'is-on' : undefined}
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
              title={`${label[m]} (${i + 1})`}
            >
              {label[m]}
            </button>
          ))}
        </div>
      </div>
      {state !== 'flat' ? (
        <div ref={stage} className={`ore3d-stage${on ? ' is-ready' : ''}`}>
          {state === 'loading' ? (
            <p className="ore3d-loading" role="status">
              {t('Préparation de la vue 3D')}
            </p>
          ) : null}
          {info ? (
            <div className="ore3d-card" style={{ '--tint': info.color }}>
              <b>{info.name}</b>
              <span className="ore3d-card-figs">
                {METRICS.map((m) => (
                  <span key={m} className={m === metric ? 'is-on' : undefined}>
                    <small>{label[m]}</small>
                    {text(info, m)}
                  </span>
                ))}
              </span>
              {shown?.sticky ? (
                <Link href={`/minerals/${info.slug}`} className="ore3d-card-go">
                  {t('Voir la fiche')}
                </Link>
              ) : null}
            </div>
          ) : null}
          <p className="ore3d-hint">{t('Glisser pour tourner, molette ou pincer pour zoomer, clic sur une colonne pour ouvrir le minerai')}</p>
        </div>
      ) : null}
      {/* the flat tiles: shown without WebGL, kept for screen readers and the links while the table shows */}
      <div className={state !== 'flat' ? 'sr-only' : undefined}>{children}</div>
    </div>
  )
}
