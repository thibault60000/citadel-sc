'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MoreLink } from '@/components/link'
import { Loader } from '@/components/loader'
import { useT } from '@/i18n/client'
import { siteName } from '@/i18n/config'
import { currentLang } from '@/i18n/runtime'
import { fleetStats, roster, type ArmadaShip, type Entry } from '@/lib/armada/entries'
import { canvasMeasure, FONT } from '@/lib/armada/draw'
import { layoutScene, roughMeasure, type Layout, type Measure } from '@/lib/armada/layout'
import { BG_IMAGE, defaultScene, type Scene } from '@/lib/armada/model'
import { decodeScene, type SharedScene } from '@/lib/armada/share'
import { Sprites } from '@/lib/armada/sprites'
import { saveScene, useArmada } from '@/lib/armada/store'
import type { FleetShip } from '@/lib/fleet/model'
import { useFleet } from '@/lib/fleet/store'
import { useHydrated } from '@/lib/local-store'
import { nb, num } from '@/lib/ui'
import { useCanvas } from './canvas'
import { isShip, useSceneEditing } from './editing'
import { VIEW_LABEL } from './labels'
import { ArmadaPanel } from './panel'
import { useRenders } from './renders'
import { ArmadaShare } from './share'
import { ArmadaBar, FrameTools, ShipTools } from './toolbars'
import '@/styles/armada.css'

// one canvas draws both the page and the downloaded picture; ships are cut-out renders from FleetYards

