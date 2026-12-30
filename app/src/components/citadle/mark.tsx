// a row of guesses as the game draws them (wrong, close, found), in Hangar colours (design/HANGAR.md); decorative
const CELLS = [
  ['#e5574a', '#74c27a', '#e5574a'],
  ['#ee8d45', '#74c27a', '#ee8d45'],
  ['#74c27a', '#74c27a', '#74c27a'],
]

export function CitadleMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="ctd-mark" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      {CELLS.flatMap((row, y) => row.map((fill, x) => <rect key={`${x}-${y}`} x={1 + x * 9} y={1 + y * 9} width="8" height="8" fill={fill} />))}
    </svg>
  )
}
