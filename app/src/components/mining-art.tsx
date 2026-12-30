// drawn stand-in for mining tools with no photo yet, in the maker's colour with the size on it,
// so the card does not read as a missing picture
import { t } from '@/i18n/runtime'

const TINT: [RegExp, string][] = [
  [/greycat/i, '#ee8d45'],
  [/thermyte/i, '#ef7a6f'],
  [/shubin/i, '#55b4e0'],
  [/argo/i, '#ee8d45'],
  [/\bmisc\b/i, '#a890e8'],
]

export function MiningArt({ kind, size, maker, label }: { kind: string; size?: number | null; maker?: string | null; label?: string }) {
  const c = TINT.find(([re]) => re.test(maker ?? ''))?.[1] ?? '#55b4e0'
  const tag = label ?? (size != null ? `S${size}` : kind === 'module' ? 'MOD' : '')
  return (
    <svg className="mining-art" viewBox="0 0 120 120" role="img" aria-label={t('Illustration · {tag}', { tag })} style={{ '--c': c }}>
      <defs>
        <radialGradient id={`ma-glow-${kind}`} cx="50%" cy="38%" r="60%">
          <stop offset="0" stopColor={c} stopOpacity="0.28" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`ma-metal-${kind}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4a5e" />
          <stop offset="1" stopColor="#141c27" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#ma-glow-${kind})`} />
      {kind === 'module' ? (
        // cartridge
        <g>
          <rect x="34" y="26" width="52" height="62" rx="8" fill={`url(#ma-metal-${kind})`} stroke={c} strokeOpacity="0.55" />
          <rect x="44" y="36" width="32" height="20" rx="4" fill={c} fillOpacity="0.35" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={40 + i * 9} y="88" width="5" height="9" rx="1.5" fill={c} fillOpacity="0.6" />
          ))}
        </g>
      ) : (
        // laser head
        <g>
          <rect x="30" y="20" width="60" height="16" rx="5" fill={`url(#ma-metal-${kind})`} stroke={c} strokeOpacity="0.4" />
          <path d="M40 36 h40 l-6 34 h-28 z" fill={`url(#ma-metal-${kind})`} stroke={c} strokeOpacity="0.55" />
          <rect x="44" y="70" width="32" height="10" rx="3" fill="#0b121b" stroke={c} strokeOpacity="0.7" />
          <ellipse cx="60" cy="84" rx="12" ry="4" fill={c} fillOpacity="0.85" />
          <path d="M54 86 L60 112 L66 86 Z" fill={c} fillOpacity="0.35" />
          <path d="M48 46 h24 M50 54 h20 M52 62 h16" stroke={c} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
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
