// what grows and lies where on Nyx I: the biomes, the resources and the zones each one is found in
import { msg } from '@/i18n/runtime'

// in the order of the bits of zones.bin
const ZONES = [
  'granite1',
  'granite2',
  'limestone',
  'semi',
  'balanced',
  'arid',
  'loose',
  'grass',
  'swamp',
  'poplar',
  'berry',
  'pouch',
  'marok',
  'kopion',
  'grazer',
] as const
export type Zone = (typeof ZONES)[number]
export type PlaceKind = 'hub' | 'area' | 'science' | 'cave'
export interface MapPlace {
  // caves have no name in the game
  name: string | null
  kind: PlaceKind
  sector: string | null
  area: string | null
  lat: number
  lon: number
  biome: number
  // share (%) of the land within 20 km in each zone, in the order of ZONES
  zones: number[]
}
interface Sector {
  name: string
  biome: string
  lat: number
  lon: number
  mix: number[]
}
/** nyx1-map.json */
export interface NyxMap {
  zoneShare: Partial<Record<Zone, number>>
  biomeShare: Record<string, number>
  sectors: Sector[]
  places: MapPlace[]
}
/** the zone's bit in the raster */
export const zoneBit = (z: Zone) => ZONES.indexOf(z)

// in the order of the raster's biome plane; colours match the painted surface
export const BIOMES: { id: string; label: string; color: string; hint: string }[] = [
  { id: 'ocean', label: msg('Océan'), color: '#2a6076', hint: msg('Rien à récolter ni à miner sur le fond.') },
  { id: 'coast', label: msg('Plages et côtes'), color: '#cebc8c', hint: msg('Une bande étroite au ras de l’eau.') },
  { id: 'swamp', label: msg('Marais'), color: '#4e6848', hint: msg('Eau stagnante et brume au sol, en plaines basses et près des côtes.') },
  { id: 'desert', label: msg('Désert'), color: '#cea05c', hint: msg('Sable clair et rochers, plus de 30 °C, presque pas de pluie.') },
  { id: 'steppe', label: msg('Steppe'), color: '#aa985a', hint: msg('Herbe sèche et buissons, en bordure des déserts.') },
  { id: 'forest', label: msg('Forêt'), color: '#2c5430', hint: msg('Bouleaux et peupliers, au frais (2 à 22 °C), surtout loin de l’équateur.') },
  { id: 'meadow', label: msg('Prairie'), color: '#6a8642', hint: msg('Herbe verte à perte de vue, le paysage le plus courant.') },
  { id: 'open', label: msg('Terrain dégagé'), color: '#80745c', hint: msg('Sol nu, presque sans herbe ni arbres.') },
  { id: 'peaks', label: msg('Haute montagne'), color: '#e2e6e8', hint: msg('Au-dessus de 4 600 m : sommets, roche nue et froid.') },
  { id: 'ice', label: msg('Glace polaire'), color: '#c4d6de', hint: msg('Mer glacée autour des deux pôles.') },
]

