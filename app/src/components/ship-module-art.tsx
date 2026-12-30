import type { ModularShip, ModuleKind } from '@/lib/ships/modules'
import { KIND_TONE } from '@/lib/ships/modules'

// ship module drawings, a glyph per module kind and a top view with bays lit by their module
// used when no top render exists (components/module-bay.tsx shows the real one when it has it)
const toneVar = (kind: ModuleKind) => (KIND_TONE[kind] === 'muted' ? 'var(--ink-3)' : `var(--${KIND_TONE[kind]})`)

// 100 x 60 box, in the current colour
function ModuleGlyph({ kind, beds = 3 }: { kind: ModuleKind; beds?: number }) {
  switch (kind) {
    case 'cargo':
      // crates stacked on a lift platform
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          {[8, 36, 64].map((x) => (
            <rect key={x} x={x} y="32" width="28" height="20" rx="2" />
          ))}
          {[22, 50].map((x) => (
            <rect key={x} x={x} y="9" width="28" height="20" rx="2" />
          ))}
          <path d="M4 56h92" strokeWidth="3" strokeLinecap="round" />
          <path d="M22 19h10M50 19h10M8 42h10M36 42h10M64 42h10" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      )
    case 'ordnance':
      // four torpedoes in their rack
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          {[6, 19, 32, 45].map((y) => (
            <g key={y}>
              <path d={`M8 ${y}h60q14 0 24 4q-10 4-24 4h-60z`} fill="currentColor" fillOpacity="0.28" />
              <path d={`M8 ${y}l-4-4v16l4-4`} fill="currentColor" fillOpacity="0.5" />
            </g>
          ))}
        </g>
      )
    case 'medbay':
      // one bed per tier step, and the cross
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          {Array.from({ length: beds }, (_, i) => {
            const y = beds === 1 ? 22 : beds === 2 ? 10 + i * 24 : 4 + i * 19
            return (
              <g key={i}>
                <rect x="6" y={y} width="56" height="14" rx="3" />
                <rect x="9" y={y + 3} width="14" height="8" rx="3" fillOpacity="0.55" />
              </g>
            )
          })}
          <path d="M82 18v24M70 30h24" strokeWidth="6" strokeLinecap="round" fill="none" />
        </g>
      )
    case 'combat':
      // a rack of eight missiles under a shield arc
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M14 22q36-30 72 0" fill="none" strokeWidth="3" />
          {[0, 1, 2, 3].map((i) =>
            [0, 1].map((j) => <path key={`${i}${j}`} d={`M${22 + i * 19} ${34 + j * 12}h10l4 3-4 3h-10z`} fill="currentColor" fillOpacity="0.3" />),
          )}
        </g>
      )
    case 'troops':
      // four seated troopers
      return (
        <g fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2">
          {[8, 30, 52, 74].map((x) => (
            <g key={x}>
              <circle cx={x + 8} cy="16" r="6" />
              <rect x={x} y="26" width="16" height="22" rx="5" />
            </g>
          ))}
          <path d="M4 54h92" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      )
    case 'crew':
      // a bunk and a cup
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <rect x="8" y="10" width="54" height="14" rx="3" />
          <rect x="8" y="34" width="54" height="14" rx="3" />
          <path d="M8 6v48M62 6v48" fill="none" strokeLinecap="round" />
          <path d="M74 24h16v14q0 8-8 8t-8-8z" />
          <path d="M90 28q8 0 8 6t-8 6" fill="none" />
        </g>
      )
    case 'science':
      // a flask and its bubbles
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M40 6h20M44 6v18L26 50q-3 6 3 6h42q6 0 3-6L56 24V6" />
          <path d="M34 42h32" fill="none" />
          <circle cx="46" cy="34" r="3" />
          <circle cx="56" cy="30" r="2" />
          <circle cx="80" cy="16" r="4" fill="none" />
        </g>
      )
    case 'fuel':
      // a tank and a drop
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <rect x="8" y="14" width="56" height="32" rx="14" />
          <path d="M20 14v32M52 14v32" fill="none" />
          <path d="M82 18q-12 16-12 24a12 12 0 0 0 24 0q0-8-12-24z" fillOpacity="0.5" />
        </g>
      )
    case 'bio':
      // a dome over a sprout
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 52a40 36 0 0 1 80 0z" />
          <path d="M50 52V30" fill="none" />
          <path d="M50 38q-14 0-16-12q14 0 16 12zM50 34q14 0 16-12q-14 0-16 12z" fillOpacity="0.55" />
        </g>
      )
    case 'landing':
      // a small ship on its pad
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M20 36l16-12h34l14 12-14 6H36z" />
          <path d="M44 24l-6-10h14l6 10" fillOpacity="0.5" />
          <path d="M8 54h84M26 42v12M74 42v12" fill="none" strokeWidth="3" />
        </g>
      )
    case 'refinery':
      // two reactor drums and their pipes
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <rect x="10" y="12" width="30" height="40" rx="10" />
          <rect x="58" y="12" width="30" height="40" rx="10" />
          <path d="M40 24h18M40 40h18" fill="none" />
          <path d="M25 22v20M73 22v20" fill="none" strokeOpacity="0.6" />
        </g>
      )
    case 'telescope':
      // a dish on its mast, with its feed
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 46A36 36 0 0 1 58 8z" />
          <path d="M35 27L66 6" fill="none" />
          <circle cx="68" cy="5" r="3" fill="currentColor" />
          <path d="M28 40v16M16 56h26" fill="none" strokeWidth="3" />
          <path d="M78 22q8 6 8 16M84 14q14 10 14 28" fill="none" strokeOpacity="0.6" />
        </g>
      )
    case 'collider':
      // a ring and the particles in it
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <ellipse cx="50" cy="30" rx="40" ry="22" />
          <ellipse cx="50" cy="30" rx="26" ry="12" strokeOpacity="0.6" />
          <circle cx="24" cy="38" r="3.5" fill="currentColor" />
          <circle cx="78" cy="22" r="3.5" fill="currentColor" />
          <circle cx="50" cy="30" r="2.5" fill="currentColor" />
        </g>
      )
    case 'command':
      // a detachable pod: canopy, window and a tow bar
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M10 40q4-26 40-26h24q14 0 16 12v14q0 8-10 8H24q-12 0-14-8z" />
          <path d="M30 24h26q10 0 12 8H26q0-6 4-8z" fillOpacity="0.5" />
          <path d="M90 40h8M90 30h8" fill="none" />
        </g>
      )
    case 'build':
      // a crane over blocks
      return (
        <g fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M24 56V8l44 10" fill="none" />
          <path d="M68 18v16" fill="none" strokeDasharray="3 3" />
          <rect x="56" y="34" width="24" height="14" rx="2" />
          <rect x="8" y="46" width="30" height="10" rx="2" />
          <rect x="44" y="50" width="22" height="6" rx="2" />
        </g>
      )
    default:
      // empty bay, dashed outline
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round">
          <rect x="8" y="6" width="84" height="48" rx="6" />
          <path d="M50 22v16M42 30h16" strokeDasharray="none" />
        </g>
      )
  }
}

