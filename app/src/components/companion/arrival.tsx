'use client'

// the app's arrival title on the site: a jump that ends at Everus Harbor, the title the overlay draws
// (components/cockpit/Arrival.tsx), and the choices the app's settings give. It plays again and again while on screen;
// with less motion asked for, the station and its title just stay there
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrivalTitle, type ArrivalShow } from 'citadelle-app/core/components/cockpit/Arrival'
import { THEMES } from 'citadelle-app/core/components/cockpit/themes'
import { Icon } from '@/components/icon'
import { Pic } from '@/components/pic'
import { useT } from '@/i18n/client'
import { useInstrumentT } from './instrument-text'
import type { Skin } from 'citadelle-app/core/lib/board'
import {
  APPROACH_MS,
  ARRIVAL_AT,
  ARRIVAL_COLORS,
  ARRIVAL_DEFAULTS,
  type ArrivalAt,
  type ArrivalCard,
  type ArrivalColor,
  type ArrivalPrefs,
} from 'citadelle-app/core/lib/arrival'

import '@/styles/cockpit-fonts.css'
import 'citadelle-app/core/styles/cockpit/index.css'
import '@/styles/companion-arrival.css'

const JUMP_MS = 2600
const AGAIN_MS = 2200
const COLOR_NAME: Record<ArrivalColor, string> = { theme: 'Celle du thème', white: 'Blanc', cyan: 'Cyan', amber: 'Ambre', green: 'Vert', violet: 'Violet' }
// a theme per arrival until the visitor picks one
const TOUR: Skin[] = ['hud', 'brass', 'neon', 'warbird', 'arcade', 'phosphor', 'blueprint']
const AT_NAME: Record<ArrivalAt, string> = { top: 'En haut', middle: 'Au centre', bottom: 'En bas' }

export function ArrivalShowcase({ card, image }: { card: ArrivalCard; image: string | null }) {
  const t = useT()
  const it = useInstrumentT()
  const stage = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState({ w: 0, h: 0 })
  const [seen, setSeen] = useState(false)
  const [still, setStill] = useState(false)
  const [run, setRun] = useState(0)
  const [here, setHere] = useState(false)
  const [show, setShow] = useState<ArrivalShow | null>(null)
  const [prefs, setPrefs] = useState<ArrivalPrefs>({ ...ARRIVAL_DEFAULTS, hold: 5 })
  const set = (p: Partial<ArrivalPrefs>) => setPrefs((o) => ({ ...o, ...p }))
  const { theme } = prefs
  const skin = theme === 'screen' ? TOUR[run % TOUR.length] : theme
  const again = () => setRun((n) => n + 1)

  useLayoutEffect(() => {
    const node = stage.current
    if (!node) return
    const ro = new ResizeObserver(() => setRoom({ w: node.clientWidth, h: node.clientHeight }))
    ro.observe(node)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    setStill(matchMedia('(prefers-reduced-motion: reduce)').matches)
    const node = stage.current
    if (!node) return
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 })
    io.observe(node)
    return () => io.disconnect()
  }, [])

  const { entry } = prefs
  useEffect(() => {
    if (!seen) return
    if (still) {
      setHere(true)
      setShow({ id: run, card, approach: null, landed: true })
      return
    }
    setHere(false)
    setShow(null)
    const grow = entry === 'approach'
    const timers = [
      grow && setTimeout(() => setShow({ id: run, card, approach: APPROACH_MS, landed: false }), JUMP_MS - APPROACH_MS),
      setTimeout(() => {
        setHere(true)
        setShow({ id: run, card, approach: grow ? APPROACH_MS : null, landed: true })
      }, JUMP_MS),
    ]
    return () => timers.forEach((x) => x && clearTimeout(x))
  }, [seen, still, run, entry, card])

  // the title gone, a look at the station, then the jump again
  const over = here && !show && seen && !still
  useEffect(() => {
    if (!over) return
    const next = setTimeout(again, AGAIN_MS)
    return () => clearTimeout(next)
  }, [over])

  const shown = useMemo(() => (still ? { ...prefs, hold: 86_400 } : prefs), [prefs, still])
  return (
    <div className="ckp cmc car">
      <div ref={stage} className={`car-stage${here ? ' is-here' : ''}${seen && !still ? ' is-live' : ''}`}>
        <div key={`p${run}`} className="car-place" aria-hidden="true">
          <Pic src={image} alt="" icon="i-orbit" />
        </div>
        <Streaks key={`s${run}`} on={seen && !still && !here} />
        <span className="car-flash" aria-hidden="true" />
        {show && room.w > 0 && <ArrivalTitle key={show.id} show={show} prefs={shown} skin={skin} room={room} t={it} onDone={() => setShow(null)} />}
      </div>
      <div className="car-set">
        <Group label={t('Thème')}>
          {THEMES.map((x) => (
            <Pick key={x.id} on={skin === x.id} onClick={() => set({ theme: x.id })}>
              {it(x.name)}
            </Pick>
          ))}
        </Group>
        <Group label={t('Entrée du titre')}>
          <Pick on={entry === 'approach'} onClick={() => set({ entry: 'approach' })}>
            {t('Approche')}
          </Pick>
          <Pick on={entry === 'cut'} onClick={() => set({ entry: 'cut' })}>
            {t('Net')}
          </Pick>
        </Group>
        <Group label={t('Position à l’écran')}>
          {ARRIVAL_AT.map((at) => (
            <Pick key={at} on={prefs.at === at} onClick={() => set({ at })}>
              {t(AT_NAME[at])}
            </Pick>
          ))}
        </Group>
        <Group label={t('Couleur')}>
          {ARRIVAL_COLORS.map((color) => (
            <Pick key={color} on={prefs.color === color} onClick={() => set({ color })} label={t(COLOR_NAME[color])}>
              <span className={`car-ink car-ink--${color}`} aria-hidden="true" />
            </Pick>
          ))}
        </Group>
        <Group label={t('Options')}>
          <Pick on={prefs.names} onClick={() => set({ names: !prefs.names })}>
            {t('Noms des services')}
          </Pick>
        </Group>
        {!still && (
          <button type="button" className="btn btn--ghost car-again" onClick={again}>
            <Icon name="i-play" size={16} /> {t('Revoir l’arrivée')}
          </button>
        )}
      </div>
    </div>
  )
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="car-group" role="group" aria-label={label}>
      <span className="car-label">{label}</span>
      <div className="car-picks">{children}</div>
    </div>
  )
}