export type Family = 'science' | 'ship' | 'ground' | 'fps'
export const FAMILIES: { id: Family; label: string }[] = [
  { id: 'science', label: msg('Missions scientifiques') },
  { id: 'ship', label: msg('Minage au vaisseau') },
  { id: 'ground', label: msg('Minage au véhicule') },
  { id: 'fps', label: msg('Minage à la main') },
]
export interface NyxResource {
  id: string
  // game name of a plant or animal material; an ore takes its name from the ore data
  name?: string
  family: Family
  zones: Zone[]
  where: string
  tip?: string
}
const LOOSE = msg('Parmi les rochers isolés. La carte montre les coins les plus rocheux, mais tu peux en croiser ailleurs.')
const GRANITE = msg('Sur les sols de granite.')
export const RESOURCES: NyxResource[] = [
  {
    id: 'sunset-berries',
    name: 'Sunset Berries',
    family: 'science',
    zones: ['berry'],
    where: msg('Buissons des régions fraîches : 2 à 20 °C, pluie modérée, pente douce. Jamais sous la neige ni dans les marais.'),
    tip: msg('Les buissons sont clairsemés : prévois un peu de marche entre deux.'),
  },
  {
    id: 'pouchweed',
    name: 'Pouchweed',
    family: 'science',
    zones: ['pouch'],
    where: msg('Marais chauds seulement : 25 à 40 °C, au ras de l’eau stagnante.'),
    tip: msg('Cherche au bord des mares, à moins de 3 m au-dessus de l’eau.'),
  },
  {
    id: 'gatala-fungi',
    name: 'Gatala Fungi',
    family: 'science',
    zones: ['poplar'],
    where: msg('Au pied des peupliers, en forêt fraîche (2 à 22 °C) et au-dessus de 20 m d’altitude.'),
    tip: msg('Cherche à pied, au pied et sur le tronc des grands arbres.'),
  },
  {
    id: 'heart-of-the-woods',
    name: 'Heart of the Woods',
    family: 'science',
    zones: ['poplar'],
    where: msg('Dans les mêmes forêts fraîches que les Gatala Fungi (2 à 22 °C).'),
    tip: msg('Les deux se cherchent au même endroit : prends les deux contrats ensemble.'),
  },
  {
    id: 'marok-gems',
    name: 'Marok Gem',
    family: 'science',
    zones: ['marok'],
    where: msg('Sur les maroks, des oiseaux qui volent au-dessus des forêts, des marais et des buissons chauds.'),
  },
  {
    id: 'kopion-horn',
    name: 'Kopion Horn',
    family: 'science',
    zones: ['kopion'],
    where: msg('Sur les kopions, dans les forêts et les hautes herbes entre 15 et 35 °C.'),
    tip: msg('Ils chassent en meute : reste près de ton vaisseau.'),
  },
  {
    id: 'grazer-egg',
    name: 'Quasi Grazer Egg',
    family: 'science',
    zones: ['grazer'],
    where: msg('Près des quasi grazers, dans presque toutes les prairies et les forêts.'),
  },
  { id: 'gold-ore', family: 'ship', zones: ['granite1', 'granite2'], where: GRANITE },
  { id: 'bexalite-raw', family: 'ship', zones: ['granite1', 'granite2'], where: GRANITE },
  { id: 'savrilium-ore', family: 'ship', zones: ['balanced'], where: msg('Sur les sols tempérés, mais très rare.') },
  { id: 'beryl-raw', family: 'ship', zones: ['loose'], where: LOOSE },
  { id: 'titanium-ore', family: 'ship', zones: ['semi'], where: msg('Sur les sols semi-arides.') },
  { id: 'agricium-ore', family: 'ship', zones: ['semi'], where: msg('Sur les sols semi-arides.') },
  { id: 'laranite-raw', family: 'ship', zones: ['semi'], where: msg('Sur les sols semi-arides.') },
  { id: 'aslarite-raw', family: 'ship', zones: ['limestone'], where: msg('Sur les sols calcaires.') },
  { id: 'torite-ore', family: 'ship', zones: ['granite1'], where: GRANITE },
  { id: 'hephaestanite-raw', family: 'ship', zones: ['granite1'], where: GRANITE },
  { id: 'quartz-raw', family: 'ship', zones: ['granite2'], where: GRANITE },
  { id: 'tin-ore', family: 'ship', zones: ['balanced'], where: msg('Sur les sols tempérés.') },
  { id: 'copper-ore', family: 'ship', zones: ['arid'], where: msg('Dans les déserts, sur les sols arides.') },
  { id: 'aluminium-ore', family: 'ship', zones: ['arid'], where: msg('Dans les déserts, sur les sols arides.') },
  { id: 'glacosite', family: 'ground', zones: ['loose'], where: LOOSE },
  { id: 'feynmaline', family: 'ground', zones: ['loose'], where: LOOSE },
  { id: 'aphorite', family: 'fps', zones: ['loose'], where: LOOSE },
  { id: 'dolivine', family: 'fps', zones: ['grass'], where: msg('Dans l’herbe, basse ou haute.') },
  { id: 'sadaryx', family: 'fps', zones: ['swamp'], where: msg('Près de l’eau stagnante des marais.') },
]

/** share (%) of the land around a place where these zones apply */
export const shareAt = (p: MapPlace, zones: Zone[]) =>
  Math.min(
    100,
    zones.reduce((n, z) => n + (p.zones[zoneBit(z)] ?? 0), 0),
  )
/** where to go for these zones: the settlements first, then the areas, best share of the land around them first */
export function bestPlaces(places: MapPlace[], zones: Zone[], n = 6): { place: MapPlace; share: number }[] {
  const all = places.flatMap((place) => (place.kind === 'cave' || !place.name ? [] : [{ place, share: shareAt(place, zones) }]))
  const order = (kind: PlaceKind) => all.filter((x) => x.place.kind === kind && x.share >= 20).sort((a, b) => b.share - a.share)
  const hubs = order('hub').slice(0, Math.ceil(n / 2))
  const taken = new Set(hubs.map((x) => x.place.area))
  return [...hubs, ...order('area').filter((x) => !taken.has(x.place.name))].slice(0, n)
}
