// ships sold but not in the game yet, built from FleetYards rows. The notes are hand-kept from the maker's pages and
// the community wiki, since the game files say nothing of them
import { msg } from '@/i18n/runtime'
import { NOTES, type ConceptNote } from './concept-notes'
import type { FleetyardsShipRow } from './crosscheck'
import type { Ship } from './types'

export const isConcept = (s: Pick<Ship, 'status'>) => /concept/i.test(s.status ?? '')

const CAREER: Record<string, string> = {
  combat: 'Combat',
  competition: 'Competition',
  exploration: 'Exploration',
  ground: 'Ground',
  industrial: 'Industrial',
  multi: 'Multi-Role',
  support: 'Support',
  transport: 'Transporter',
}

// the site's six sizes, from FleetYards' size and landing pad
function sizeOf(size: string | null, dock: string | null): number | null {
  if (size === 'capital' || dock === 'capital') return 6
  if (dock === 'extra_large') return 5
  if (size === 'large') return 4
  if (size === 'medium') return 3
  if (size === 'small') return 2
  return size === 'vehicle' ? 1 : null
}

// announced size (length, beam, height in m), used where the maker's sheet and the wiki agree and FleetYards' measure
// of the 3D model (turrets and gear included) is off by more than 5 %. Merchantman, Kraken, Orion, E1 Spirit and
// Legionnaire are left out, their sources all disagree
const OFFICIAL_DIMS: Record<string, [number, number, number]> = {
  rsi_galaxy: [110, 60, 22],
  anvl_liberator: [119, 67, 25],
  misc_odyssey: [140, 90, 35],
  aegs_nautilus: [125, 72, 21.6],
  anvl_crucible: [90, 50, 20],
  misc_hull_d: [209, 70, 70],
  misc_hull_e: [372, 104, 104],
  misc_expanse: [35.5, 21.2, 10.7],
  rsi_arrastra: [124, 64, 21],
  orig_g12: [7.2, 5.8, 2.7],
  orig_g12a: [7.2, 5.8, 2.7],
  orig_g12r: [7.2, 5.8, 2.7],
  tmbl_ranger_cv: [3.7, 2, 2],
  tmbl_ranger_rc: [3.7, 2, 2],
  tmbl_ranger_tr: [3.7, 2, 2],
}

export const conceptNote = (className: string | null | undefined): ConceptNote | undefined => (className ? NOTES[className.toLowerCase()] : undefined)

function officialDims(r: FleetyardsShipRow) {
  const d = OFFICIAL_DIMS[r.className.toLowerCase()]
  return d ? { length: d[0], beam: d[1], height: d[2] } : null
}

export function conceptShip(r: FleetyardsShipRow, all: Ship[]): Ship {
  const c = r.concept!
  const note = conceptNote(r.className)
  const lent = c.loaners.map((name) => ({ name, ship: all.find((s) => s.nameEn === name || s.nameEn.endsWith(` ${name}`)) }))
  return {
    slug: r.className.toLowerCase().replace(/_/g, '-'),
    name: note?.name ?? r.name,
    nameEn: note?.name ?? r.name,
    className: r.className,
    manufacturer: c.maker,
    makerCode: r.makerCode,
    career: (c.classification && CAREER[c.classification]) ?? note?.career ?? null,
    role: note?.role ?? null,
    size: sizeOf(c.size, c.dock),
    kind: r.ground ? 'ground' : 'ship',
    status: note?.released ? 'flight-ready' : 'in-concept',
    concept: { store: c.store, sales: c.sales, gallery: c.images, loanerNames: lent.filter((l) => !l.ship).map((l) => l.name) },
    wikelo: false,
    msrp: c.price,
    description: note?.summary ?? null,
    images: r.image ? [r.image] : c.images.slice(0, 1),
    dims: officialDims(r) ?? (r.length && r.beam && r.height ? { length: r.length, beam: r.beam, height: r.height } : null),
    mass: r.mass,
    crew: { min: null, max: r.crew },
    cargo: note?.noCargo ? null : r.cargo,
    storage: null,
    // FleetYards reads the speeds of a released ship from the game before the site's data has it
    speed: note?.released && r.scmSpeed ? { scm: r.scmSpeed, max: r.maxSpeed, boost: null, toScm: null } : null,
    agility: null,
    quantum: null,
    fuel: null,
    hull: null,
    armor: null,
    shield: null,
    signature: null,
    dps: { pilot: null, turret: null, alpha: null, missiles: null },
    turrets: { manned: 0, remote: 0 },
    weapons: [],
    missiles: [],
    countermeasures: 0,
    components: [],
    utility: [],
    buy: [],
    rent: [],
    insurance: null,
    loaners: lent.flatMap((l) => (l.ship ? [l.ship.slug] : [])),
  } as Ship
}

// for a ship flown in the game but not yet in its files
export const RELEASED_NOTICE = msg(
  'En jeu depuis la {patch} ({date}). Ses chiffres de jeu (vitesses, bouclier, armement) arrivent ici dès que les fichiers du jeu sont analysés : en attendant, voici ceux annoncés par le constructeur et les notes de version.',
)

// shown on every concept page
export const CONCEPT_NOTICE = msg(
  'Ce vaisseau n’est pas encore jouable. Ses chiffres et ses capacités sont ceux annoncés par le constructeur : ils peuvent changer avant sa sortie.',
)
