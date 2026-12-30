// drawn stand-in for salvage gear with no photo yet (head, scraper or tractor module, tractor beam), in its variant's
// colour with its size on it, framed like the mining art
import { t } from '@/i18n/runtime'

// tractor beam variants keep their colour (high velocity, precision, ViseLock); the plain one takes its maker's
const TINT: [RegExp, string][] = [
  [/\bHV-/i, '#ef7a6f'],
  [/\bPR-/i, '#55b4e0'],
  [/viselock/i, '#a890e8'],
  [/durus|argo/i, '#ee8d45'],
  [/roberts|rsi/i, '#55b4e0'],
  [/greycat|suregrip|baler|cinch|abrade|trawler|comer|hart|readygrip/i, '#ee8d45'],
]

export type SalvageArtKind = 'head' | 'scraper' | 'tractor' | 'beam'

export function SalvageArt({ kind, size, name, maker }: { kind: SalvageArtKind; size?: number | null; name: string; maker?: string | null }) {
  const c = TINT.find(([re]) => re.test(`${name} ${maker ?? ''}`))?.[1] ?? '#55b4e0'
  const tag = size != null ? `S${size}` : kind === 'scraper' || kind === 'tractor' ? 'MOD' : ''
  const id = `sa-${kind}`
  return (
    <svg className="mining-art" viewBox="0 0 120 120" role="img" aria-label={t('Illustration · {tag}', { tag })} style={{ '--c': c }}>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="38%" r="60%">
          <stop offset="0" stopColor={c} stopOpacity="0.28" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4a5e" />
          <stop offset="1" stopColor="#141c27" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#${id}-glow)`} />
      {kind === 'head' ? (
        // salvage head
        <g>
          <rect x="34" y="16" width="52" height="14" rx="5" fill={`url(#${id}-metal)`} stroke={c} strokeOpacity="0.4" />
          <path d="M38 30 h44 l4 30 h-52 z" fill={`url(#${id}-metal)`} stroke={c} strokeOpacity="0.55" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={44 + i * 12} y="38" width="8" height="14" rx="2" fill={c} fillOpacity="0.35" stroke={c} strokeOpacity="0.5" />
          ))}
          <path d="M26 60 h68 l-6 12 h-56 z" fill="#0b121b" stroke={c} strokeOpacity="0.7" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M${34 + i * 9} 72 l3 7 l3 -7`} fill="none" stroke={c} strokeOpacity="0.8" strokeWidth="1.6" strokeLinejoin="round" />
          ))}
          <path d="M22 92 h76" stroke={c} strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" strokeDasharray="10 6" />
          <path d="M30 100 h60" stroke={c} strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 8" />
        </g>
      ) : kind === 'beam' ? (
        // tractor beam
        <g>
          <rect x="44" y="14" width="32" height="14" rx="5" fill={`url(#${id}-metal)`} stroke={c} strokeOpacity="0.4" />
          <path d="M48 28 h24 l-3 30 h-18 z" fill={`url(#${id}-metal)`} stroke={c} strokeOpacity="0.55" />
          <ellipse cx="60" cy="60" rx="10" ry="4" fill={c} fillOpacity="0.85" />
          <path d="M50 62 L26 100 H94 L70 62 Z" fill={c} fillOpacity="0.18" stroke={c} strokeOpacity="0.4" strokeDasharray="4 4" />
          <rect x="48" y="84" width="24" height="16" rx="3" fill={`url(#${id}-metal)`} stroke={c} strokeOpacity="0.7" />
          <path d="M60 66 v14 m-4 -5 l4 5 l4 -5" fill="none" stroke={c} strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : (
        // module, with a blade (scraper) or beam arcs (tractor) on its face
        <g>
          <rect x="34" y="26" width="52" height="62" rx="8" fill={`url(#${id}-metal)`} stroke={c} strokeOpacity="0.55" />
          <rect x="42" y="34" width="36" height="34" rx="4" fill={c} fillOpacity="0.18" stroke={c} strokeOpacity="0.4" />
          {kind === 'scraper' ? (
            <path
              d="M46 62 l6 -20 l6 20 l6 -20 l6 20"
              fill="none"
              stroke={c}
              strokeOpacity="0.9"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <g fill="none" stroke={c} strokeOpacity="0.9" strokeWidth="2.4" strokeLinecap="round">
              <path d="M50 58 a10 10 0 0 1 20 0" />
              <path d="M44 62 a16 16 0 0 1 32 0" />
              <circle cx="60" cy="58" r="2.4" fill={c} />
            </g>
          )}
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={40 + i * 9} y="88" width="5" height="9" rx="1.5" fill={c} fillOpacity="0.6" />
          ))}
        </g>
      )}
      {tag ? (
        <text x="104" y="22" textAnchor="end" className="mining-art-tag">
          {tag}
        </text>
      ) : null}
    </svg>
  )
}
