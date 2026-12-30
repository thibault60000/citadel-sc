import { msg } from '@/i18n/runtime'
import type { BayFact, ModuleKind, ModulePrice } from './modules'

// ships the wiki and the store call modular with no module to fit in the game yet (concepts, in production, or only
// a part that comes off), shown as they stand
type NoteState = 'ingame' | 'store' | 'announced'

export interface NoteModule {
  id: string
  kind: ModuleKind
  name: string
  summary: string
  facts: BayFact[]
  price?: ModulePrice
  // store: sold but not playable
  state: NoteState
}

export interface ModularNote {
  id: string
  name: string
  maker: string
  slugs: string[]
  // FleetYards class name for the pictures, when the site has no sheet
  hull?: string
  // concept: sold, not built; partial: built, modules not swappable yet; announced: only said to be modular
  stage: 'concept' | 'partial' | 'announced'
  stageText: string
  intro: string
  // attach points of a grid (the Endeavor's 3 x 2)
  grid?: number
  // roles a swappable room could take
  roles?: string[]
  modules: NoteModule[]
}

export const MODULAR_NOTES: ModularNote[] = [
  {
    id: 'endeavor',
    name: 'MISC Endeavor',
    maker: 'MISC',
    slugs: [],
    hull: 'misc_endeavor',
    stage: 'concept',
    stageText: msg('En concept : vendu en boutique, pas encore jouable'),
    intro: msg(
      'Une plateforme scientifique et médicale : une grille de 3 × 2, six points d’attache pour des modules branchés par paires symétriques, de 2 × 1 ou 2 × 2 emplacements.',
    ),
    grid: 6,
    modules: [
      {
        id: 'end-bio',
        kind: 'bio',
        name: 'Biodome',
        price: { usd: '100 $' },
        state: 'store',
        summary: msg('De l’agriculture à bord : faire pousser de quoi se nourrir.'),
        facts: [
          { label: msg('Taille'), value: '2 × 1' },
          { label: msg('Limite'), value: msg('2 jeux, 4 dômes par vaisseau') },
        ],
      },
      {
        id: 'end-fuel',
        kind: 'fuel',
        name: 'Fuel',
        price: { usd: '35 $' },
        state: 'store',
        summary: msg('Du carburant en plus pour les missions longues.'),
        facts: [{ label: msg('Taille'), value: '2 × 1' }],
      },
      {
        id: 'end-research',
        kind: 'science',
        name: 'Research Bay',
        price: { usd: '45 $' },
        state: 'store',
        summary: msg('Du travail scientifique actif, pour en faire un revenu.'),
        facts: [{ label: msg('Taille'), value: '2 × 1' }],
      },
      {
        id: 'end-science',
        kind: 'science',
        name: 'General Science',
        price: { usd: '45 $' },
        state: 'store',
        summary: msg('Le traitement des données et leurs banques de stockage.'),
        facts: [{ label: msg('Taille'), value: '2 × 1' }],
      },
      {
        id: 'end-landing',
        kind: 'landing',
        name: 'Landing',
        price: { usd: '75 $' },
        state: 'store',
        summary: msg('Un hangar sous la coque : de la place pour plusieurs Cutlass Red, avec décontamination.'),
        facts: [
          { label: msg('Taille'), value: '2 × 1' },
          { label: msg('Limite'), value: msg('Un par vaisseau') },
        ],
      },
      {
        id: 'end-medical',
        kind: 'medbay',
        name: 'Medical Bay',
        price: { usd: '75 $' },
        state: 'store',
        summary: msg('Un hôpital avec blocs opératoires et salles de repos : pour soigner et réapparaître.'),
        facts: [
          { label: msg('Taille'), value: '2 × 2' },
          { label: msg('Limite'), value: msg('Un par vaisseau') },
        ],
      },
      {
        id: 'end-service',
        kind: 'crew',
        name: 'Service Equipment & Crew',
        price: { usd: '25 $' },
        state: 'store',
        summary: msg('Des quartiers pour embarquer plus de monde ou partir plus longtemps.'),
        facts: [{ label: msg('Taille'), value: '2 × 1' }],
      },
      {
        id: 'end-collider',
        kind: 'collider',
        name: 'Supercollider',
        price: { usd: '125 $' },
        state: 'store',
        summary: msg('Des laboratoires de surcadençage : on pousse les composants au-delà de leurs réglages.'),
        facts: [
          { label: msg('Taille'), value: '2 × 2' },
          { label: msg('Limite'), value: msg('Un par vaisseau') },
        ],
      },
      {
        id: 'end-telescope',
        kind: 'telescope',
        name: 'Telescope Array',
        price: { usd: '125 $' },
        state: 'store',
        summary: msg('Un observatoire mobile pour s’orienter et découvrir des points de saut.'),
        facts: [
          { label: msg('Taille'), value: '2 × 1' },
          { label: msg('Limite'), value: msg('Un par vaisseau') },
        ],
      },
    ],
  },
  {
    id: 'carrack',
    name: 'Anvil Carrack',
    maker: 'Anvil Aerospace',
    slugs: ['anvl-carrack', 'anvl-carrack-expedition'],
    stage: 'partial',
    stageText: msg('Les modules sont là, pas encore interchangeables'),
    intro: msg('Trois modules interchangeables sous la coque, pour adapter le vaisseau à un métier. Pour l’instant, ce sont les modules de cargo d’origine.'),
    modules: [
      {
        id: 'car-cargo',
        kind: 'cargo',
        name: 'Cargo',
        price: { stock: true },
        state: 'ingame',
        summary: msg('Les trois modules de série, des caissons de cargo. Depuis la 4.0.0 ils s’ouvrent, mais ne descendent pas encore.'),
        facts: [
          { label: msg('Modules'), value: '3' },
          { label: msg('Soute totale'), value: '456 SCU' },
        ],
      },
    ],
  },
  {
    id: 'caterpillar',
    name: 'Drake Caterpillar',
    maker: 'Drake Interplanetary',
    slugs: ['drak-caterpillar', 'drak-caterpillar-pirate'],
    stage: 'partial',
    stageText: msg('Le module de commande se détache, les modules de cargo pas encore'),
    intro: msg('Le Caterpillar s’appuie sur des modules de cargo « à la carte » et sur un module de commande qui se détache.'),
    modules: [
      {
        id: 'cat-command',
        kind: 'command',
        name: 'Command Module',
        price: { stock: true },
        state: 'ingame',
        summary: msg(
          'Un module qui se détache et opère seul depuis la 4.8.0 : poste d’observation pendant les transferts, ou vaisseau de secours. Ses armes ne servent que détaché.',
        ),
        facts: [
          { label: msg('Rayon tracteur'), value: 'S2' },
          { label: msg('Armes'), value: '2 × S3' },
        ],
      },
      {
        id: 'cat-cargo',
        kind: 'cargo',
        name: 'Cargo',
        price: { stock: true },
        state: 'announced',
        summary: msg(
          'Quatre baies latérales à monte-charge et une baie avant. On les dit interchangeables, mais le montage n’est pas décrit ; les ascenseurs ne sont pas finis.',
        ),
        facts: [
          { label: msg('Baies latérales'), value: '4 × 124 SCU' },
          { label: msg('Baie avant'), value: '80 SCU' },
        ],
      },
    ],
  },
  {
    id: 'vanguard',
    name: 'Aegis Vanguard Warden',
    maker: 'Aegis Dynamics',
    slugs: ['aegs-vanguard'],
    stage: 'announced',
    stageText: msg('Annoncé : une salle modulaire, rien de jouable décrit'),
    intro: msg(
      'Le Warden a une salle modulaire interchangeable qui change son rôle. Les Harbinger, Hoplite et Sentinel sont des vaisseaux à part, pas des modules.',
    ),
    roles: [
      msg('Éclaireur longue portée à saut'),
      msg('Patrouille et reconnaissance prolongées'),
      msg('Chasseur-bombardier et intercepteur'),
      msg('Commandement tactique'),
      msg('Guerre électronique'),
    ],
    modules: [],
  },
  {
    id: '600i',
    name: 'Origin 600i',
    maker: 'Origin Jumpworks',
    slugs: ['orig-600i', 'orig-600i-touring', 'orig-600i-executive-edition'],
    stage: 'announced',
    stageText: msg('Annoncé : la refonte prévoit des sections arrière modulaires'),
    intro: msg('La famille 600i se décline en trois versions. La refonte prévoit un module à l’arrière, propre à chaque version.'),
    modules: [
      {
        id: '600-explorer',
        kind: 'telescope',
        name: 'Explorer',
        state: 'announced',
        summary: msg(
          'Remplace le salon du Touring par une station de scan, avec un garage à rampe, de la soute en plus, une table de cartographie sur la passerelle et des emplacements utilitaires.',
        ),
        facts: [{ label: msg('Remplace'), value: msg('Le salon du Touring') }],
      },
    ],
  },
  {
    id: 'redeemer',
    name: 'Aegis Redeemer',
    maker: 'Aegis Dynamics',
    slugs: ['aegs-redeemer'],
    stage: 'announced',
    stageText: msg('Classé modulaire par le wiki, sans module décrit'),
    intro: msg('Le Redeemer fait partie des vaisseaux que CIG voulait rendre modulaires, mais aucun module n’est connu à ce jour.'),
    modules: [],
  },
]

export const noteFor = (slug: string) => MODULAR_NOTES.find((n) => n.slugs.includes(slug))
export const modularNote = (id: string) => MODULAR_NOTES.find((n) => n.id === id)

// weapon kits sold or built for a ship; not modules swapped on a bay, but the same idea
interface ModuleKit {
  id: string
  ship: string
  name: string
  state: 'store' | 'ingame' | 'none'
  usd?: string
  note?: string
}

export const KIT_STATE: Record<ModuleKit['state'], string> = { store: msg('En boutique'), ingame: msg('En jeu'), none: msg('Pas en vente') }

export const KITS: ModuleKit[] = [
  { id: 'idris-k', ship: 'Aegis Idris', name: 'Idris-K', state: 'store', usd: '300 $', note: msg('Kit d’armes, stock limité') },
  { id: 'idris-t', ship: 'Aegis Idris', name: 'Idris-T', state: 'store', usd: '420 $', note: msg('Kit d’armes, stock limité') },
  {
    id: 'hornet-heartseeker',
    ship: 'Anvil F7C Hornet Mk II',
    name: 'Heartseeker Upgrade Kit',
    state: 'store',
    usd: '30 $',
    note: msg('Vendu seulement à la Saint-Valentin'),
  },
]
