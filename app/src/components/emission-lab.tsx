'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { RADARS, SIG, detectKm, type SigKey, type SigShip } from '@/lib/guides/emissions'
import { MoreLink } from './link'
import { shipUrlSlug } from '@/lib/ships/url'
import { useT } from '@/i18n/client'
import { intlLocale, msg } from '@/i18n/runtime'
import '@/styles/emission-lab.css'

type Power = 'off' | 'low' | 'normal'

interface Setup {
  power: Power
  shields: boolean
  weapons: boolean
  quantum: boolean
  heat: boolean
  stealth: boolean
  // active pings from someone nearby, the only way the cross-section shows since 4.7
  ping: boolean
}

const START: Setup = {
  power: 'normal',
  shields: true,
  weapons: true,
  quantum: false,
  heat: false,
  stealth: false,
  ping: false,
}

// km from you, height above your plane
const CONTACTS = [
  { id: 'a', label: msg('Pirate'), d: 3, a: 5.5, h: 0.6 },
  { id: 'b', label: msg('Chasseur de primes'), d: 7, a: 2.4, h: -1.2 },
  { id: 'c', label: msg('Patrouille'), d: 12, a: 0.9, h: 2.2 },
  { id: 'd', label: msg('Cargo'), d: 17, a: 3.9, h: -0.8 },
  { id: 'e', label: msg('Frégate'), d: 24, a: 4.8, h: 3.5 },
]

// A teaching model built on the Gladius breakdown of the game files: in SCM the power plant makes
// ~61 % of the EM, the shield ~13 %; the quantum drive, once on, roughly doubles the total.
// Stealth parts emit 2.5 to 3 times less (power plant, quantum drive, coolers).
function emissionOf(s: SigShip, u: Setup) {
  let em = s.em
  let ir = s.ir
  if (u.power === 'off') {
    em *= 0.03
    ir *= 0.1
  } else {
    if (u.power === 'low') em -= s.em * 0.61 * 0.3
    if (!u.shields) em -= s.em * 0.13
    if (!u.weapons) em -= s.em * 0.06
    if (u.quantum) em += s.emQd - s.em
    if (u.power === 'low') ir *= 0.85
    if (u.heat) ir *= 1.3
  }
  if (u.stealth) {
    em *= 0.42
    ir *= 0.35
  }
  return {
    em: Math.max(0, em) * s.armor,
    ir: ir * s.armor,
    cs: s.cs * s.armor,
  }
}

const fr = (n: number, d = 0) =>
  n.toLocaleString(intlLocale(), {
    maximumFractionDigits: d,
    minimumFractionDigits: d,
  })

function Toggle({ on, onClick, label, kbd, disabled }: { on: boolean; onClick: () => void; label: string; kbd?: string; disabled?: boolean }) {
  return (
    <button type="button" className={`emi-toggle${on ? ' is-on' : ''}`} aria-pressed={on} onClick={onClick} disabled={disabled}>
      <span className="emi-toggle-dot" aria-hidden="true" />
      {label}
      {kbd ? <kbd>{kbd}</kbd> : null}
    </button>
  )
}

