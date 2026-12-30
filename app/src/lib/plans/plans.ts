// in-game plans of places (a city district, a platform), rooms sampled from the kiosk maps into a 3D grid
// (data-snapshot/plans-grid.json) and shown on the place's sheet with the contested zones'
// 3D view. Marker positions are fractions of the map picture, read on the kiosk
import { msg } from '@/i18n/runtime'
import type { Marker, MarkerKind } from '@/lib/contested/style'

interface PlanSource {
  label: string
  url?: string
}

interface PlanDef {
  id: string
  // /map/<place>
  place: string
  name: string
  kicker: string
  blurb: string
  source: PlanSource
  // rooms drawn by hand on the kiosk (names, stops)
  markers: Marker[]
}

// floor stored as runs [row, first cell, cells, height], marks found by colour
export interface PlanGridFile {
  cols: number
  rows: number
  left: number
  top: number
  sx: number
  sy: number
  runs: [number, number, number, number][]
  routes: [number, number, string][]
  containers?: [number, number][]
  medbeds?: [number, number][]
}

const pin =
  (w: number, h: number) =>
  (kind: MarkerKind, label: string, x: number, y: number, note?: string): Marker => ({ kind, label, x: x / w, y: y / h, note })

// the three platforms are drawn on 2000 px wide copies
const bw = pin(2000, 1125)
const hm = pin(2000, 1125)
const sk = pin(2000, 1114)
// the L19 kiosk, a screenshot 1247 px wide
const l19 = pin(1247, 893)
// the Area 18 landing zone map, 1600 px wide (read on a reduced copy of the 8000 px picture)
const a18 = pin(1600, 900)

const WIKI = 'https://starcitizen.tools/File:'

