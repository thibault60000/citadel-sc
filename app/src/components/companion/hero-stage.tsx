'use client'

// Interactive Hero Stage for mfd.citadelsc.com:
// Real 7-tab cockpit inside a dark gaming monitor bezel with:
// - Live telemetry scenario switcher (Flight SCM, 3D Quantum Jump, Ground Vehicle Cyclone, On-Foot / EVA Pilot 3D)
// - Full-screen touch/mouse horizontal swipe between the 7 default tabs + directional preview pill
// - Smart auto-context: switches Vaisseau/Véhicule/À pied automatically, while Salvage & Minage morph in-place!
import { useEffect, useRef, useState, type PointerEvent as RPointer } from 'react'
import { Glyph, type GlyphName } from 'citadelle-app/core/components/cockpit/glyphs'
import type { Template } from 'citadelle-app/core/components/cockpit/scenes'
import { THEMES } from 'citadelle-app/core/components/cockpit/themes'
import { WIDGETS } from 'citadelle-app/core/components/cockpit/widgets'
import type { DemoOpts } from 'citadelle-app/core/components/cockpit/demo'
import { useT } from '@/i18n/client'
import { msg } from '@/i18n/runtime'
import type { DesktopShip } from 'citadelle-app/core/lib/pack'
import { SCREEN_PRESETS } from 'citadelle-app/core/lib/scene'
import { Cockpit, LiveScreen } from './cockpit'

type ModeId = 'ship' | 'quantum' | 'ground' | 'foot'
type HeroTabId = 'ship' | 'foot' | 'ground' | 'map' | 'salvage' | 'mining' | 'social'

const MODES: { id: ModeId; label: string; glyph: GlyphName; tone: 'cyan' | 'qt' | 'amber' | 'green'; badge: string; t0: number; demo?: DemoOpts }[] = [
  { id: 'ship', label: msg('Vol SCM'), glyph: 'g-hull', tone: 'cyan', badge: 'AEGIS AVENGER TITAN · SCM', t0: 18 },
  { id: 'quantum', label: msg('Saut Quantum 3D'), glyph: 'g-quantum', tone: 'qt', badge: 'QUANTUM · DAYMAR', t0: 40 },
  { id: 'ground', label: msg('Véhicule sol'), glyph: 'g-ground', tone: 'amber', badge: 'TUMBRIL CYCLONE · SOL', t0: 18, demo: { ground: true } },
  { id: 'foot', label: msg('À pied / EVA'), glyph: 'g-person', tone: 'green', badge: 'PILOTE 3D · EVA', t0: 18, demo: { foot: true } },
]

const TABS: { id: HeroTabId; name: string; template: Template; auto?: 'ship' | 'ground' | 'foot' }[] = [
  { id: 'ship', name: msg('Vaisseau'), template: 'ship', auto: 'ship' },
  { id: 'foot', name: msg('À pied'), template: 'foot', auto: 'foot' },
  { id: 'ground', name: msg('Véhicule'), template: 'ground', auto: 'ground' },
  { id: 'map', name: msg('Carte'), template: 'map' },
  { id: 'salvage', name: msg('Salvage'), template: 'salvage' },
  { id: 'mining', name: msg('Minage'), template: 'mining' },
  { id: 'social', name: msg('Social'), template: 'social' },
]

const INTERACTIVE_SKIP = 'button, a, input, select, textarea, canvas, [role="button"], [role="slider"]'
const SWIPE_THRESHOLD = 64

