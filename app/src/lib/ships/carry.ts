// ground vehicles a ship carries, from the community wiki and official support pages
// (the game files only describe cargo grids)
type Carried = 'roc' | 'ursa' | 'nova'

const CARRY: Record<Carried, string[]> = {
  // the ROC was designed for medium ships with a ramp
  roc: [
    'drak-cutlass',
    'cnou-nomad',
    'misc-freelancer-max',
    'crus-star-runner',
    'orig-400i',
    'anvl-valkyrie',
    'anvl-carrack',
    'rsi-constellation-aquila',
    'crus-starlifter',
  ],
  // the Ursa was sized for the Constellation Aquila, and fits the big haulers
  ursa: ['rsi-constellation-aquila', 'anvl-carrack', 'crus-starlifter-c2', 'crus-starlifter-m2'],
  // the Nova tank needs a Hercules sized bay
  nova: ['crus-starlifter-c2', 'crus-starlifter-m2'],
}

// a variant shares its hull's bay, so match on the slug prefix
export function carries(slug: string, what: Carried): boolean {
  return CARRY[what].some((p) => slug === p || slug.startsWith(`${p}-`))
}
