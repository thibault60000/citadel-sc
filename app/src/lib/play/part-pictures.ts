// pictures of a part that show something else, such as a namesake ship, vehicle or armour (« Nova » the
// quantum drive gets the Nova tank), a promo shot, a concept or another gun. Shared with the data repository
// (which takes the part's render instead) and src/lib/data (older snapshots)
export const WRONG_PART_PICTURE = new Set([
  'liberator-gun-1',
  'odyssey-quantum-2',
  'exodus-10-laser-beam-gun-10',
  'hyperion-quantum-1',
  'axiom-l-22-repeater-gun-2',
  'predator-scattergun-gun-3',
  'nova-quantum-2',
  'vulcan-quantum-1',
  'eclipse-power-2',
  'centurion-power-3',
  'citadel-shield-2',
  'guardian-shield-1',
  'hunter-radar-1',
])

// item renders are named after the game uuid, so they show the part itself, never a namesake
export const isPartRender = (src: string | null | undefined): boolean => Boolean(src && /^https:\/\/cstone\.space\/uifimages\//.test(src))
