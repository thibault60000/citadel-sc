'use client'

import { shareUrl, siteName } from '@/i18n/config'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { track } from '@/lib/analytics/client'
import { Icon } from '@/components/icon'
import { StatGlyph } from '@/components/stat-glyph'
import { useT } from '@/i18n/client'
import { currentLang } from '@/i18n/runtime'
import { decoded, loadEngine, warm } from './engine'
import { HoloLoader } from './loader'
import { PaintLoad, PaintPicker } from './paint-picker'
import { openScene } from './scene'
import type { HoloDims, HoloFact, HoloSkinPaint, HoloSkins, Load, Look, Mode, SkinLoad, State } from './types'
import '@/styles/ship-holo.css'

export type { HoloFact, HoloSkins } from './types'

// the ship's RSI holoviewer model: a hero button and a 3D view over the page. The glTF (Draco, a few MB) and three.js
// load only when the view opens. The model has plain colours and no texture, so the materials are ours: painted metal
// with glass canopies, the maker site's hologram, or the site's look (dark gunmetal, fine cyan edges), the default
// ships with a known textured model also show their factory livery and official paints, applied in the browser
// (lib/ships/paint-textures, as the « Armada » does). Dimension lines use the game's figures, not the model's, and
// notes on what the ship carries are pinned around the hull (the model says nothing of where a bed or hold sits)

// phones get a light view: the ship alone in its factory livery (textured model if any, else painted metal),
// no look or plan to pick, no notes or dimension lines, just a name and a close button
const isPhone = () => window.matchMedia('(max-width: 640px), (max-height: 500px)').matches

// the open view in the address, so a shared link opens the ship page on the 3D or the plan
const HASH: Record<Mode, string> = { '3d': '#3d-view', plan: '#plan' }
// the 3D view's anchor before the addresses went English
const OLD_3D = '#vue-3d'
const viewUrl = (m: Mode) => `${location.origin}${location.pathname}${location.search}${HASH[m]}`

