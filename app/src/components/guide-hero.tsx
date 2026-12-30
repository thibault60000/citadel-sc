import type { ReactNode } from 'react'
import '@/styles/guide-hero.css'

type GuideArtId = 'armor' | 'emissions' | 'pledges' | 'alpha5'

// SVG in the site's colours, used as the page hero and the card thumbnail
export function GuideArt({ art }: { art: GuideArtId }) {
  if (art === 'armor') {
    return (
      <svg viewBox="0 0 320 200" className="gh-art" aria-hidden="true">
        <defs>
          <radialGradient id="gh-a-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#55b4e0" stopOpacity="0.28" />
            <stop offset="1" stopColor="#55b4e0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="100" r="96" fill="url(#gh-a-glow)" />
        <path d="M200 20 A80 80 0 0 1 200 180" className="gh-a-shield" />
        <path d="M200 32 A68 68 0 0 1 200 168" className="gh-a-shield gh-a-shield--2" />
        <path d="M150 100 L196 76 L236 84 L252 100 L236 116 L196 124 Z" className="gh-a-hull" />
        <path d="M196 76 L236 84 L252 100 L236 116 L196 124 Z" className="gh-a-armor" />
        <circle cx="226" cy="100" r="5" className="gh-a-core" />
        <g className="gh-a-bolt gh-a-bolt--hit">
          <path d="M10 62 L116 98" />
          <circle cx="118" cy="98.7" r="4" />
        </g>
        <g className="gh-a-bolt gh-a-bolt--bounce">
          <path d="M116 98 L96 150" />
        </g>
        <g className="gh-a-bolt gh-a-bolt--pass">
          <path d="M10 138 L270 112" />
        </g>
        <path d="M112 90 l8 8 m0 -8 l-8 8" className="gh-a-x" />
      </svg>
    )
  }
  if (art === 'emissions') {
    return (
      <svg viewBox="0 0 320 200" className="gh-art" aria-hidden="true">
        <g transform="translate(160 100)">
          {[28, 56, 84].map((r) => (
            <circle key={r} r={r} className="gh-e-ring" />
          ))}
          <path d="M0 0 L88 0 A88 88 0 0 0 76 -44 Z" className="gh-e-sweep" />
          <circle r="6" className="gh-e-me" />
          <circle r="6" className="gh-e-wave gh-e-wave--em" />
          <circle r="6" className="gh-e-wave gh-e-wave--ir" />
          <circle r="6" className="gh-e-wave gh-e-wave--cs" />
          <g className="gh-e-blip" transform="translate(52 -30)">
            <circle r="4" />
          </g>
          <g className="gh-e-blip gh-e-blip--2" transform="translate(-62 24)">
            <circle r="3" />
          </g>
        </g>
        <g className="gh-e-tags">
          <text x="14" y="30" className="gh-e-t gh-e-t--em">
            EM
          </text>
          <text x="14" y="52" className="gh-e-t gh-e-t--ir">
            IR
          </text>
          <text x="14" y="74" className="gh-e-t gh-e-t--cs">
            CS
          </text>
        </g>
      </svg>
    )
  }
  if (art === 'alpha5') {
    // Nyx I seen from orbit: its biomes, a terraformer on the limb, a station going round
    return (
      <svg viewBox="0 0 320 200" className="gh-art" aria-hidden="true">
        <defs>
          <radialGradient id="gh-n-sky" cx="50%" cy="50%" r="50%">
            <stop offset="0.72" stopColor="#55b4e0" stopOpacity="0.32" />
            <stop offset="1" stopColor="#55b4e0" stopOpacity="0" />
          </radialGradient>
          <clipPath id="gh-n-clip">
            <circle cx="190" cy="104" r="70" />
          </clipPath>
        </defs>
        <circle cx="190" cy="104" r="96" fill="url(#gh-n-sky)" />
        <g clipPath="url(#gh-n-clip)">
          <rect x="110" y="30" width="160" height="150" className="gh-n-sea" />
          <path
            d="M120 70 C150 52 176 64 196 56 C222 46 246 60 262 74 L262 92 C236 86 214 96 190 90 C164 84 142 96 120 88 Z"
            className="gh-n-land gh-n-land--forest"
          />
          <path
            d="M126 112 C150 102 172 116 200 108 C228 100 248 112 262 120 L262 138 C238 132 214 142 188 134 C160 126 142 138 126 130 Z"
            className="gh-n-land gh-n-land--desert"
          />
          <path d="M110 34 H270 V48 C240 56 210 44 186 50 C160 56 136 46 110 52 Z" className="gh-n-land gh-n-land--ice" />
          <path d="M140 150 C168 142 196 156 224 148 C244 142 258 150 268 156 L268 180 H140 Z" className="gh-n-land gh-n-land--marsh" />
        </g>
        <circle cx="190" cy="104" r="70" className="gh-n-rim" />
        <path d="M244 52 L252 22 L256 22 L262 52 Z" className="gh-n-tower" />
        <circle cx="254" cy="20" r="3" className="gh-n-beacon" />
        <ellipse cx="190" cy="104" rx="118" ry="26" className="gh-n-orbit" transform="rotate(-14 190 104)" />
        <g className="gh-n-sat">
          <circle cx="190" cy="104" r="4" transform="translate(-114 28)" />
        </g>
        <text x="20" y="44" className="gh-n-v">
          5.0
        </text>
        <text x="22" y="64" className="gh-n-sub">
          NYX I
        </text>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 320 200" className="gh-art" aria-hidden="true">
      <defs>
        <linearGradient id="gh-p-card" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0.45" />
          <stop offset="1" stopColor="#55b4e0" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <g className="gh-p-a">
        <rect x="22" y="58" width="104" height="84" rx="14" className="gh-p-card" />
        <path d="M44 112 L74 96 L100 100 L110 108 L100 116 L74 120 Z" className="gh-p-ship" />
        <text x="74" y="136" textAnchor="middle" className="gh-p-price">
          $60
        </text>
      </g>
      <g className="gh-p-arrow">
        <path d="M138 100 H176" />
        <path d="M168 90 L180 100 L168 110" />
        <text x="158" y="84" textAnchor="middle" className="gh-p-diff">
          +$240
        </text>
      </g>
      <g className="gh-p-b">
        <rect x="194" y="40" width="104" height="120" rx="14" className="gh-p-card gh-p-card--b" />
        <path d="M208 108 L246 84 L282 92 L292 108 L282 124 L246 132 Z" className="gh-p-ship" />
        <text x="246" y="152" textAnchor="middle" className="gh-p-price gh-p-price--b">
          $300
        </text>
        <g transform="translate(262 52)">
          <rect width="30" height="16" rx="8" className="gh-p-tag" />
          <text x="15" y="12" textAnchor="middle" className="gh-p-tagtext">
            WB
          </text>
        </g>
      </g>
    </svg>
  )
}

export function GuideHero({
  art,
  eyebrow,
  title,
  children,
  points,
}: {
  art: GuideArtId
  eyebrow: string
  title: string
  children: ReactNode
  points: { label: string; text: string; tone?: 'violet' | 'amber' | 'green' | 'red' }[]
}) {
  return (
    <header className={`gh gh--${art}`}>
      <div className="gh-text">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="gh-intro">{children}</p>
        <ul className="gh-points">
          {points.map((p) => (
            <li key={p.label} className={p.tone ? `gh-pt--${p.tone}` : undefined}>
              <b>{p.label}</b>
              <span>{p.text}</span>
            </li>
          ))}
        </ul>
      </div>
      <GuideArt art={art} />
    </header>
  )
}