export interface BayPick {
  kind: ModuleKind
  tier?: number
  name: string
}

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

// top view, nose to the left, with each bay's position
type HullId = ModularShip['id'] | 'endeavor'
const HULL: Record<HullId, { body: string; wings: string[]; slots: Record<string, Rect> }> = {
  retaliator: {
    body: 'M18 100 L96 86 L150 74 L372 74 L440 84 L466 94 L466 106 L440 116 L372 126 L150 126 L96 114 Z',
    wings: ['M172 74 L226 22 L262 22 L262 74 Z', 'M172 126 L226 178 L262 178 L262 126 Z'],
    slots: { front: { x: 168, y: 80, w: 100, h: 40 }, rear: { x: 282, y: 80, w: 100, h: 40 } },
  },
  apollo: {
    body: 'M18 100 L90 90 L150 88 L430 88 L466 96 L466 104 L430 112 L150 112 L90 110 Z',
    wings: ['M60 90 L104 70 L118 70 L128 90 Z', 'M60 110 L104 130 L118 130 L128 110 Z'],
    slots: { left: { x: 170, y: 34, w: 170, h: 50 }, right: { x: 170, y: 116, w: 170, h: 50 } },
  },
  galaxy: {
    body: 'M18 100 L80 82 L140 70 L400 70 L450 84 L466 100 L450 116 L400 130 L140 130 L80 118 Z',
    wings: ['M210 70 L238 38 L336 38 L358 70 Z', 'M210 130 L238 162 L336 162 L358 130 Z'],
    slots: { center: { x: 172, y: 78, w: 220, h: 44 } },
  },
  endeavor: {
    body: 'M18 100 L80 84 L150 70 L440 70 L466 88 L466 112 L440 130 L150 130 L80 116 Z',
    wings: [],
    slots: {
      s1: { x: 170, y: 76, w: 86, h: 24 },
      s2: { x: 264, y: 76, w: 86, h: 24 },
      s3: { x: 358, y: 76, w: 86, h: 24 },
      s4: { x: 170, y: 102, w: 86, h: 24 },
      s5: { x: 264, y: 102, w: 86, h: 24 },
      s6: { x: 358, y: 102, w: 86, h: 24 },
    },
  },
  'aurora-mk2': {
    body: 'M30 100 L112 90 L150 86 L316 86 L336 100 L316 114 L150 114 L112 110 Z',
    wings: ['M170 86 L226 46 L262 46 L262 86 Z', 'M170 114 L226 154 L262 154 L262 114 Z'],
    slots: { rear: { x: 322, y: 82, w: 130, h: 36 } },
  },
}

