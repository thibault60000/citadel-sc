'use client'

// the site's showcase of the app's cockpit: real widgets and live screens fed by the demo scenario,
// playing only while visible on screen. Curated for /companion so the best widgets shine without bloat.
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Item } from 'citadelle-app/core/components/cockpit/Item'
import { ScreenView, fitIn } from 'citadelle-app/core/components/cockpit/ScreenView'
import { fmt } from 'citadelle-app/core/components/cockpit/format'
import { pageScene } from 'citadelle-app/core/components/cockpit/phone-pages'
import { THEMES, themeOf } from 'citadelle-app/core/components/cockpit/themes'
import { GlyphSprite } from 'citadelle-app/core/components/cockpit/glyphs'
import { useActions, useShipKeys } from 'citadelle-app/core/components/cockpit/keys'
import { useSample } from 'citadelle-app/core/components/cockpit/sample'
import { templateFor, type Size, type Template } from 'citadelle-app/core/components/cockpit/scenes'
import { FAMILIES, HEAD, WIDGETS, widget, type WCtx, type WidgetId } from 'citadelle-app/core/components/cockpit/widgets'
import type { DemoOpts } from 'citadelle-app/core/components/cockpit/demo'
import type { Host } from 'citadelle-app/core/components/cockpit/widgets/types'
import { useLang, useT } from '@/i18n/client'
import { useInstrumentT } from './instrument-text'
import { LANG_INFO } from '@/i18n/config'
import type { Placed, Skin } from 'citadelle-app/core/lib/board'
import { DEMO_NAMES } from 'citadelle-app/core/lib/gear'
import { demoParty } from 'citadelle-app/core/lib/party'
import type { DesktopShip } from 'citadelle-app/core/lib/pack'
import type { PhoneKind } from 'citadelle-app/core/lib/phone'
import { innerOf, lookFor, type Screen, type ScreenKind } from 'citadelle-app/core/lib/scene'

import '@/styles/cockpit-fonts.css'
import 'citadelle-app/core/styles/cockpit/index.css'
import '@/styles/companion-cockpit.css'

const HOST: Host = {
  useShipKeys: (tel, commands, list) => useShipKeys(tel, commands, false, list),
  useActions: (tel, commands) => useActions(tel, commands, false),
  external: false,
  shipBytes: async (_cls, path) => {
    if (!path) return null
    const r = await fetch(path)
    return r.ok ? r.arrayBuffer() : null
  },
  bodyUrl: '/cockpit/body.glb',
  pressKey: async (action) => ({ ok: true, message: `Démo : ${action}` }),
  sendShowLocation: async () => ({ ok: true, message: 'Position relevée (démo)' }),
}

const DEMO_MODEL = '/cockpit/titan.glb'
const DEMO_CYCLONE = '/cockpit/cyclone.glb'

const Ctx = createContext<WCtx | null>(null)
const noop = () => undefined

function useSeen<T extends HTMLElement>(eager = false) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(eager)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: '160px' })
    io.observe(node)
    return () => io.disconnect()
  }, [])
  return [ref, seen] as const
}

export function useRoom<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [room, setRoom] = useState<Size>({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const on = () => setRoom({ w: node.clientWidth, h: node.clientHeight })
    on()
    const ro = new ResizeObserver(on)
    ro.observe(node)
    return () => ro.disconnect()
  }, [])
  return [ref, room] as const
}

export function Cockpit({
  ship,
  t0 = 0,
  demo,
  eager = false,
  className = '',
  children,
}: {
  ship: DesktopShip | null
  t0?: number
  demo?: DemoOpts
  eager?: boolean
  className?: string
  children: ReactNode
}) {
  const [ref, seen] = useSeen<HTMLDivElement>(eager)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const tel = useSample(t0, !seen, demo)
  const t = useInstrumentT()
  const lang = useLang()
  const keys = useShipKeys(tel, true, false)
  const f = useMemo(() => fmt(lang), [lang])
  const bundle = useMemo(() => {
    const ships: DesktopShip[] = [
      ...(ship ? [{ ...ship, holo: DEMO_MODEL }] : []),
      {
        cls: 'TMBL_Cyclone',
        name: 'Cyclone',
        slug: 'cyclone',
        image: null,
        holo: DEMO_CYCLONE,
        role: 'Ground',
        size: 1,
        cargo: 1,
        scm: 36,
      },
    ]
    return { ships, gear: DEMO_NAMES }
  }, [ship])
  const [party] = useState(() => demoParty(Date.now()))
  const c: WCtx = { t, f, loc: LANG_INFO[lang].intl, v: tel.view, bundle, keys, commands: true, tel, party, host: HOST }
  return (
    <div ref={ref} className={`ckp cmc ${className}`}>
      <GlyphSprite />
      <Ctx.Provider value={mounted ? c : null}>{children}</Ctx.Provider>
    </div>
  )
}