export function HeroStage({ ship }: { ship: DesktopShip | null }) {
  const t = useT()
  const [mode, setMode] = useState<ModeId>('ship')
  const [tab, setTab] = useState<HeroTabId>('ship')
  const [dragX, setDragX] = useState(0)
  const [slideDir, setSlideDir] = useState<'left' | 'right' | null>(null)
  const dragRef = useRef<{ x: number; y: number; locked: 'x' | 'y' | null } | null>(null)

  const activeMode = MODES.find((m) => m.id === mode) ?? MODES[0]
  const activeTab = TABS.find((x) => x.id === tab) ?? TABS[0]
  const tabIndex = TABS.findIndex((x) => x.id === tab)

  const pickMode = (nextMode: ModeId) => {
    setMode(nextMode)
    // Mirror the real 1.5.2 app: auto-switch only when on an auto-tagged tab; Salvage / Minage / Carte / Social stay put and morph in-place!
    if (activeTab.auto) {
      const targetTab: HeroTabId = nextMode === 'ground' ? 'ground' : nextMode === 'foot' ? 'foot' : 'ship'
      setTab(targetTab)
    }
  }

  const pickTab = (nextTab: HeroTabId, dir?: 'left' | 'right') => {
    if (nextTab === tab) return
    setTab(nextTab)
    if (dir) {
      setSlideDir(dir)
      setTimeout(() => setSlideDir(null), 260)
    }
    // Helpful preview sync: clicking Véhicule or À pied directly activates its matching telemetry state if currently in Flight
    if (nextTab === 'ground' && mode !== 'ground') setMode('ground')
    else if (nextTab === 'foot' && mode !== 'foot') setMode('foot')
    else if (nextTab === 'ship' && (mode === 'ground' || mode === 'foot')) setMode('ship')
  }

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const st = dragRef.current
      if (!st) return
      const dx = e.clientX - st.x
      const dy = e.clientY - st.y
      if (!st.locked) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return
        if (Math.abs(dy) >= Math.abs(dx)) {
          st.locked = 'y'
          return
        }
        st.locked = 'x'
      }
      if (st.locked === 'x') setDragX(Math.max(-96, Math.min(96, dx * 0.42)))
    }
    const onEnd = (e: PointerEvent) => {
      const st = dragRef.current
      dragRef.current = null
      setDragX(0)
      if (!st || st.locked !== 'x') return
      const dx = e.clientX - st.x
      if (Math.abs(dx) < SWIPE_THRESHOLD) return
      const nextIdx = dx < 0 ? tabIndex + 1 : tabIndex - 1
      if (nextIdx >= 0 && nextIdx < TABS.length) pickTab(TABS[nextIdx].id, dx < 0 ? 'left' : 'right')
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
    }
  })

  const onPointerDown = (e: RPointer) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if ((e.target as HTMLElement | null)?.closest(INTERACTIVE_SKIP)) return
    dragRef.current = { x: e.clientX, y: e.clientY, locked: null }
  }

  const hintTab =
    dragX <= -22 && tabIndex < TABS.length - 1
      ? { side: 'right' as const, name: t(TABS[tabIndex + 1].name) }
      : dragX >= 22 && tabIndex > 0
        ? { side: 'left' as const, name: t(TABS[tabIndex - 1].name) }
        : null

  const demoOpts: DemoOpts | undefined = activeTab.id === 'map' ? { ...(activeMode.demo ?? {}), loc: 'levski' } : activeMode.demo

  return (
    <div className={`mhs mhs--${activeMode.tone}`}>
      <div className="mhs-controls">
        <div className="mhs-modes" role="group" aria-label={t('État de télémétrie en direct')}>
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`mhs-mode mhs-mode--${m.tone}${mode === m.id ? ' is-on' : ''}`}
              aria-pressed={mode === m.id}
              onClick={() => pickMode(m.id)}
            >
              <Glyph name={m.glyph} size={15} />
              <span>{t(m.label)}</span>
            </button>
          ))}
        </div>
        <span className="mhs-live-pill">
          <i aria-hidden="true" />
          {activeMode.badge}
        </span>
      </div>

      <div className="mhs-bezel">
        <div className="mhs-frame">
          <div className="mhs-screen" onPointerDown={onPointerDown}>
            <div className="mhs-tabbar" role="tablist" aria-label={t('7 onglets du cockpit')}>
              <span className="mhs-brand-dot" aria-hidden="true" />
              {TABS.map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === tb.id}
                  className={`mhs-tab${tab === tb.id ? ' is-on' : ''}`}
                  onClick={() => pickTab(tb.id)}
                >
                  {t(tb.name)}
                </button>
              ))}
            </div>

            <div
              className={`mhs-stage${dragX ? ' is-dragging' : ''}${slideDir ? ` is-slide-${slideDir}` : ''}`}
              style={dragX ? { transform: `translateX(${dragX}px)` } : undefined}
            >
              <Cockpit key={`${activeMode.id}-${activeTab.id === 'map' ? 'levski' : 'std'}`} ship={ship} t0={activeMode.t0} demo={demoOpts} eager>
                <LiveScreen kind="display" w={1280} h={720} template={activeTab.template} skin="hud" noBody={false} interactive />
              </Cockpit>
            </div>

            {hintTab && (
              <div className={`mhs-swipe-hint mhs-swipe-hint--${hintTab.side}`} aria-hidden="true">
                {hintTab.side === 'left' ? `‹ ${hintTab.name}` : `${hintTab.name} ›`}
              </div>
            )}
          </div>
          <div className="mhs-chin" aria-hidden="true">
            <span className="mhs-chin-mark">{t('Citadelle MFD · 7 onglets')}</span>
            <span className="mhs-led" />
          </div>
        </div>
        <div className="mhs-stand" aria-hidden="true">
          <i className="mhs-neck" />
          <i className="mhs-foot" />
        </div>
      </div>

      <p className="mhs-tip">
        {activeTab.id === 'salvage' || activeTab.id === 'mining'
          ? t('Astuce : change d’état ci-dessus (Vol / Véhicule / À pied) pour voir {tab} se transformer sur place.', { tab: t(activeTab.name) })
          : t('Interactif : clique un onglet ou glisse horizontalement sur l’écran · bascule Vol, Quantum 3D, Véhicule ou À pied ci-dessus.')}
      </p>
    </div>
  )
}

export function MfdKpis() {
  const t = useT()
  return (
    <dl className="mfd-kpis" aria-label={t('Chiffres clés')}>
      <div>
        <dt>{t('Vaisseaux 3D')}</dt>
        <dd>298</dd>
      </div>
      <div>
        <dt>{t('Widgets live')}</dt>
        <dd>{WIDGETS.length}+</dd>
      </div>
      <div>
        <dt>{t('Onglets / écran')}</dt>
        <dd>7 → 12</dd>
      </div>
      <div>
        <dt>{t('Thèmes HUD')}</dt>
        <dd>{THEMES.length}</dd>
      </div>
      <div>
        <dt>{t('Formats prédéfinis')}</dt>
        <dd>{SCREEN_PRESETS.length}</dd>
      </div>
      <div>
        <dt>{t('Injection mémoire')}</dt>
        <dd>0</dd>
      </div>
    </dl>
  )
}
