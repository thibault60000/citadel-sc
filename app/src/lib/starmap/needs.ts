// beginner vocabulary of the map: what a place offers, and the "I want to…" filters built on it
import type { Body, Place, Services } from './types'

// light place for the browser, with counts instead of lists and only the services it has
export interface PlaceLite {
  slug: string
  name: string
  kind: Place['kind']
  system: string
  body: string | null
  where: string
  image: string | null
  services: Partial<Services>
  claim: Place['claim']
  home: boolean
  ships: number
  rentals: boolean
  gear: number
  shops: number
}

export const lite = (p: Place): PlaceLite => ({
  slug: p.slug,
  name: p.name,
  kind: p.kind,
  system: p.system,
  body: p.body,
  where: p.where,
  image: p.image,
  services: Object.fromEntries(Object.entries(p.services).filter(([, on]) => on)) as Partial<Services>,
  claim: p.claim,
  home: p.home,
  ships: p.shipShop?.ships.length ?? 0,
  rentals: p.rentals,
  gear: p.gear,
  shops: p.shops.length,
})

// 24px stroke glyphs
export const GLYPH = {
  ship: 'M12 3 16 9l4 2-1 3-5 1v4l-2 2-2-2v-4l-5-1-1-3 4-2z',
  big: 'M3 13h18l-2 4H5zM6 13V9h12v4M9 9V6h6v3',
  capital: 'M2 14h20l-3 4H5zM4 14l2-5h12l2 5M8 9V6h8v3M11 6V3h2v3',
  cart: 'M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H6.2M9 20h.01M17 20h.01',
  key: 'M14 7a4 4 0 1 1-3.9 4.9L3 19v2h3v-2h2v-2h2l1.1-1.1A4 4 0 0 1 14 7zM15 9h.01',
  armor: 'M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z',
  home: 'M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10',
  bed: 'M3 18V7M3 13h18v5M21 18v-3a3 3 0 0 0-3-3h-7v1M7 11.5a1.5 1.5 0 1 0 0-.01',
  refinery: 'M4 20V10l5 3V10l5 3V6h6v14zM16 9h2M16 13h2',
  wrench: 'M14.7 6.3a4 4 0 0 0-5 5L4 17l3 3 5.7-5.7a4 4 0 0 0 5-5l-2.4 2.4-2.6-.6-.6-2.6z',
  fuel: 'M4 20V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15M3 20h12M6 8h6M14 9h2l2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3',
  trade: 'M7 7h13l-3-3M17 17H4l3 3',
  lift: 'M4 4h16v16H4zM9 9l3-3 3 3M9 15l3 3 3-3',
  crate: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
  shield: 'M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6zM9 12l2 2 4-4',
  pick: 'M14 4c3 0 5.5 1.5 7 4-2.5-1-5-1.3-7.5-.6M4 20l9-9M10 4c-3 0-5.5 1.5-7 4 2.5-1 5-1.3 7.5-.6',
  med: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
  food: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 2-2 7 0 9v9',
  shop: 'M4 9h16l-1-5H5zM5 9v11h14V9M9 20v-6h6v6',
} as const
export type Glyph = keyof typeof GLYPH

export const SERVICE: Record<keyof Services, { glyph: Glyph; hint: string }> = {
  hab: { glyph: 'bed', hint: 'Un lit pour se déconnecter sans risque et reprendre au même endroit' },
  refinery: { glyph: 'refinery', hint: 'Transformer le minerai brut en minerai pur, qui se vend bien plus cher' },
  cargo: { glyph: 'crate', hint: 'Entrepôt et contrats de transport' },
  clinic: { glyph: 'med', hint: 'Soins, et réapparition possible après une mort' },
  food: { glyph: 'food', hint: 'Boire et manger, pour garder la jauge au vert' },
  shops: { glyph: 'shop', hint: 'Armes, armures, vêtements, outils' },
  refuel: { glyph: 'fuel', hint: 'Plein d’hydrogène et de carburant quantique' },
  repair: { glyph: 'wrench', hint: 'Réparer la coque et réarmer les munitions' },
  trade: { glyph: 'trade', hint: 'Terminal pour acheter et revendre des marchandises' },
  freight: { glyph: 'lift', hint: 'Monter et descendre les caisses entre l’entrepôt et ton vaisseau' },
  armistice: { glyph: 'shield', hint: 'Armistice : armes bloquées, personne ne peut te tirer dessus' },
}

// the services in the game's own words, on the map and over the game: never translated
export const GAME_SERVICE: Record<keyof Services, string> = {
  hab: 'Habs',
  refinery: 'Refinery',
  cargo: 'Cargo Center',
  clinic: 'Clinic',
  food: 'Food & Drinks',
  shops: 'Shops',
  refuel: 'Refuel',
  repair: 'Repair',
  trade: 'Commodity Trading',
  freight: 'Freight Elevator',
  armistice: 'Armistice Zone',
}