// the glyph fills most of its bay
const glyph = (r: Rect) => Math.min(r.w / 100, r.h / 60) * 0.8

// each bay takes its module's tone, empty ones stay dashed
// `soon` (ship not in the game yet) adds a watermark and dashes every bay
export function BayDiagram({
  ship,
  picks,
  labels,
  soon,
  className,
}: {
  ship: HullId
  picks: Record<string, BayPick | null>
  labels: Record<string, string>
  soon?: string
  className?: string
}) {
  const h = HULL[ship]
  return (
    <svg
      className={`bay${className ? ` ${className}` : ''}`}
      viewBox="0 0 480 200"
      role="img"
      aria-label={Object.entries(labels)
        .map(([id, l]) => `${l} : ${picks[id]?.name ?? '—'}`)
        .join(' · ')}
    >
      <defs>
        <pattern id="bay-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="currentColor" strokeOpacity="0.07" />
        </pattern>
        <linearGradient id="bay-hull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b394c" />
          <stop offset="1" stopColor="#141c28" />
        </linearGradient>
      </defs>
      <rect width="480" height="200" fill="url(#bay-grid)" />
      <g stroke="var(--cyan)" strokeOpacity="0.55" strokeWidth="1.5" strokeLinejoin="round" fill="url(#bay-hull)">
        {h.wings.map((w) => (
          <path key={w} d={w} />
        ))}
        <path d={h.body} />
      </g>
      {/* centre line, as on a plan */}
      <path d="M10 100H470" stroke="var(--cyan)" strokeOpacity="0.18" strokeDasharray="3 6" />
      {soon ? (
        <text x="240" y="190" textAnchor="middle" className="bay-watermark">
          {soon}
        </text>
      ) : null}
      {Object.entries(h.slots).map(([id, r]) => {
        const pick = picks[id]
        const kind = pick?.kind ?? 'empty'
        const c = toneVar(kind)
        return (
          <g key={`${id}-${pick?.name ?? ''}`} className="bay-slot" style={{ color: c }}>
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              rx="8"
              fill="currentColor"
              fillOpacity={kind === 'empty' ? 0.04 : 0.2}
              stroke="currentColor"
              strokeWidth="1.6"
              strokeDasharray={kind === 'empty' || soon ? '6 5' : undefined}
            />
            <g transform={`translate(${r.x + r.w / 2 - 50 * glyph(r)} ${r.y + r.h / 2 - 30 * glyph(r)}) scale(${glyph(r)})`}>
              <ModuleGlyph kind={kind} beds={pick?.tier ?? 3} />
            </g>
            {labels[id] ? (
              <text x={r.x + r.w / 2} y={r.y - 7} textAnchor="middle" className="bay-label">
                {labels[id]}
              </text>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}
