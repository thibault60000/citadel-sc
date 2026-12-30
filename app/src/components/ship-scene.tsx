import { t } from '@/i18n/runtime'
import '@/styles/ship-scene.css'

// looping scene showing what a binding does, from outside the ship or the cockpit
// on-foot actions use a pilot silhouette, menus a mobiGlas; motion lives in globals.css (.an-<id>)

export type View = 'ext' | 'int'

const ON_FOOT = new Set([
  'walk',
  'sprint',
  'crouch',
  'prone',
  'jump',
  'lean',
  'reload',
  'melee',
  'holster',
  'interact',
  'inventory',
  'weapon-swap',
  'emote',
  'exit-seat',
  'doors',
  'zoom',
  'headlook',
])
const MENUS = new Set(['mobiglas', 'map', 'ui'])

function Ship() {
  return (
    <svg viewBox="0 0 120 160" className="sc-ship-svg" aria-hidden="true">
      <defs>
        <linearGradient id="hull" x1="0" x2="1">
          <stop offset="0" stopColor="#5b6b80" />
          <stop offset="0.5" stopColor="#c9d6e6" />
          <stop offset="1" stopColor="#5b6b80" />
        </linearGradient>
      </defs>
      <ellipse className="sc-shield" cx="60" cy="80" rx="58" ry="74" />
      <g className="sc-gear">
        <rect x="33" y="96" width="5" height="16" rx="2" />
        <rect x="82" y="96" width="5" height="16" rx="2" />
        <rect x="57.5" y="40" width="5" height="14" rx="2" />
      </g>
      <path d="M60 8 L72 52 L112 98 L110 112 L74 104 L70 136 L50 136 L46 104 L10 112 L8 98 L48 52 Z" fill="url(#hull)" stroke="#0b1220" strokeWidth="2" />
      <path d="M60 22 L66 52 L54 52 Z" fill="#55b4e0" opacity="0.85" className="sc-canopy" />
      <path className="sc-light" d="M54 14 L40 -40 L80 -40 L66 14 Z" />
      <circle className="sc-rcs sc-rcs-l" cx="9" cy="104" r="5" />
      <circle className="sc-rcs sc-rcs-r" cx="111" cy="104" r="5" />
      <circle className="sc-rcs sc-rcs-f" cx="60" cy="10" r="5" />
      <g className="sc-engines">
        <path d="M52 136 L56 136 L54 158 Z" />
        <path d="M64 136 L68 136 L66 158 Z" />
      </g>
    </svg>
  )
}

function Pilot() {
  return (
    <svg viewBox="0 0 80 140" className="sc-pilot-svg" aria-hidden="true">
      <g className="sc-pilot" fill="#c9d6e6" stroke="#0b1220" strokeWidth="2" strokeLinejoin="round">
        <circle cx="40" cy="18" r="11" />
        <rect x="31" y="14" width="18" height="7" rx="3" fill="#55b4e0" />
        <path className="sc-torso" d="M26 32 h28 l4 42 h-36 Z" />
        <path className="sc-arm sc-arm-l" d="M26 34 l-10 30 l6 3 l10 -28 Z" />
        <path className="sc-arm sc-arm-r" d="M54 34 l10 30 l-6 3 l-10 -28 Z" />
        <rect className="sc-gun" x="52" y="58" width="22" height="6" rx="2" fill="#5b6b80" />
        <path className="sc-leg sc-leg-l" d="M24 74 h14 l-2 54 h-12 Z" />
        <path className="sc-leg sc-leg-r" d="M42 74 h14 l0 54 h-12 Z" />
      </g>
    </svg>
  )
}

function Glass() {
  return (
    <div className="sc-glass" aria-hidden="true">
      <div className="sc-glass-ring" />
      <div className="sc-glass-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    </div>
  )
}

// the world moves, not the ship
function Cockpit() {
  return (
    <div className="sc-cockpit" aria-hidden="true">
      <div className="sc-world">
        <div className="sc-horizon" />
        <div className="sc-stars sc-stars-a" />
        <div className="sc-stars sc-stars-b" />
        <div className="sc-target" />
      </div>
      <div className="sc-streaks" />
      <div className="sc-hud">
        <span className="sc-hud-reticle" />
        <span className="sc-hud-tag" />
      </div>
      <svg viewBox="0 0 400 240" preserveAspectRatio="none" className="sc-canopy-frame">
        <path d="M0 0 H400 V240 H330 L300 170 H100 L70 240 H0 Z M0 0 L120 70 M400 0 L280 70" />
      </svg>
    </div>
  )
}

export function ShipScene({ anim, view, label }: { anim: string | null; view: View; label?: string }) {
  const id = anim ?? 'idle'
  const foot = ON_FOOT.has(id)
  const menu = MENUS.has(id)
  const inside = view === 'int' && !foot && !menu
  return (
    <div className={`sc-scene an-${id} ${inside ? 'is-int' : 'is-ext'}`} role="img" aria-label={label ?? t('Animation')}>
      <div className="sc-space">
        <div className="sc-stars sc-stars-a" />
        <div className="sc-stars sc-stars-b" />
      </div>
      {inside ? (
        <Cockpit />
      ) : menu ? (
        <Glass />
      ) : foot ? (
        <div className="sc-actor sc-actor--pilot">
          <div className="sc-floor" />
          <Pilot />
        </div>
      ) : (
        <div className="sc-actor">
          <div className="sc-pad" />
          <div className="sc-fx">
            <span className="sc-beam" />
            <span className="sc-shot" />
            <span className="sc-shot sc-shot-2" />
            <span className="sc-missile" />
            <span className="sc-flare" />
            <span className="sc-flare sc-flare-2" />
            <span className="sc-wave" />
            <span className="sc-rock" />
            <span className="sc-port" />
            <span className="sc-boom" />
          </div>
          <div className="sc-ship">
            <Ship />
          </div>
          <div className="sc-speed" />
        </div>
      )}
    </div>
  )
}
