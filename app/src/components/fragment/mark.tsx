// viewfinder corners around one square, in the games' green (A · Jouer, design/HANGAR.md)
export function FragmentMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="frg-mark" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <path d="M2 9V2h7M19 2h7v7M26 19v7h-7M9 26H2v-7" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <rect x="9" y="11" width="8" height="8" fill="#74c27a" />
      <rect x="17" y="8" width="3" height="3" fill="#74c27a" opacity="0.55" />
    </svg>
  )
}