export const CLAIM: Record<Place['claim'], { label: string; short: string; hint: string; glyph: Glyph }> = {
  none: { label: 'Pas de hangar', short: '—', hint: 'Impossible de sortir un vaisseau ici : il faut venir avec le sien', glyph: 'ship' },
  small: {
    label: 'Petits et moyens vaisseaux',
    short: 'S · M',
    hint: 'Plateformes de taille S et M : chasseurs, Cutlass, Freelancer…',
    glyph: 'ship',
  },
  large: {
    label: 'Jusqu’aux gros vaisseaux',
    short: 'S → L',
    hint: 'Hangars jusqu’à la taille L : Constellation, Caterpillar, Carrack…',
    glyph: 'big',
  },
  capital: {
    label: 'Tous, même les plus gros',
    short: 'S → XL',
    hint: 'Plateformes XL : les plus gros vaisseaux pilotables peuvent sortir ici',
    glyph: 'capital',
  },
}

export const KIND_LABEL: Record<Place['kind'], string> = { city: 'Ville', station: 'Station', outpost: 'Avant-poste' }
export const BODY_LABEL: Record<Body['kind'], string> = {
  star: 'Étoile',
  planet: 'Planète',
  moon: 'Lune',
  belt: 'Champ d’astéroïdes',
  site: 'Site de minage',
}

export interface Need {
  id: string
  label: string
  glyph: Glyph
  hint: string
  // places that answer the need; "mine" works on worlds instead
  test?: (p: PlaceLite) => boolean
}

export const NEEDS: Need[] = [
  {
    id: 'garer',
    label: 'Sortir un petit vaisseau',
    glyph: 'ship',
    hint: 'Au terminal de flotte (ASOP), on appelle un vaisseau qu’on possède. Il apparaît sur une plateforme ou dans un hangar.',
    test: (p) => p.claim !== 'none',
  },
  {
    id: 'gros',
    label: 'Sortir un gros vaisseau',
    glyph: 'big',
    hint: 'Un vaisseau de taille L ne rentre pas partout : il faut un hangar ou une plateforme L.',
    test: (p) => p.claim === 'large' || p.claim === 'capital',
  },
  {
    id: 'capital',
    label: 'Sortir un très gros vaisseau',
    glyph: 'capital',
    hint: 'Les vaisseaux de taille XL ne sortent qu’aux rares plateformes XL.',
    test: (p) => p.claim === 'capital',
  },
  {
    id: 'acheter',
    label: 'Acheter un vaisseau',
    glyph: 'cart',
    hint: 'Les concessions vendent des vaisseaux contre des aUEC gagnés en jeu.',
    test: (p) => p.ships > 0,
  },
  {
    id: 'louer',
    label: 'Louer un vaisseau',
    glyph: 'key',
    hint: 'Pour essayer un vaisseau quelques jours sans l’acheter.',
    test: (p) => p.rentals,
  },
  {
    id: 'equiper',
    label: 'Acheter armes et armures',
    glyph: 'armor',
    hint: 'Boutiques d’équipement : armes, armures, outils de minage, médicaments.',
    test: (p) => p.gear > 0 || p.shops > 0,
  },
  {
    id: 'habiter',
    label: 'Choisir sa résidence',
    glyph: 'home',
    hint: 'À la création du personnage, on choisit une ville de départ : on y réapparaît et on y retrouve ses affaires.',
    test: (p) => p.home,
  },
  {
    id: 'dormir',
    label: 'Dormir, se déconnecter',
    glyph: 'bed',
    hint: 'Se coucher dans une chambre (ou le lit de son vaisseau) avant de quitter le jeu, pour reprendre au même endroit.',
    test: (p) => Boolean(p.services.hab),
  },
  {
    id: 'raffiner',
    label: 'Raffiner du minerai',
    glyph: 'refinery',
    hint: 'Le minerai brut se dépose ici, il en ressort pur après un temps de traitement.',
    test: (p) => Boolean(p.services.refinery),
  },
  {
    id: 'reparer',
    label: 'Réparer et faire le plein',
    glyph: 'fuel',
    hint: 'Coque, munitions et carburant, à l’atterrissage, depuis l’app de maintenance.',
    test: (p) => Boolean(p.services.repair || p.services.refuel),
  },
  {
    id: 'vendre',
    label: 'Vendre une cargaison',
    glyph: 'trade',
    hint: 'Les terminaux de commerce achètent et vendent des marchandises.',
    test: (p) => Boolean(p.services.trade),
  },
  {
    id: 'securite',
    label: 'Être en sécurité',
    glyph: 'shield',
    hint: 'En zone d’armistice, personne ne peut tirer. Hors de ces zones, surtout à Pyro, prudence.',
    test: (p) => Boolean(p.services.armistice),
  },
  { id: 'miner', label: 'Miner', glyph: 'pick', hint: 'Les minerais que l’on trouve sur chaque planète, lune ou champ d’astéroïdes.' },
]

export const RARITY_LABEL: Record<string, string> = {
  legendary: 'Légendaire',
  epic: 'Épique',
  rare: 'Rare',
  uncommon: 'Peu commun',
  common: 'Commun',
  gem: 'Gemme',
}

export const METHOD_LABEL: Record<string, string> = { ship: 'Vaisseau', ground: 'Véhicule', fps: 'À la main' }