const useCockpit = () => useContext(Ctx)

export function Widget({
  id,
  w,
  h,
  skin = 'hud',
  interactive = false,
  text,
  style,
}: {
  id: WidgetId
  w: number
  h: number
  skin?: Skin
  interactive?: boolean
  text?: string
  style?: CSSProperties
}) {
  const c = useCockpit()
  const it: Placed = {
    key: id,
    id,
    x: 0,
    y: 0,
    w: 1,
    h: 1,
    when: 'always',
    ...(text ? { text } : {}),
    ...(id === 'value' ? { gauge: { metric: 'speed', as: 'spark' } } : {}),
  }
  return (
    <div
      className={`cmc-w scn bd-grid bd-grid--${skin}`}
      style={{ width: w, height: h, ...style }}
      aria-hidden={!interactive || undefined}
      inert={!interactive}
    >
      {c && <Item it={it} c={c} edit={false} on={false} dragged={false} style={{ width: w, height: h }} handles={[]} onDown={noop} onKey={noop} />}
    </div>
  )
}

const HOLOS = new Set<string>(['shipHolo', 'bodyHolo'])
interface ScreenProps {
  kind: ScreenKind
  w: number
  h: number
  light?: boolean
  noBody?: boolean
  borderless?: boolean
  template?: Template
  phone?: PhoneKind
  skin?: Skin
  accent?: string | null
  interactive?: boolean
}
function useScreen({
  kind,
  w,
  h,
  light = false,
  noBody = true,
  borderless = false,
  template = kind === 'overlay' ? 'hud' : 'cockpit',
  phone,
  skin,
}: ScreenProps): Screen {
  return useMemo(() => {
    const look = { ...lookFor(kind), ...(borderless ? { borderless: true, margin: 1 } : {}) }
    if (skin && kind !== 'overlay') {
      const [color, color2] = themeOf(skin).ground
      Object.assign(look, { ground: 'gradient', color, color2 })
    }
    const inner = innerOf({ w, h, look })
    const scene = phone ? pageScene({ id: phone, kind: phone }, inner) : templateFor(template, inner)
    if (skin) scene.skin = skin
    if (light) scene.items = scene.items.filter((x) => !HOLOS.has(x.id))
    else if (noBody) scene.items = scene.items.filter((x) => x.id !== 'bodyHolo')
    return { id: `${kind}-${w}x${h}-${template}-${borderless ? 'b' : 'f'}`, kind, monitor: null, w, h, shown: true, look, scene }
  }, [kind, w, h, light, noBody, borderless, template, phone, skin])
}

export function LiveScreen({
  edit = false,
  className = '',
  accent = null,
  interactive = false,
  ...rest
}: ScreenProps & { edit?: boolean; className?: string }) {
  const c = useCockpit()
  const { kind, w, h } = rest
  const screen = useScreen(rest)
  const [ref, room] = useRoom<HTMLDivElement>()
  const k = room.w ? fitIn(screen, room) : 0
  const [sel, setSel] = useState<string | null>(null)
  useEffect(() => {
    if (!edit) return
    let i = 0
    const pick = () => setSel(screen.scene.items[i++ % screen.scene.items.length]?.key ?? null)
    pick()
    const timer = setInterval(pick, 2200)
    return () => clearInterval(timer)
  }, [edit, screen])
  const accentStyle: CSSProperties | undefined = accent ? ({ '--cyan': accent, '--blue': accent, '--mark': accent } as CSSProperties) : undefined
  return (
    <div
      ref={ref}
      className={`cmc-screen cmc-screen--${kind} ${className}`}
      style={{ aspectRatio: `${w} / ${h}`, ...accentStyle }}
      aria-hidden={!interactive || undefined}
      inert={!interactive}
    >
      {c && k > 0 && <ScreenView screen={screen} c={c} k={k} edit={edit ? { grid: true, sel, onSel: noop, onChange: noop, onRemove: noop } : null} />}
    </div>
  )
}

