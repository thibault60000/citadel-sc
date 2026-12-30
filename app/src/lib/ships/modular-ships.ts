// swappable modules of the modular ships, hand-kept from the community wiki, RSI's pages and the 4.10 leaks since the
// game files do not describe them. Shared by the page, the ship sheets and the tests
import { msg } from '@/i18n/runtime'
import type { Figures, ModularShip } from './modules'

const both = (f: Figures, g: Figures = f): Record<string, Figures> => ({ front: f, rear: g })
const sides = (f: Figures): Record<string, Figures> => ({ left: f, right: f })

export const MODULAR: ModularShip[] = [
  {
    id: 'retaliator',
    name: 'Aegis Retaliator',
    maker: 'Aegis Dynamics',
    slugs: ['aegs-retaliator'],
    slots: [
      { id: 'front', label: msg('Module avant'), short: msg('Avant'), port: 'S3', box: [26, 41, 20, 18], above: true },
      { id: 'rear', label: msg('Module arrière'), short: msg('Arrière'), port: 'S3', box: [50, 42, 22, 16] },
    ],
    plan: { w: 2000, h: 1220 },
    base: {},
    status: 'ingame',
    intro: msg(
      'Le bombardier lourd d’Aegis a deux baies modulaires, à l’avant et à l’arrière. On y monte ce que la mission demande : torpilles, cargo, ou rien.',
    ),
    leak: msg('Chaque module Retaliator passe à un volume de 200 SCU.'),
    swap: msg('Au hangar, depuis le gestionnaire d’équipement du vaisseau dans le mobiGlas : un module par baie, mélanges permis.'),
    modules: [
      {
        id: 'ret-empty',
        kind: 'empty',
        name: 'Unladen',
        price: { stock: true },
        fits: both({}),
        summary: msg('La baie reste vide : c’est la configuration de base du vaisseau.'),
        facts: [{ label: msg('Emplacement'), value: msg('Avant et arrière') }],
      },
      {
        id: 'ret-ordnance',
        kind: 'ordnance',
        name: 'Ordnance',
        price: { usd: '75 $ / 50 $', sides: msg('avant / arrière'), noShop: true },
        fits: both({ torpedoes: 4 }, { torpedoes: 2 }),
        summary: msg('Les baies de torpilles d’origine du Retaliator. Elles acceptent aussi des râteliers de bombes (kits d’armes).'),
        facts: [
          { label: msg('Torpilles, avant / arrière'), value: '4 / 2' },
          { label: msg('Râteliers de bombes S3, avant / arrière'), value: '64 / 48' },
          { label: msg('Râteliers de bombes S5, avant / arrière'), value: '8 / 8' },
        ],
      },
      {
        id: 'ret-cargo',
        kind: 'cargo',
        name: 'Cargo',
        price: { auec: '475 000 / 450 000', where: msg('Omega, New Babbage'), usd: '30 $ / 30 $', sides: msg('avant / arrière') },
        fits: both({ scu: 38 }, { scu: 36 }),
        summary: msg('Remplace les baies de bombes par une soute. Une plateforme élévatrice descend au sol pour charger et décharger.'),
        facts: [{ label: msg('Soute, avant / arrière'), value: '38 / 36 SCU' }],
      },
      {
        id: 'ret-troops',
        kind: 'troops',
        name: 'Dropship',
        price: { usd: '75 $' },
        fits: { front: { troopers: 12 } },
        planned: true,
        summary: msg('Un module de largage : jusqu’à 12 soldats, qui descend au sol, avec du stockage d’armes et de munitions.'),
        facts: [
          { label: msg('Soldats'), value: '12' },
          { label: msg('Emplacement'), value: msg('Avant seulement') },
        ],
      },
      {
        id: 'ret-crew',
        kind: 'crew',
        name: 'Personnel',
        price: { usd: '25 $ / 25 $', sides: msg('avant / arrière') },
        fits: both({}),
        planned: true,
        summary: msg('Cuisine et confort pour les longs déploiements.'),
        facts: [{ label: msg('Emplacement'), value: msg('Avant et arrière') }],
      },
    ],
    start: 'bomber',
    presets: [
      { id: 'bomber', label: msg('Bombardier'), pick: { front: 'ret-ordnance', rear: 'ret-ordnance' } },
      { id: 'hauler', label: msg('Cargo'), pick: { front: 'ret-cargo', rear: 'ret-cargo' } },
      { id: 'mixed', label: msg('Mixte'), pick: { front: 'ret-ordnance', rear: 'ret-cargo' } },
      { id: 'bare', label: msg('Nu'), pick: { front: 'ret-empty', rear: 'ret-empty' } },
    ],
  },
  {
    id: 'apollo',
    name: 'RSI Apollo',
    maker: 'Roberts Space Industries',
    slugs: ['rsi-apollo-triage', 'rsi-apollo-medivac', 'rsi-apollo-triage-collector-stealth'],
    slots: [
      // nose to the left: the port side is the bottom of the picture
      { id: 'left', label: msg('Salle de gauche'), short: msg('Gauche'), port: 'S3', box: [30, 60, 28, 13] },
      { id: 'right', label: msg('Salle de droite'), short: msg('Droite'), port: 'S3', box: [30, 27, 28, 13], above: true },
    ],
    plan: { w: 2000, h: 1697 },
    // the two cargo rooms, 16 SCU each
    base: { scu: 32 },
    status: 'ingame',
    intro: msg(
      'L’hôpital volant de RSI a deux salles médicales interchangeables, une de chaque côté. Plus le lit est avancé, moins il en tient : un lit T1, deux T2 ou trois T3 par salle.',
    ),
    leak: msg('Chaque module Apollo passe à un volume de 180 SCU.'),
    modules: [
      {
        id: 'apo-t1',
        kind: 'medbay',
        tier: 1,
        name: 'Apollo Tier 1',
        price: { auec: '2 000 000', where: msg('Teach’s Levski, Nyx'), sides: msg('par salle') },
        fits: sides({ bed1: 1 }),
        summary: msg(
          'Le lit le plus avancé : il soigne toutes les blessures, même les plus graves, et peut te faire réapparaître très loin de là où tu es mort.',
        ),
        facts: [
          { label: msg('Lits par salle'), value: '1' },
          { label: msg('Soigne'), value: msg('Tout, blessures graves comprises') },
          { label: msg('Réapparition jusqu’à'), value: '750 000 000 km' },
        ],
      },
      {
        id: 'apo-t2',
        kind: 'medbay',
        tier: 2,
        name: 'Apollo Tier 2',
        price: { auec: '1 000 000', where: msg('Teach’s Levski, Nyx'), sides: msg('par salle') },
        fits: sides({ bed2: 2 }),
        summary: msg('Stabilise les patients et soigne les blessures moyennes.'),
        facts: [
          { label: msg('Lits par salle'), value: '2' },
          { label: msg('Soigne'), value: msg('Blessures moyennes') },
          { label: msg('Réapparition jusqu’à'), value: '8 000 km' },
        ],
      },
      {
        id: 'apo-t3',
        kind: 'medbay',
        tier: 3,
        name: 'Apollo Tier 3',
        price: { stock: true, auec: '500 000', where: msg('Teach’s Levski, Nyx'), sides: msg('par salle') },
        fits: sides({ bed3: 3 }),
        summary: msg('Le lit le plus courant : il stabilise les patients et soigne les blessures légères. C’est le module de série.'),
        facts: [
          { label: msg('Lits par salle'), value: '3' },
          { label: msg('Soigne'), value: msg('Blessures légères') },
          { label: msg('Réapparition jusqu’à'), value: '50 km' },
        ],
      },
    ],
    start: 'capacity',
    presets: [
      { id: 'icu', label: msg('Soins intensifs'), pick: { left: 'apo-t1', right: 'apo-t1' } },
      { id: 'balanced', label: msg('Équilibré'), pick: { left: 'apo-t2', right: 'apo-t2' } },
      { id: 'capacity', label: msg('Capacité'), pick: { left: 'apo-t3', right: 'apo-t3' } },
      { id: 'triage', label: msg('Tri'), pick: { left: 'apo-t1', right: 'apo-t3' } },
    ],
  },
  {
    id: 'aurora-mk2',
    name: 'RSI Aurora Mk II',
    maker: 'Roberts Space Industries',
    slugs: ['rsi-aurora-mk2'],
    slots: [{ id: 'rear', label: msg('Module arrière'), short: msg('Arrière'), port: 'S1', box: [60, 43, 23, 14] }],
    plan: { w: 1709, h: 2000 },
    // the hull's own hold
    base: { scu: 2 },
    status: 'ingame',
    intro: msg('Pour la première fois dans la gamme Aurora, une section arrière interchangeable : une spécialisation simple, sans changer de vaisseau.'),
    swap: msg('Le module se monte et se détache au rayon tracteur personnel, ou depuis le gestionnaire d’équipement du mobiGlas.'),
    modules: [
      {
        id: 'aur-none',
        kind: 'empty',
        name: 'Sans module',
        price: { stock: true },
        fits: { rear: {} },
        summary: msg('La section arrière reste nue : le vaisseau de base, avec sa petite soute.'),
        facts: [{ label: msg('Soute'), value: '2 SCU' }],
      },
      {
        id: 'aur-cargo',
        kind: 'cargo',
        name: 'TS · Cargo',
        price: { auec: '19 000', where: msg('25 boutiques, dans Stanton, Pyro et Nyx'), usd: '10 $' },
        fits: { rear: { scu: 6 } },
        summary: msg('Une soute en plus à l’arrière, pour passer de 2 à 8 SCU.'),
        facts: [
          { label: msg('Soute en plus'), value: '6 SCU' },
          { label: msg('Soute totale'), value: '8 SCU' },
        ],
      },
      {
        id: 'aur-combat',
        kind: 'combat',
        name: 'DM · Combat',
        price: { auec: '44 000', where: msg('11 boutiques, dans Stanton, Pyro et Nyx'), usd: '10 $' },
        fits: { rear: { missiles: 8, shield: 1 } },
        summary: msg('Des râteliers de missiles et un générateur de bouclier de plus : l’Aurora devient un petit chasseur.'),
        facts: [
          { label: msg('Râteliers de missiles S2'), value: '8' },
          { label: msg('Générateur de bouclier S1 en plus'), value: '1' },
        ],
      },
    ],
    start: 'none',
    presets: [
      { id: 'none', label: msg('Nu'), pick: { rear: 'aur-none' } },
      { id: 'cargo', label: msg('Cargo'), pick: { rear: 'aur-cargo' } },
      { id: 'combat', label: msg('Combat'), pick: { rear: 'aur-combat' } },
    ],
  },
  {
    id: 'galaxy',
    name: 'RSI Galaxy',
    maker: 'Roberts Space Industries',
    slugs: ['rsi-galaxy'],
    hull: 'rsi_galaxy',
    slots: [{ id: 'center', label: msg('Module central'), short: msg('Central'), port: 'XL' }],
    // the rear hangar: 64 SCU before any module (4.10.3 notes)
    base: { scu: 64 },
    status: 'ingame',
    intro: msg(
      'En jeu depuis la 4.10.3 (12 novembre) : un module central au choix, un seul à la fois, une soute géante ou un hôpital, avec un hangar arrière de 64 SCU qui répare, ravitaille et réarme les petits vaisseaux. La raffinerie et d’autres modules viendront avec leur gameplay.',
    ),
    swap: msg(
      'Pour changer de module : dans un lieu équipé, comme les ateliers Cousin Crow’s. Le Galaxy porte toujours un module : sans module acheté, un module de base ferme le pont central, sans monte-charge.',
    ),
    modules: [
      {
        id: 'gal-base',
        kind: 'empty',
        name: 'Base',
        price: { stock: true },
        fits: { center: {} },
        summary: msg(
          'Le module livré avec le vaisseau quand aucun autre n’est monté : il ferme le pont central, sans soute ni monte-charge. Les véhicules ne montent qu’au rayon tracteur, et seul reste le hangar arrière de 64 SCU.',
        ),
        facts: [{ label: msg('Soute totale'), value: '64 SCU' }],
      },
      {
        id: 'gal-cargo',
        kind: 'cargo',
        name: 'Cargo',
        price: { usd: '70 $' },
        fits: { center: { scu: 656 } },
        summary: msg(
          'Une soute de 656 SCU, qui porte le Galaxy à 720 SCU avec son hangar, un monte-charge industriel et deux consoles de rayon tracteur pour charger et décharger.',
        ),
        facts: [
          { label: msg('Soute en plus'), value: '656 SCU' },
          { label: msg('Soute totale'), value: '720 SCU' },
          { label: msg('Grilles'), value: msg('2 × 256 SCU, et 144 SCU sur le monte-charge') },
        ],
        // RSI_Galaxy_CargoGrid_Module (left, right) and RSI_Galaxy_CargoGrid_Lift
        hold: [
          { w: 4, h: 4, l: 16, box: 32, n: 2, names: ['module/cargo_grid_left', 'module/cargo_grid_right'] },
          { w: 6, h: 2, l: 12, box: 32, n: 1, names: ['module/lift/cargo_grid'] },
        ],
      },
      {
        id: 'gal-med',
        kind: 'medbay',
        name: 'Med Bay',
        price: { usd: '90 $' },
        fits: { center: { scu: 4, bed1: 2, bed2: 3, bed3: 3 } },
        summary: msg(
          'Un hôpital de campagne : huit lits du T1 au T3, et un monte-charge revu pour faire entrer les véhicules médicaux. C’est la seule installation médicale du Galaxy.',
        ),
        facts: [
          { label: msg('Lits T1'), value: '2' },
          { label: msg('Lits T2'), value: '3' },
          { label: msg('Lits T3'), value: '3' },
          { label: msg('Réserve'), value: '4 SCU' },
        ],
        // RSI_Galaxy_CargoGrid_Module_Medical: the supply room
        hold: [{ w: 1, h: 2, l: 2, box: 4, n: 1, names: ['module/storage_grid'] }],
      },
      {
        id: 'gal-refinery',
        kind: 'refinery',
        name: 'Refinery',
        price: { usd: '80 $' },
        fits: { center: { reactors: 2 } },
        planned: true,
        summary: msg(
          'Pas encore en jeu : il arrivera avec le gameplay du raffinage embarqué. Charge et décharge les minerais des Prospector et autres vaisseaux de minage, avec du stockage de matières brutes et raffinées. Moins de tâches à la fois, mais de plus grosses quantités.',
        ),
        facts: [{ label: msg('Réacteurs de raffinage'), value: msg('2, plus grands que ceux de l’Expanse') }],
      },
      {
        id: 'gal-build',
        kind: 'build',
        name: 'Base Building',
        fits: { center: {} },
        planned: true,
        summary: msg('Un drone de construction de grandes bases : des structures jusqu’à la taille Large. Annoncé à la CitizenCon 2953.'),
        facts: [],
      },
      {
        id: 'gal-factory',
        kind: 'build',
        name: 'Manufacturing',
        fits: { center: {} },
        planned: true,
        summary: msg('Un module de fabrication, confirmé par CIG sur Spectrum, sans autre détail.'),
        facts: [],
      },
    ],
    start: 'cargo',
    presets: [
      { id: 'cargo', label: msg('Cargo'), pick: { center: 'gal-cargo' } },
      { id: 'hospital', label: msg('Hôpital'), pick: { center: 'gal-med' } },
      { id: 'base', label: msg('Base'), pick: { center: 'gal-base' } },
    ],
  },
]

// when the ship's sources say nothing more precise
export const SWAP_DEFAULT = msg(
  'Pour changer de module : au hangar, ouvre le gestionnaire d’équipement du vaisseau dans le mobiGlas et choisis un module par emplacement.',
)

export const modularShip = (id: string) => MODULAR.find((m) => m.id === id)
export const modularFor = (slug: string) => MODULAR.find((m) => m.slugs.includes(slug))