const OWNER_KEY = 'citadelle.fleet.owner'
const STUDIO_KEY = 'lc-armada-studio'
// phones get the simple workshop: the scene and essential settings, no workshop mode or mouse tools
const PHONE = '(max-width: 640px)'
function usePhone() {
  const [phone, setPhone] = useState(false)
  useEffect(() => {
    const q = window.matchMedia(PHONE)
    const on = () => setPhone(q.matches)
    on()
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  return phone
}

export function Armada({ catalog, shared }: { catalog: ArmadaShip[]; shared?: string | null }) {
  const t = useT()
  const ready = useHydrated()
  const fleet = useFleet()
  const armada = useArmada()
  const viewer = Boolean(shared)
  const [guest, setGuest] = useState<SharedScene | 'broken' | null>(null)
  const [guestScene, setGuestScene] = useState<Scene | null>(null)
  const [measure, setMeasure] = useState<{ fn: Measure }>({ fn: roughMeasure })
  // background pictures, each loaded when a scene first shows it
  const [backdrops, setBackdrops] = useState<Map<string, HTMLImageElement>>(new Map())
  const [selected, setSelected] = useState<string[]>([])
  const [hover, setHover] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const [full, setFull] = useState(false)
  // whole window for the scene; on by default on a wide screen, else as the player left it
  const [workshop, setWorkshop] = useState<boolean | null>(null)
  const [panelOpen, setPanelOpen] = useState(true)
  const [, setTick] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const paint = useRef<() => void>(() => {})
  const sprites = useMemo(() => new Sprites(() => paint.current()), [])
  const byShip = useMemo(() => new Map(catalog.map((s) => [s.slug, s])), [catalog])

  // read a linked scene once
  useEffect(() => {
    if (!shared) return
    void decodeScene(shared).then((s) => {
      setGuest(s ?? 'broken')
      setGuestScene(s?.scene ?? null)
    })
  }, [shared])

  // a first visit starts a scene, named after the player if they signed a shared fleet before
  useEffect(() => {
    if (!ready || viewer || armada.scenes.length) return
    let owner = ''
    try {
      owner = localStorage.getItem(OWNER_KEY)?.trim() ?? ''
    } catch {
      // private mode
    }
    saveScene({ ...defaultScene(t('Scène 1')), title: owner ? t('La flotte de {owner}', { owner }) : t('Ma flotte') })
  }, [ready, viewer, armada.scenes.length, t])

  useEffect(() => {
    let kept: string | null = null
    try {
      kept = localStorage.getItem(STUDIO_KEY)
    } catch {
      // private mode
    }
    setWorkshop(kept ? kept === '1' : window.innerWidth >= 1100)
  }, [])
  const phone = usePhone()
  const studio = viewer || (Boolean(workshop) && !phone) || full
  const setStudio = (on: boolean) => {
    setWorkshop(on)
    try {
      localStorage.setItem(STUDIO_KEY, on ? '1' : '0')
    } catch {
      // private mode: holds as long as the page
    }
  }
  // the workshop covers the page, so the page under it must not scroll
  useEffect(() => {
    if (!ready || !studio) return
    document.documentElement.classList.add('arm-lock')
    return () => document.documentElement.classList.remove('arm-lock')
  }, [ready, studio])

  const scene: Scene | null = viewer ? guestScene : (armada.scenes.find((s) => s.id === armada.current) ?? armada.scenes[0] ?? null)
  // the fleet when the scene shows it, plus the ships added to this scene
  const ships: FleetShip[] = useMemo(() => (scene ? roster(viewer ? [] : fleet.ships, scene) : []), [viewer, fleet.ships, scene])
  const extraIds = useMemo(() => new Set(scene?.extra.map((x) => x.id)), [scene?.extra])

  // captions are measured with the display font, so lay out again once it loads
  useEffect(() => {
    let live = true
    void Promise.all([document.fonts.load(`700 30px ${FONT}`), document.fonts.load(`500 20px ${FONT}`), document.fonts.load(`600 20px ${FONT}`)])
      .catch(() => null)
      .then(() => live && setMeasure({ fn: canvasMeasure() }))
    return () => {
      live = false
    }
  }, [])

  const { media, mediaState, painted, built, entries, byId, paintOf, progressText, paintNote, paintFailed, warm } = useRenders({
    ready,
    viewer,
    guest,
    ships,
    scene,
    byShip,
  })
  const layout: Layout | null = useMemo(() => (scene ? layoutScene(entries, scene, measure.fn) : null), [entries, scene, measure])

  const edit = useSceneEditing({ viewer, scene, setGuestScene, layout, measure, byId, extraIds, selected, setSelected })
  const { history, patch, undo, redo, patchShips, addExtra, removeExtra, setPaint, tidy } = edit

  // ---------------------------------------------------------------- drawing --
  const source = useCallback((e: Entry) => e.src, [])
  const stats = useMemo(() => fleetStats(entries), [entries])
  const perspective = layout?.perspective
  const texts = useMemo(
    () => ({
      stats: [nb(stats.ships, 'vaisseau', 'vaisseaux'), nb(stats.makers, 'constructeur', 'constructeurs')].join('  ·  '),
      brand: siteName(currentLang()).toUpperCase(),
      scale: perspective
        ? t('tailles retouchées')
        : scene?.scale === 'soft'
          ? t('échelle adoucie')
          : scene?.scale === 'equal'
            ? t('tailles égales')
            : t('à l’échelle'),
      metres: (n: number) => `${num(n)} m`,
    }),
    [stats, scene?.scale, perspective, t],
  )
  const backdropSrc = scene ? BG_IMAGE[scene.bg] : undefined
  useEffect(() => {
    if (!backdropSrc || backdrops.has(backdropSrc)) return
    const img = new Image()
    img.onload = () => setBackdrops((m) => new Map(m).set(backdropSrc, img))
    img.src = backdropSrc
  }, [backdropSrc, backdrops])
  const backdrop = (backdropSrc && backdrops.get(backdropSrc)) || null
  const input = useMemo(() => (scene && layout ? { scene, layout, entries: byId, backdrop, texts } : null), [scene, layout, byId, backdrop, texts])
  const { canvas, stage, drag, onDown, onMove, onUp, onKey } = useCanvas({
    paint,
    sprites,
    input,
    scene,
    layout,
    viewer,
    measure,
    selected,
    setSelected,
    hover,
    setHover,
    extraIds,
    edit,
    studio,
    panelOpen,
  })

  useEffect(() => {
    const on = () => setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void root.current?.requestFullscreen?.().catch(() => null)
  }

  // ---------------------------------------------------------------- the page --
  if (!ready || workshop === null || (viewer && !guest))
    return (
      <div className={`arm-loading${viewer ? ' arm-loading--cover' : ''}`} aria-busy="true">
        <Loader size="lg" label={viewer ? t('Ouverture de la scène…') : t('Ouverture de ta flotte…')} />
      </div>
    )
  if (guest === 'broken')
    return (
      <p className="panel block muted arm-empty">
        {t('Ce lien d’Armada ne s’ouvre pas : il a sans doute été coupé en route.')} <MoreLink href="/fleet/chart">{t('Mon Armada')}</MoreLink>
      </p>
    )
  if (!scene || !layout) return null

  const hidden = ships.filter((f) => scene.ships[f.id]?.hidden).map((f) => ({ id: f.id, name: f.nickname || byShip.get(f.slug)?.name || f.slug }))
  const missing = built.missing.map((f) => ({ id: f.id, name: byShip.get(f.slug)?.name ?? f.slug }))
  const picked = selected.filter(isShip)
  // frames selected alone get their own tools
  const framed = picked.length ? [] : scene.frames.filter((f) => selected.includes(`f:${f.id}`))
  const h = history.current
  const canUndo = h.id === scene.id && h.past.length > 0
  const canRedo = h.id === scene.id && h.future.length > 0
  // the paint being made now, noted on the stage
  const busy = entries.find((e) => (e.paint || e.holo) && painted.get(paintOf(e)) === 'rendering')
  const owner = guest ? guest.owner : ''

  return (
    <div ref={root} className={`arm${studio ? ' arm--studio' : ''}${viewer ? ' arm--viewer' : ''}${panelOpen ? '' : ' arm--nopanel'}`}>
      <ArmadaBar
        scene={scene}
        scenes={armada.scenes}
        viewer={viewer}
        studio={studio}
        phone={phone}
        full={full}
        owner={owner}
        ships={ships}
        entries={entries}
        canUndo={canUndo}
        canRedo={canRedo}
        undo={() => (undo(), setTick((n) => n + 1))}
        redo={() => (redo(), setTick((n) => n + 1))}
        panelOpen={panelOpen}
        setPanelOpen={setPanelOpen}
        setStudio={setStudio}
        toggleFull={toggleFull}
        setSharing={setSharing}
        setSelected={setSelected}
        patch={patch}
      />

      <div className="arm-body">
        <div className="arm-stage-wrap">
          <div className="arm-fit" style={{ '--arm-ratio': layout.W / layout.H }}>
            <div ref={stage} className={`arm-stage${scene.bg === 'clear' ? ' is-clear' : ''}`} style={{ aspectRatio: `${layout.W} / ${layout.H}` }}>
              <canvas
                ref={canvas}
                tabIndex={viewer ? -1 : 0}
                role="img"
                aria-label={t('{n} de ta flotte, vus : {view}', { n: nb(stats.ships, 'vaisseau', 'vaisseaux'), view: t(VIEW_LABEL[scene.view]) })}
                className={hover || drag.current ? 'is-over' : ''}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onPointerLeave={() => !drag.current && setHover(null)}
                onKeyDown={onKey}
              />
              {!ships.length ? (
                <p className="arm-stage-empty">
                  {t('Ta scène est vide.')}
                  <br />
                  {t('Ajoute des vaisseaux depuis l’onglet Vaisseaux.')}
                </p>
              ) : mediaState === 'loading' ? (
                <div className="arm-stage-note">
                  <Loader size="sm" label={t('Chargement des vaisseaux…')} />
                </div>
              ) : null}
              {mediaState === 'error' ? (
                <p className="arm-stage-note arm-warn">{t('Les rendus des vaisseaux n’ont pas pu être chargés. Recharge la page.')}</p>
              ) : null}
              {busy ? (
                <div className="arm-stage-note">
                  <Loader
                    size="sm"
                    label={
                      busy.paint
                        ? t('Peinture de {name} : {step}', { name: busy.name, step: progressText(paintOf(busy)) ?? '' })
                        : t('Maquette de {name} : {step}', { name: busy.name, step: progressText(paintOf(busy)) ?? '' })
                    }
                  />
                </div>
              ) : null}
            </div>
          </div>

          {!viewer && picked.length ? <ShipTools scene={scene} picked={picked} byId={byId} extraIds={extraIds} phone={phone} edit={edit} /> : null}
          {!viewer && framed.length ? <FrameTools scene={scene} framed={framed} edit={edit} setSelected={setSelected} /> : null}
          {!viewer && !picked.length && !framed.length && ships.length ? (
            <p className="arm-tip muted">
              {phone
                ? t('Touche un vaisseau pour le régler, puis fais-le glisser pour le déplacer.')
                : scene.arrange === 'free'
                  ? t('Clique un vaisseau pour le sélectionner, fais-le glisser pour le déplacer. Maj pour en choisir plusieurs, les flèches pour ajuster.')
                  : t('Clique un vaisseau pour le régler, fais-le glisser pour composer ta propre scène.')}
            </p>
          ) : null}
        </div>

        {viewer || !panelOpen ? null : (
          <ArmadaPanel
            scene={scene}
            patch={patch}
            entries={entries}
            hidden={hidden}
            missing={missing}
            media={media}
            selected={picked}
            select={setSelected}
            patchShips={patchShips}
            setPaint={setPaint}
            tidy={tidy}
            paintNote={paintNote}
            paintFailed={paintFailed}
            warm={warm}
            catalog={catalog}
            extraIds={extraIds}
            addExtra={addExtra}
            removeExtra={removeExtra}
            fleetSize={fleet.ships.length}
            empty={!ships.length}
            simple={phone}
          />
        )}
      </div>

      {studio ? null : (
        <p className="muted arm-note">{t('Les rendus viennent de FleetYards, tous à la même échelle : celle des maquettes du jeu, quel que soit l’angle.')}</p>
      )}

      {sharing && input ? (
        <ArmadaShare
          input={input}
          sprites={sprites}
          source={source}
          ships={ships}
          owner={owner}
          viewer={viewer}
          shared={shared ?? null}
          onClose={() => setSharing(false)}
        />
      ) : null}
    </div>
  )
}