export function EmissionLab({ ships, start = 'drak-cutlass-black' }: { ships: SigShip[]; start?: string }) {
  const t = useT()
  const [slug, setSlug] = useState(ships.find((s) => s.slug === start)?.slug ?? ships[0]?.slug)
  const [query, setQuery] = useState('')
  const [u, setU] = useState<Setup>(START)
  const [radar, setRadar] = useState(RADARS[1])
  const ship = ships.find((s) => s.slug === slug) ?? ships[0]
  const target = useMemo(() => emissionOf(ship, u), [ship, u])

  // EM jumps at once, IR drifts toward its target with the heat
  const [live, setLive] = useState(target)
  const liveRef = useRef(live)
  const targetRef = useRef(target)
  targetRef.current = target

  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 640, h: 440 })
  const view = useRef({ yaw: 0.6, pitch: 0.55, zoom: 1, spin: true })
  const drag = useRef<{
    x: number
    y: number
    yaw: number
    pitch: number
  } | null>(null)
  const [, redraw] = useState(0)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width)
      setSize({ w, h: Math.round(Math.min(600, Math.max(340, w * 0.8))) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) view.current.spin = false
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const t = targetRef.current
      const l = liveRef.current
      // the heat climbs in ~4 s and bleeds out in ~9 s, EM settles in a blink
      const k = (tau: number) => (still ? 1 : 1 - Math.exp(-dt / tau))
      const next = {
        em: l.em + (t.em - l.em) * k(0.25),
        ir: l.ir + (t.ir - l.ir) * k(t.ir > l.ir ? 4 : 9),
        cs: l.cs + (t.cs - l.cs) * k(0.25),
      }
      liveRef.current = next
      setLive(next)
      if (view.current.spin && !drag.current) view.current.yaw += dt * 0.08
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const ranges = {
    em: detectKm(live.em, radar.em),
    ir: detectKm(live.ir, radar.ir),
    cs: u.ping ? detectKm(live.cs, radar.cs) : 0,
  }
  const reach = Math.max(ranges.em, ranges.ir, ranges.cs)
  const loudest = (Object.keys(ranges) as SigKey[]).reduce((a, b) => (ranges[b] > ranges[a] ? b : a))

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = size.w * dpr
    c.height = size.h * dpr
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size.w, size.h)
    const { yaw, pitch, zoom } = view.current
    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    const sp = Math.sin(pitch)
    const cp = Math.cos(pitch)
    // the scene grows with the largest bubble, rings at a round step
    const world = Math.max(25, reach * 1.08)
    const step = world > 80 ? 20 : world > 40 ? 10 : 5
    const s = (Math.min(size.w, size.h) / 2 / (world + 1)) * zoom
    const cx = size.w / 2
    const cy = size.h / 2 + 10
    const P = (x: number, y: number, z: number) => {
      const rx = x * cos - y * sin
      const ry = x * sin + y * cos
      return {
        sx: cx + rx * s,
        sy: cy + (ry * sp - z * cp) * s,
        d: ry * cp + z * sp,
      }
    }

    // rings every 5 km
    ctx.lineWidth = 1
    for (let r = step; r <= world; r += step) {
      ctx.beginPath()
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2
        const p = P(Math.cos(a) * r, Math.sin(a) * r, 0)
        if (i) ctx.lineTo(p.sx, p.sy)
        else ctx.moveTo(p.sx, p.sy)
      }
      ctx.strokeStyle = 'rgba(140, 180, 220, 0.16)'
      ctx.stroke()
      const lab = P(r, 0, 0)
      ctx.fillStyle = 'rgba(180, 194, 210, 0.7)'
      ctx.font = '500 11px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`${r} km`, lab.sx, lab.sy + 14)
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const p0 = P(0, 0, 0)
      const p1 = P(Math.cos(a) * world, Math.sin(a) * world, 0)
      ctx.beginPath()
      ctx.moveTo(p0.sx, p0.sy)
      ctx.lineTo(p1.sx, p1.sy)
      ctx.strokeStyle = 'rgba(140, 180, 220, 0.08)'
      ctx.stroke()
    }

    // largest bubble behind; a sphere seen from afar is a disc, its equator an ellipse
    const order = (['em', 'ir', 'cs'] as SigKey[]).filter((k) => ranges[k] > 0).sort((a, b) => ranges[b] - ranges[a])
    const o = P(0, 0, 0)
    for (const k of order) {
      const r = ranges[k]
      const col = SIG[k].color
      const g = ctx.createRadialGradient(o.sx, o.sy, r * s * 0.2, o.sx, o.sy, r * s)
      g.addColorStop(0, `${col}05`)
      g.addColorStop(1, `${col}2e`)
      ctx.beginPath()
      ctx.arc(o.sx, o.sy, r * s, 0, Math.PI * 2)
      ctx.fillStyle = g
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = `${col}cc`
      ctx.stroke()
      ctx.beginPath()
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2
        const p = P(Math.cos(a) * r, Math.sin(a) * r, 0)
        if (i) ctx.lineTo(p.sx, p.sy)
        else ctx.moveTo(p.sx, p.sy)
      }
      ctx.setLineDash([4, 5])
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.setLineDash([])
    }

    // far contacts first; a stem down to the plane shows the height
    const pts = CONTACTS.map((m) => {
      const x = Math.cos(m.a) * m.d
      const y = Math.sin(m.a) * m.d
      const dist = Math.hypot(m.d, m.h)
      return {
        m,
        foot: P(x, y, 0),
        head: P(x, y, m.h),
        seen: dist <= reach,
        dist,
      }
    }).sort((a, b) => a.head.d - b.head.d)
    for (const { m, foot, head, seen } of pts) {
      ctx.beginPath()
      ctx.moveTo(foot.sx, foot.sy)
      ctx.lineTo(head.sx, head.sy)
      ctx.strokeStyle = 'rgba(180, 194, 210, 0.45)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(foot.sx, foot.sy, 2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(180, 194, 210, 0.5)'
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(head.sx, head.sy - 7)
      ctx.lineTo(head.sx + 6, head.sy + 5)
      ctx.lineTo(head.sx - 6, head.sy + 5)
      ctx.closePath()
      ctx.fillStyle = seen ? '#f87171' : '#0f1722'
      ctx.strokeStyle = seen ? '#fecaca' : 'rgba(180, 194, 210, 0.8)'
      ctx.lineWidth = 1.5
      ctx.fill()
      ctx.stroke()
      ctx.font = '600 11.5px system-ui, sans-serif'
      // labels point away from the centre so the close ones do not pile up on you
      const left = head.sx < cx
      ctx.textAlign = left ? 'right' : 'left'
      const tx = head.sx + (left ? -9 : 9)
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(5, 7, 12, 0.9)'
      const txt = seen ? t('{who} · te voit', { who: t(m.label) }) : t(m.label)
      ctx.strokeText(txt, tx, head.sy + 3)
      ctx.fillStyle = seen ? '#fecaca' : '#b4c2d2'
      ctx.fillText(txt, tx, head.sy + 3)
    }

    // you
    ctx.beginPath()
    ctx.arc(o.sx, o.sy, 6, 0, Math.PI * 2)
    ctx.fillStyle = '#eef4fb'
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#05070c'
    ctx.stroke()
    ctx.font = '700 12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.lineWidth = 4
    ctx.strokeText(t('Toi'), o.sx, o.sy - 12)
    ctx.fillStyle = '#eef4fb'
    ctx.fillText(t('Toi'), o.sx, o.sy - 12)
  })

  const onDown = (e: React.PointerEvent) => {
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: view.current.yaw,
      pitch: view.current.pitch,
    }
    view.current.spin = false
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    view.current.yaw = d.yaw + (e.clientX - d.x) * 0.008
    view.current.pitch = Math.max(0.12, Math.min(Math.PI / 2, d.pitch + (e.clientY - d.y) * 0.006))
    redraw((n) => n + 1)
  }
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      view.current.zoom = Math.max(0.6, Math.min(2.6, view.current.zoom * (e.deltaY < 0 ? 1.1 : 0.9)))
    }
    c.addEventListener('wheel', onWheel, { passive: false })
    return () => c.removeEventListener('wheel', onWheel)
  }, [])

  const set = (p: Partial<Setup>) => setU((x) => ({ ...x, ...p }))
  const seen = CONTACTS.filter((m) => Math.hypot(m.d, m.h) <= reach)
  const pick = (name: string) => {
    setQuery(name)
    const hit = ships.find((s) => s.name.toLowerCase() === name.toLowerCase())
    if (hit) setSlug(hit.slug)
  }
  const off = u.power === 'off'

  return (
    <div className="emi-lab">
      <div className="emi-lab-stage" ref={wrap}>
        <canvas
          ref={canvas}
          style={{ width: size.w, height: size.h }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          role="img"
          aria-label={t('Bulles de détection autour de {ship} : EM {em} km, IR {ir} km, section radar {cs} km. {n} contact(s) sur {total} te détectent.', {
            ship: ship.name,
            em: fr(ranges.em, 1),
            ir: fr(ranges.ir, 1),
            cs: fr(ranges.cs, 1),
            n: seen.length,
            total: CONTACTS.length,
          })}
        />
        <div className="emi-lab-hud" aria-live="polite">
          <b>
            {seen.length
              ? t('{n} / {total} te voient', {
                  n: seen.length,
                  total: CONTACTS.length,
                })
              : t('Personne ne te voit')}
          </b>
          <span>
            {t('Portée trahie par :')} <i className="emi-swatch" style={{ '--sig': SIG[loudest].color }} /> {t(SIG[loudest].name)}
          </span>
        </div>
        <p className="z3d-hint">{t('Glisse pour tourner · molette pour zoomer')}</p>
      </div>

      <div className="emi-lab-side">
        <label className="emi-mine">
          <span>{t('Vaisseau')}</span>
          <input list="emi-lab-ships" value={query} placeholder={ship.name} onChange={(e) => pick(e.target.value)} />
          <datalist id="emi-lab-ships">
            {ships.map((s) => (
              <option key={s.slug} value={s.name} />
            ))}
          </datalist>
        </label>
        <MoreLink href={`/ships/${shipUrlSlug(ship.slug)}`}>{t('Fiche du vaisseau')}</MoreLink>

        <div className="emi-gauges">
          {(['em', 'ir', 'cs'] as SigKey[]).map((k) => (
            <div key={k} className="emi-gauge" style={{ '--sig': SIG[k].color }}>
              <span className="emi-gauge-head">
                <i className="emi-swatch" /> {SIG[k].label} <small>{t(SIG[k].name)}</small>
              </span>
              <span className="emi-gauge-track">
                <i
                  style={{
                    width: `${Math.min(100, (live[k] / ((k === 'em' ? ship.emQd : k === 'ir' ? ship.ir * 1.3 : ship.cs) * ship.armor)) * 100)}%`,
                  }}
                />
              </span>
              <span className="emi-gauge-v">
                <b>{fr(live[k])}</b> · {k === 'cs' && !u.ping ? t('invisible au radar passif') : t('vu à {n} km', { n: fr(ranges[k], 1) })}
              </span>
            </div>
          ))}
        </div>

        <div className="emi-lab-group">
          <span className="emi-lab-label">{t('Alimentation')}</span>
          <div className="emi-seg">
            {(
              [
                ['off', t('Coupée'), 'U'],
                ['low', t('Réduite'), 'F5-F7'],
                ['normal', t('Normale'), ''],
              ] as const
            ).map(([id, label, kbd]) => (
              <button key={id} type="button" className={u.power === id ? 'is-on' : ''} onClick={() => set({ power: id })} aria-pressed={u.power === id}>
                {label} {kbd ? <kbd>{kbd}</kbd> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="emi-lab-group">
          <span className="emi-lab-label">{t('Systèmes')}</span>
          <div className="emi-toggles">
            <Toggle on={u.shields && !off} disabled={off} onClick={() => set({ shields: !u.shields })} label={t('Boucliers')} kbd="O" />
            <Toggle on={u.weapons && !off} disabled={off} onClick={() => set({ weapons: !u.weapons })} label={t('Armes')} kbd="P" />
            <Toggle on={u.quantum && !off} disabled={off} onClick={() => set({ quantum: !u.quantum })} label={t('Moteur quantique allumé')} kbd="B" />
            <Toggle on={u.heat && !off} disabled={off} onClick={() => set({ heat: !u.heat })} label={t('Tir et boost (chaleur)')} />
            <Toggle on={u.stealth} onClick={() => set({ stealth: !u.stealth })} label={t('Composants furtifs')} />
          </div>
        </div>

        <div className="emi-lab-group">
          <span className="emi-lab-label">{t('Celui qui te cherche')}</span>
          <div className="emi-toggles">
            <Toggle on={u.ping} onClick={() => set({ ping: !u.ping })} label={t('Il pingue (Tab)')} />
          </div>
          <div className="emi-seg emi-seg--wrap">
            {RADARS.map((r) => (
              <button key={r.id} type="button" className={radar.id === r.id ? 'is-on' : ''} onClick={() => setRadar(r)} aria-pressed={radar.id === r.id}>
                {t(r.label)}
              </button>
            ))}
          </div>
        </div>

        <button type="button" className="chip" onClick={() => setU(START)}>
          {t('Réinitialiser')}
        </button>
      </div>
    </div>
  )
}