export function OneWidget({ id }: { id: WidgetId }) {
  return (
    <Cockpit ship={null} t0={18} className="cmc-one">
      <Fill id={id} />
    </Cockpit>
  )
}

function Fill({ id }: { id: WidgetId }) {
  const [ref, room] = useRoom<HTMLDivElement>()
  return (
    <div ref={ref} className="cmc-fill">
      {room.w > 0 && <Widget id={id} w={room.w} h={room.h} />}
    </div>
  )
}

// Curated top widgets for the default "Les incontournables" tab (clean, fast, zero filler)
const FEATURED_IDS: WidgetId[] = [
  'mfd',
  'contract',
  'threatBanner',
  'shipWheel',
  'basicsStrip',
  'groundSpeed',
  'groundArmor',
  'groundMining',
  'friends',
  'gear',
  'serverHealth',
  'shieldMap',
]

// Exclude heavy/unneeded 3D webgl clones from the dense widget wall (StarMap & 3D have their own dedicated stage)
const WALL_SKIP = new Set<WidgetId>(['bodyHolo', 'starMap'])

const UNIT = 58
const GAP = 12
const span = (px: number) => Math.max(2, Math.round((px + GAP) / (UNIT + GAP)))

function Tile({ id, i, label, skin }: { id: WidgetId; i: number; label: string; skin: Skin }) {
  const def = widget(id)
  const [ref, room] = useRoom<HTMLElement>()
  return (
    <figure
      ref={ref}
      className="cmc-tile"
      aria-label={label}
      style={{ '--i': i, gridColumn: `span ${span(def.start[0])}`, gridRow: `span ${span(def.start[1] + HEAD)}` }}
    >
      {room.w > 0 && <Widget id={id} w={room.w} h={room.h} skin={skin} />}
    </figure>
  )
}

export function WidgetsTitle() {
  const t = useT()
  return <>{t('{n} widgets, {m} thèmes', { n: WIDGETS.length, m: THEMES.length })}</>
}

export function WidgetWall({ ship = null }: { ship?: DesktopShip | null }) {
  const t = useT()
  const it = useInstrumentT()
  const [family, setFamily] = useState<string>('best')
  const [skin, setSkin] = useState<Skin>('hud')
  const [from, to] = themeOf(skin).ground
  const [ref, seen] = useSeen<HTMLDivElement>()
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (seen) setShown(true)
  }, [seen])
  const list = family === 'best' ? FEATURED_IDS.map((id) => widget(id)) : WIDGETS.filter((x) => x.family === family && !WALL_SKIP.has(x.id))
  const demo = family === 'ground' ? { ground: true } : family === 'person' ? { foot: true } : undefined

  return (
    <div className="cmc-wall">
      <div className="cmc-chips" role="tablist" aria-label={t('Familles de widgets')}>
        {[['best', t('Les incontournables')] as const, ...FAMILIES.map(([id, name]) => [id, it(name)] as const)].map(([id, name]) => (
          <button key={id} type="button" role="tab" aria-selected={family === id} className="cmc-chip" onClick={() => setFamily(id)}>
            {name}
            <span>{id === 'best' ? FEATURED_IDS.length : WIDGETS.filter((x) => x.family === id && !WALL_SKIP.has(x.id)).length}</span>
          </button>
        ))}
      </div>
      <div className="cmc-chips" role="radiogroup" aria-label={t('Thème')}>
        {THEMES.map((x) => (
          <button
            key={x.id}
            type="button"
            role="radio"
            aria-checked={skin === x.id}
            className="cmc-chip cmc-chip--theme"
            title={it(x.hint)}
            onClick={() => setSkin(x.id)}
          >
            <i className={`bd-grid--${x.id}`} aria-hidden="true" />
            {it(x.name)}
          </button>
        ))}
      </div>
      <Cockpit key={family === 'ground' ? 'g' : family === 'person' ? 'f' : 's'} ship={ship} t0={18} demo={demo}>
        <div ref={ref} key={family} className={`cmc-tiles${shown ? ' is-in' : ''}`} style={{ '--from': from, '--to': to }}>
          {list.map((x, i) => (
            <Tile key={x.id} id={x.id} i={i} label={it(x.name)} skin={skin} />
          ))}
        </div>
      </Cockpit>
    </div>
  )
}