function Pick({ on, onClick, label, children }: { on: boolean; onClick: () => void; label?: string; children: ReactNode }) {
  return (
    <button type="button" className="car-pick" aria-pressed={on} aria-label={label} title={label} onClick={onClick}>
      {children}
    </button>
  )
}

const STARS = Array.from({ length: 190 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin((i + 1) * n) * 43758.5453
    return x - Math.floor(x)
  }
  return { a: r(12.9898) * Math.PI * 2, d: 0.05 + r(78.233) * 0.95, z: r(37.719), b: 0.3 + r(93.989) * 0.7 }
})

// the stars of a jump, drawn only while it lasts
function Streaks({ on }: { on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const node = ref.current
    const g = node?.getContext('2d')
    if (!on || !node || !g) return
    const dpr = Math.min(2, devicePixelRatio || 1)
    const w = (node.width = node.clientWidth * dpr)
    const h = (node.height = node.clientHeight * dpr)
    const started = performance.now()
    let raf = 0
    const draw = (now: number) => {
      const s = (now - started) / 1000
      g.clearRect(0, 0, w, h)
      for (const star of STARS) {
        const p = (star.d + s * (0.25 + star.z * 0.9)) % 1
        const r = p * p * w * 0.72
        const len = r * 0.4 * (0.4 + star.z) * Math.min(1, s * 1.6) + dpr
        const [x, y] = [Math.cos(star.a), Math.sin(star.a)]
        g.strokeStyle = `rgba(${Math.round(190 + star.z * 60)}, 222, 255, ${star.b * 0.85})`
        g.lineWidth = Math.max(0.8, h / 640) * (1 + star.z)
        g.beginPath()
        g.moveTo(w / 2 + x * r, h * 0.44 + y * r)
        g.lineTo(w / 2 + x * (r + len), h * 0.44 + y * (r + len))
        g.stroke()
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [on])
  return <canvas ref={ref} className="car-streaks" aria-hidden="true" />
}
