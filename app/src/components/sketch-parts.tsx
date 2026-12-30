// flat system sketch pieces, shared by the star map and the cart's route map
import { GLYPH, type Glyph } from '@/lib/starmap/needs'

// map legend glyph, drawn on a 24px grid
export function G({ name, size = 18 }: { name: Glyph; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={GLYPH[name]} />
    </svg>
  )
}

export function StarGradient({ id, color }: { id: string; color: string }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor="#fff" />
      <stop offset="0.35" stopColor={color} />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient>
  )
}

// a world or moon seen from above, ringed with the system's colour, with a halo on hover
export function WorldDisc({ id, image, r, halo = 6 }: { id: string; image: string | null; r: number; halo?: number }) {
  return (
    <>
      {halo ? <circle r={r + halo} className="sm-world-halo" /> : null}
      <circle r={r} fill="#1b2636" />
      {image ? (
        <>
          <clipPath id={id}>
            <circle r={r} />
          </clipPath>
          <image href={image} x={-r} y={-r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />
        </>
      ) : null}
      <circle r={r} className="sm-world-rim" />
    </>
  )
}
