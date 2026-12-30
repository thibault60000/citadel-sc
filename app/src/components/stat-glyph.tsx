// stat glyphs for ship cards, the ship page and the comparator
export const STAT_ICON = {
  dps: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 12h.01M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0z',
  shield: 'M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z',
  speed: 'M4 15a8 8 0 1 1 16 0M12 15l4-5M4 19h16',
  cargo: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
  // flight
  max: 'M4 15a8 8 0 1 1 16 0M12 15l6-2M4 19h16',
  boost: 'M13 3 5 14h6l-1 7 8-11h-6z',
  accel: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M10 2h4',
  agility: 'M4.5 9A8 8 0 0 1 18 6.3M20 3v4h-4M19.5 15A8 8 0 0 1 6 17.7M4 21v-4h4',
  quantum: 'M3 12h7M5 8h6M5 16h6M14 6l6 6-6 6',
  // combat
  hull: 'M12 2.5 20.5 7.5v9L12 21.5 3.5 16.5v-9zM12 8.5l3 1.75v3.5L12 15.5l-3-1.75v-3.5z',
  armor: 'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',
  alpha: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19',
  missile: 'M20 4l-1.5 6.5-8 8-5-5 8-8zM5.5 13.5 3 18l3 3 4.5-2.5M15 9h.01',
  turret: 'M4 20h16M6.5 20v-4a5.5 5.5 0 0 1 11 0v4M12 10.5V3M10 3h4',
  pdc: 'M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6zM12 8.5v6M9 11.5h6',
  flare: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM5 17l1.5 3M19 17l-1.5 3M12 18v3',
  // stealth
  ir: 'M12 21c-3.5 0-6-2.5-6-6 0-3.5 3.5-6 4-10 2.5 2 4 4 4.5 6.5 1-.7 1.6-1.8 2-3 1.5 1.8 1.5 4.2 1.5 6.5 0 3.5-2.5 6-6 6z',
  em: 'M2 12h3.5l2-5 3 10 3-14 3 12 2-3H22',
  cs: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 12l6.4-6.4',
  // travel and costs
  range: 'M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3',
  spool: 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12h.01',
  fuel: 'M12 3s6 6.7 6 11a6 6 0 0 1-12 0c0-4.3 6-11 6-11z',
  price: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9h-4.5a1.75 1.75 0 0 0 0 3.5h3a1.75 1.75 0 0 1 0 3.5H9M12 6.5v2M12 15.5v2',
  claim: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  ore: 'M6 3h12l3 6-9 12L3 9zM3 9h18M9.5 3 12 9l2.5-6M12 9v12',
  // life on board
  crew: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  bed: 'M3 6v13M21 19v-6a3 3 0 0 0-3-3h-7v6M3 16h18M7 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  medical: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  locker: 'M5 3h14v18H5zM12 3v18M9.5 10v2M14.5 10v2',
  rack: 'M2 12.5h13.5l2-2H22v3.5h-4l-2.5 2v3.5h-3v-3H6L4.5 19H2.5z',
  station: 'M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 7v8M5 15h14l1 5H4z',
  eject: 'M12 4l8 9H4zM4 17h16v3H4z',
  pod: 'M8 3h8a4 4 0 0 1 4 4v5a8 8 0 0 1-16 0V7a4 4 0 0 1 4-4zM4 10.5h16',
  garage: 'M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 17h10',
  hangar: 'M2 21h20M4 21v-7a8 8 0 0 1 16 0v7M9 21v-4h6v4',
  mass: 'M6 8h12l3 13H3zM9 8a3 3 0 1 1 6 0',
  dims: 'M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
  cooler: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.5l3 2 3-2M9 20.5l3-2 3 2',
  stealth:
    'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 4.5 10 6-.5.8-1.6 2.2-3.2 3.5M6.6 6.6C4.4 8 2.6 10.6 2 12c1 1.5 5 6 10 6 1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  explore: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z',
  salvage: 'M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9M18.5 3v4h-4M5.5 21v-4h4',
  tractor: 'M3 9h4l7-4v14l-7-4H3zM17 9v6M20.5 7v10',
  // ship loadout: part power switch, locked part, gun mount
  power: 'M12 3v9M6.6 7.2a8 8 0 1 0 10.8 0',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  mount: 'M5 20h14M8 20v-4h8v4M12 16v-4M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
}
export type StatIcon = keyof typeof STAT_ICON

// decorative; the label next to it names it
export function StatGlyph({ name, size = 16 }: { name: StatIcon; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={STAT_ICON[name]} />
    </svg>
  )
}