export function ShipHolo({
  src,
  name,
  maker,
  role,
  dims,
  facts = [],
  skins = null,
}: {
  src: string
  name: string
  maker?: string | null
  role?: string | null
  dims?: HoloDims | null
  facts?: HoloFact[]
  skins?: HoloSkins | null
}) {
  const t = useT()
  const [open, setOpenState] = useState(false)
  const [lite, setLite] = useState(false)
  const liteRef = useRef(lite)
  liteRef.current = lite
  // the light view is chosen as the view opens, and stays until it closes
  const setOpen = (on: boolean) => {
    if (on) {
      const phone = isPhone()
      liteRef.current = phone
      setLite(phone)
      if (phone) {
        setMode('3d')
        setLook('hull')
      }
    }
    setOpenState(on)
  }
  const [mode, setMode] = useState<Mode>('3d')
  const modeRef = useRef(mode)
  modeRef.current = mode
  // the plan (an SVG string), drawn on demand once per opening, and its state
  const [plan, setPlan] = useState<string | null>(null)
  const [planState, setPlanState] = useState<'idle' | 'drawing' | 'error'>('idle')
  // the dimension labels, measured on the model once it is in
  const [dimText, setDimText] = useState<string[]>([])
  const [shared, setShared] = useState(false)
  const [look, setLook] = useState<Look>('citadelle')
  // paint in the « Peinture » look; null for the factory livery
  const [paint, setPaint] = useState<string | null>(null)
  const [skinLoad, setSkinLoad] = useState<SkinLoad>({ state: 'idle' })
  // set by the scene once built: shows the textured model with a paint (null for the factory livery) or the plain
  // one, and preloads the textured model (the pointer is on « Peinture »)
  const skin = useRef<((want: { paint: HoloSkinPaint | null } | null) => void) | null>(null)
  const prepareSkin = useRef<(() => void) | null>(null)
  const [state, setState] = useState<State>('loading')
  const [load, setLoad] = useState<Load>({ step: 0, loaded: 0, total: 0 })
  const [attempt, setAttempt] = useState(0)
  const [showDims, setShowDims] = useState(true)
  const [showNotes, setShowNotes] = useState(true)
  const stage = useRef<HTMLDivElement>(null)
  // set by the scene once built: swaps the materials, shows the dimension lines, without reloading the model
  const apply = useRef<((l: Look) => void) | null>(null)
  const dimsGroup = useRef<{ visible: boolean } | null>(null)
  const lookRef = useRef(look)
  lookRef.current = look
  const showDimsRef = useRef(showDims)
  showDimsRef.current = showDims
  // overlay the scene moves every frame (notes, leader lines and dots, dimension labels)
  const notes = useRef<(HTMLDivElement | null)[]>([])
  const leads = useRef<(SVGLineElement | null)[]>([])
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const dimLabels = useRef<(HTMLSpanElement | null)[]>([])

  // #3d-view or #plan opens that view (on arrival or when the address changes), and the address follows the view
  // while open, the bare page once closed (replace, so the back button stays on the page)
  useEffect(() => {
    const read = () => {
      const m = location.hash === OLD_3D ? '3d' : (Object.keys(HASH) as Mode[]).find((k) => HASH[k] === location.hash)
      if (!m) return
      setMode(m)
      setOpen(true)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  useEffect(() => {
    const ours = Object.values(HASH).includes(location.hash) || location.hash === OLD_3D
    if (open && location.hash !== HASH[mode]) history.replaceState(history.state, '', viewUrl(mode))
    if (!open && ours) history.replaceState(history.state, '', `${location.pathname}${location.search}`)
  }, [open, mode])

  const share = async () => {
    const url = shareUrl(viewUrl(mode))
    try {
      if (navigator.share)
        await navigator.share({ title: `${mode === 'plan' ? t('{name} en plan', { name }) : t('{name} en 3D', { name })} · ${siteName(currentLang())}`, url })
      else {
        await navigator.clipboard.writeText(url)
        setShared(true)
        setTimeout(() => setShared(false), 2000)
      }
    } catch {
      // share sheet dismissed, or no clipboard: nothing to do
    }
  }

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', key)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', key)
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open || !stage.current) return
    const host = stage.current
    setState('loading')
    setLoad({ step: 0, loaded: 0, total: 0 })
    return openScene({
      host,
      src,
      skins,
      dims,
      facts,
      liteRef,
      modeRef,
      lookRef,
      showDimsRef,
      apply,
      skin,
      prepareSkin,
      dimsGroup,
      notes,
      leads,
      dots,
      dimLabels,
      setState,
      setLoad,
      setDimText,
      setSkinLoad,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- skins, dims and facts come with the page, they never change while the view is open
  }, [open, src, attempt])

  useEffect(() => {
    if (open) track('ship_3d_opened', { ship: name, mode })
  }, [open, mode, name])

  useEffect(() => apply.current?.(look), [look])
  // the textured model and its paint, once the scene is ready
  useEffect(() => {
    if (!open || state !== 'ready' || lite) return
    skin.current?.(look === 'paint' && skins ? { paint: skins.paints.find((p) => p.slug === paint) ?? null } : null)
  }, [open, state, look, paint, skins, lite])
  useEffect(() => {
    if (open) return
    setSkinLoad({ state: 'idle' })
  }, [open])
  const pickPaint = (slug: string | null) => {
    setPaint(slug)
    track('ship_paint_tried', { ship: name, paint: slug ?? 'origine' })
  }
  useEffect(() => {
    if (dimsGroup.current) dimsGroup.current.visible = showDims
  }, [showDims])

  // drawn the first time it is asked for in an opening, from the model the view decoded
  useEffect(() => {
    if (!open || mode !== 'plan' || state !== 'ready' || plan) return
    const gltf = decoded.get(src)
    if (!gltf) return
    let stop = false
    setPlanState('drawing')
    ;(async () => {
      try {
        const [[THREE], { drawPlan }] = await Promise.all([loadEngine(), import('@/components/ship-plan')])
        const svg = await drawPlan(THREE, gltf, { name, maker, role, dims }, () => stop)
        if (stop || !svg) return
        setPlan(svg)
        setPlanState('idle')
      } catch {
        if (!stop) setPlanState('error')
      }
    })()
    return () => {
      stop = true
    }
  }, [open, mode, state, plan, src, name, maker, role, dims])
  useEffect(() => {
    if (open) return
    setPlan(null)
    setPlanState('idle')
  }, [open])
  const download = async () => {
    if (!plan) return
    const { savePlan } = await import('@/components/ship-plan')
    await savePlan(
      plan,
      `plan-${name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}.png`,
    )
  }

  return (
    <>
      <button
        type="button"
        className="shp-open"
        onClick={() => setOpen(true)}
        onPointerEnter={() => warm(src)}
        onPointerDown={() => warm(src)}
        onFocus={() => warm(src)}
      >
        <Icon name="i-orbit" size={15} />
        {t('Vue 3D')}
      </button>
      {open
        ? createPortal(
            <div
              className={`shp${lite ? ' is-lite' : ''}`}
              role="dialog"
              aria-modal="true"
              aria-label={t('Vue 3D du {name}', { name })}
              onClick={(e) => e.target === e.currentTarget && setOpen(false)}
            >
              <div className="shp-box">
                {lite ? (
                  <header className="shp-head holo-head">
                    <b>{name}</b>
                    <button type="button" className="shp-close" onClick={() => setOpen(false)} aria-label={t('Fermer')}>
                      ×
                    </button>
                  </header>
                ) : (
                  <header className="shp-head holo-head">
                    <b>{name}</b>
                    <div className="holo-looks holo-modes" role="group" aria-label={t('Vue')}>
                      {(
                        [
                          ['3d', '3D'],
                          ['plan', 'Plan'],
                        ] as const
                      ).map(([m, label]) => (
                        <button key={m} type="button" className={mode === m ? 'is-on' : undefined} aria-pressed={mode === m} onClick={() => setMode(m)}>
                          {t(label)}
                        </button>
                      ))}
                    </div>
                    {mode === '3d' ? (
                      <div className="holo-looks" role="group" aria-label={t('Rendu')}>
                        {(
                          [['hull', 'Coque'], ['holo', 'Hologramme'], ['citadelle', 'Citadelle'], ...(skins ? ([['paint', 'Peinture']] as const) : [])] as const
                        ).map(([l, label]) => (
                          <button
                            key={l}
                            type="button"
                            className={look === l ? 'is-on' : undefined}
                            aria-pressed={look === l}
                            onClick={() => setLook(l)}
                            {...(l === 'paint'
                              ? {
                                  onPointerEnter: () => prepareSkin.current?.(),
                                  onPointerDown: () => prepareSkin.current?.(),
                                  onFocus: () => prepareSkin.current?.(),
                                }
                              : {})}
                          >
                            {l === 'citadelle' ? label : t(label)}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    {mode === '3d' && (dims || facts.length) ? (
                      <div className="holo-looks" role="group" aria-label={t('Afficher')}>
                        {dims ? (
                          <button type="button" className={showDims ? 'is-on' : undefined} aria-pressed={showDims} onClick={() => setShowDims((x) => !x)}>
                            {t('Cotes')}
                          </button>
                        ) : null}
                        {facts.length ? (
                          <button type="button" className={showNotes ? 'is-on' : undefined} aria-pressed={showNotes} onClick={() => setShowNotes((x) => !x)}>
                            {t('Repères')}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                    {mode === 'plan' && plan ? (
                      <button type="button" className="holo-share holo-save" onClick={download}>
                        <Icon name="i-download" size={14} />
                        {t('Télécharger')}
                      </button>
                    ) : null}
                    <button type="button" className={`holo-share${shared ? ' is-done' : ''}`} onClick={share}>
                      <Icon name={shared ? 'i-check' : 'i-ext'} size={14} />
                      {shared ? t('Lien copié') : t('Partager')}
                    </button>
                    <button type="button" className="shp-close" onClick={() => setOpen(false)} aria-label={t('Fermer')}>
                      ×
                    </button>
                  </header>
                )}
                <div
                  ref={stage}
                  className={`shp-stage holo-stage${state === 'ready' ? ' is-ready' : ''}${mode === '3d' && look === 'paint' && skins ? ' has-skins' : ''}`}
                >
                  {state === 'loading' ? <HoloLoader load={load} /> : null}
                  {state === 'error' ? (
                    <div className="holo-state holo-load" role="alert">
                      <p className="holo-load-step">{t('Liaison perdue')}</p>
                      <p className="holo-load-note">{t('La maquette ne répond pas.')}</p>
                      <button type="button" className="holo-retry" onClick={() => setAttempt((x) => x + 1)}>
                        {t('Réessayer')}
                      </button>
                    </div>
                  ) : null}
                  {mode === 'plan' && state === 'ready' ? (
                    plan ? (
                      <div className="holo-plan" dangerouslySetInnerHTML={{ __html: plan }} />
                    ) : (
                      <div className="holo-state holo-load" role="status">
                        <p className="holo-load-step">{planState === 'error' ? t('Tracé impossible') : t('Tracé du plan')}</p>
                        <p className="holo-load-note">
                          {planState === 'error' ? t('Le plan n’a pas pu être dessiné.') : t('Vues de dessus, de profil et de face')}
                        </p>
                      </div>
                    )
                  ) : null}
                  {mode === '3d' && look === 'paint' && skins && state === 'ready' && !lite && skinLoad.state !== 'idle' ? (
                    <PaintLoad skinLoad={skinLoad} />
                  ) : null}
                  {mode === '3d' && showDims && !lite
                    ? dimText.map((d, i) => (
                        <span key={d} ref={(el) => void (dimLabels.current[i] = el)} className="holo-dim">
                          {d}
                        </span>
                      ))
                    : null}
                  {mode === '3d' && showNotes && facts.length && !lite ? (
                    <>
                      <svg className="holo-leads" aria-hidden="true">
                        {facts.map((f, i) => (
                          <g key={f.label} style={{ color: `var(--${f.tone})` }}>
                            <line ref={(el) => void (leads.current[i] = el)} stroke="currentColor" strokeWidth="1" />
                            <circle ref={(el) => void (dots.current[i] = el)} r="3" fill="currentColor" />
                          </g>
                        ))}
                      </svg>
                      {facts.map((f, i) => (
                        <div key={f.label} ref={(el) => void (notes.current[i] = el)} className="holo-note" style={{ '--tone': `var(--${f.tone})` }}>
                          <span className="holo-note-icon">
                            <StatGlyph name={f.icon} size={15} />
                          </span>
                          <span className="holo-note-text">
                            <small>{f.label}</small>
                            <b>{f.value}</b>
                            {f.sub ? <em>{f.sub}</em> : null}
                          </span>
                        </div>
                      ))}
                    </>
                  ) : null}
                </div>
                {mode === '3d' && look === 'paint' && skins && state === 'ready' && !lite ? (
                  <PaintPicker skins={skins} paint={paint} onPick={pickPaint} />
                ) : null}
                {lite ? (
                  <p className="shp-credit">
                    <span>{t('Glisse pour tourner, pince pour zoomer')}</span>
                  </p>
                ) : (
                  <p className="shp-credit">
                    <span>
                      {mode === 'plan'
                        ? t('Dessus et profil à la même échelle · traits mesurés sur la maquette, cotes du jeu dans le cartouche')
                        : t('Glisser pour tourner, molette ou pincer pour zoomer · repères placés autour de la coque, pas à leur place à bord')}
                    </span>
                    <span>
                      {mode === 'plan'
                        ? t('Arêtes de la maquette, pas un plan du constructeur')
                        : look === 'paint'
                          ? t('Peintures du jeu, rendues par ton navigateur · cotes mesurées sur la maquette')
                          : t('Matériaux recréés, pas ceux du jeu · cotes mesurées sur la maquette')}
                    </span>
                  </p>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