/** @public used by the data repo (la-citadelle-donnees) */
export const PLANS: PlanDef[] = [
  {
    id: 'brushwood',
    place: 'orison',
    name: msg('Plateforme Brushwood'),
    kicker: 'Inspiration Park',
    blurb: msg(
      'Le centre de vente de Crusader pour les vaisseaux civils et de transport : suites, salons, restaurants et vitrines de vaisseaux sur huit emplacements.',
    ),
    source: { label: msg('Plan de la borne, Star Citizen 3.17.2, via le wiki communautaire'), url: `${WIKI}Brushwood-platform-map.jpg` },
    markers: [
      bw('area', 'BWD-A', 1370, 125),
      bw('area', 'BWD-B', 1262, 218),
      bw('area', 'BWD-C', 1405, 175),
      bw('area', 'BWD-D', 1622, 252),
      bw('area', 'BWD-E', 1310, 347),
      bw('area', 'BWD-F', 1298, 635),
      bw('area', 'BWD-G', 1465, 580),
      bw('area', 'BWD-H', 1622, 524),
      bw('metro', msg('Arrêt de tram nord'), 1346, 198, msg('Le plan indique « To / From Brushwood Platform » ; la ligne part vers l’ouest.')),
      bw('metro', msg('Tram vers Hartmoore'), 1221, 388),
    ],
  },
  {
    id: 'hartmoore',
    place: 'orison',
    name: msg('Plateforme Hartmoore'),
    kicker: 'Inspiration Park',
    blurb: msg('Le centre de vente de Crusader pour les vaisseaux de sécurité et de défense, sur neuf emplacements.'),
    source: { label: msg('Plan de la borne, Star Citizen 3.17.2, via le wiki communautaire'), url: `${WIKI}Hartmoore-platform-map.jpg` },
    markers: [
      hm('area', 'HMR-A', 1540, 175),
      hm('area', 'HMR-B', 1322, 288),
      hm('area', 'HMR-C', 1238, 363),
      hm('area', 'HMR-D', 1498, 347),
      hm('area', 'HMR-E', 1280, 518),
      hm('area', 'HMR-F', 1507, 482),
      hm('area', 'HMR-G', 1410, 611),
      hm('area', 'HMR-H', 1585, 621),
      hm('area', 'HMR-I', 1627, 688),
      hm('metro', msg('Tram vers Solanki'), 1456, 193),
      hm('metro', msg('Tram vers Brushwood'), 1413, 648),
    ],
  },
  {
    id: 'solanki',
    place: 'orison',
    name: msg('Plateforme Solanki'),
    kicker: 'Inspiration Park',
    blurb: msg(
      'Le centre d’accueil et d’enregistrement de tous les visiteurs d’Inspiration Park, et le point de départ des trams vers les autres plateformes.',
    ),
    source: { label: msg('Plan de la borne, Star Citizen 3.17.2, via le wiki communautaire'), url: `${WIKI}Solanki-platform-map.jpg` },
    markers: [
      sk('area', 'SNK-A', 1224, 243),
      sk('area', 'SNK-B', 1358, 278),
      sk('area', 'SNK-C', 1222, 460),
      sk('area', 'SNK-D', 1527, 378),
      sk('metro', msg('Tram vers Brushwood'), 1460, 527),
      sk('metro', msg('Tram vers Hartmoore'), 1299, 726),
      sk('metro', msg('Tram vers le Crusader Showroom'), 1216, 929),
    ],
  },
  {
    id: 'area18',
    place: 'area-18',
    name: msg('Area 18, plan du quartier'),
    kicker: 'Area 18',
    blurb: msg(
      'Le centre d’Area 18 : la place centrale, les boutiques et services des couloirs, et le spatioport Riker Memorial relié par le tram, d’après le plan officiel de la zone d’atterrissage.',
    ),
    source: {
      label: msg('Plan de la zone d’atterrissage, Invictus Launch Week 2955, via le wiki communautaire'),
      url: `${WIKI}Invictus_2955_-_Area_18_Map.jpg`,
    },
    markers: [
      a18('area', msg('Place centrale'), 850, 483, msg('Le grand hall octogonal au centre du quartier.')),
      a18('shop', msg('Vêtements'), 648, 255, msg('L’icône du plan est un t-shirt.')),
      a18('shop', msg('Munitions'), 718, 315),
      a18('shop', msg('Atelier'), 520, 550, msg('L’icône du plan est une clé à molette.')),
      a18('shop', msg('Vaisseaux'), 430, 413),
      a18('office', msg('Information'), 850, 368, msg('L’icône du plan est un guichet.')),
      a18('office', msg('Dépôt et retrait'), 1000, 490),
      a18('medbed', msg('Soins'), 703, 540, msg('L’icône du plan est une croix médicale.')),
      a18('metro', msg('Tram vers Riker Memorial'), 655, 742),
      a18('metro', msg('Tram vers le Bevic Convention Center'), 988, 730),
      a18('metro', msg('Arrêt du tram, Riker Memorial'), 1190, 170),
      a18('area', 'Riker Memorial Spaceport', 1400, 130, msg('Le spatioport d’Area 18, relié au quartier par le tram.')),
    ],
  },
  {
    id: 'l19',
    place: 'lorville',
    name: msg('Quartier L19'),
    kicker: 'Lorville',
    blurb: msg(
      'Le quartier des ouvriers de Lorville : les couloirs entre les stations de métro, les habitations, les bars et les boutiques, d’après la borne du quartier.',
    ),
    source: { label: msg('Plan de la borne L19, relevé en jeu') },
    markers: [
      l19('here', msg('Tu es ici'), 638, 247, msg('L’emplacement de la borne sur le plan.')),
      l19('residence', 'L19 Residences', 800, 217),
      l19('metro', 'Metro · Spaceport Line', 889, 277, msg('Metro Center, vers le spatioport Teasa.')),
      l19('metro', 'Metro · Perimeter East', 917, 382, msg('Metro Center, Perimeter Line East, vers les portes de la ville.')),
      l19('metro', 'Metro · Perimeter West', 816, 520, msg('Metro Center, Perimeter Line West, vers les portes de la ville.')),
      l19('metro', 'Leavsden Station', 259, 490, msg('Central Line, vers le Central Business District.')),
      l19('shop', 'Tammany & Sons', 540, 311),
      l19('office', 'Romin Office', 582, 355),
      l19('bar', 'M&V Bar', 561, 517),
      l19('medbed', 'Maria Pure of Heart', 747, 507, msg('Soins : l’icône du plan est une croix.')),
      l19('disposal', 'Reclamation Disposal', 611, 664),
    ],
  },
]

export const plansFor = (place: string) => PLANS.filter((p) => p.place === place)

// runs back to cells for the 3D view, [x, y, 1 dim | 2 bright | 3 brightest]
export function expandRuns(runs: PlanGridFile['runs']): [number, number, number][] {
  const out: [number, number, number][] = []
  for (const [y, x0, n, h] of runs) for (let x = x0; x < x0 + n; x += 1) out.push([x, y, h])
  return out
}

// marks found by colour on the picture (platform containers and medbeds), as markers
export function markedFrom(grid: PlanGridFile): Marker[] {
  return [
    ...(grid.medbeds ?? []).map(([x, y]): Marker => ({ kind: 'medbed', label: msg('Lit médical'), x, y })),
    ...(grid.containers ?? []).map(([x, y]): Marker => ({ kind: 'container', label: msg('Conteneur'), x, y })),
  ]
}
