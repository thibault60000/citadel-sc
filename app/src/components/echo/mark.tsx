// speaker corners around sound bars, the loudest in the games' green (A · Jouer, design/HANGAR.md)
export function EchoMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="frg-mark" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <path d="M2 9V2h7M19 2h7v7M26 19v7h-7M9 26H2v-7" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <rect x="7" y="12" width="2.5" height="4" fill="#74c27a" opacity="0.55" />
      <rect x="11" y="9" width="2.5" height="10" fill="#74c27a" />
      <rect x="15" y="7" width="2.5" height="14" fill="#74c27a" />
      <rect x="19" y="11" width="2.5" height="6" fill="#74c27a" opacity="0.55" />
    </svg>
  )
}
