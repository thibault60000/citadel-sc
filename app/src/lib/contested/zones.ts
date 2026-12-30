// Pyro contested zones from the community maps; rooms and routes come from data-snapshot/contested-grid.json.
// Marker positions are pixels on a 1900 px wide copy of each map, turned into fractions
import { hideImages } from '../images/registry'
import type { ContestedZone, Level, Marker, MarkerKind } from './style'

export * from './style'

const M = 'https://media.starcitizen.tools'

const at =
  (w: number, h: number) =>
  (kind: MarkerKind, label: string, x: number, y: number, note?: string): Marker => ({
    kind,
    label,
    x: x / w,
    y: y / h,
    note,
  })
const lv =
  (w: number, h: number) =>
  (x0: number, y0: number, x1: number, y1: number, z: number, name: string): Level => ({
    x0: x0 / w,
    y0: y0 / h,
    x1: x1 / w,
    y1: y1 / h,
    z,
    name,
  })

const cm = at(1900, 1232)
const cmL = lv(1900, 1232)
const ob = at(1900, 1326)
const obL = lv(1900, 1326)
const ru = at(1900, 1326)
const ruL = lv(1900, 1326)
const hx = at(1900, 1819)
const hxL = lv(1900, 1819)
const sv = at(1900, 1819)
const svL = lv(1900, 1819)

export const ZONES: ContestedZone[] = hideImages([
  {
    slug: 'supervisor',
    name: 'Bases Supervisor',
    kicker: 'Étape 0 · cartes rouges',
    where: 'PYAM-SUPVISR-3-4 et 3-5, points de Lagrange L4 / L5 de Bloom',
    summary: 'Deux bases dans des astéroïdes, seules sources des cartes rouges Supervisor. Sans elles, impossible d’aller chercher les cartes mères 1, 4 et 7.',
    cover: `${M}/thumb/f/f3/PYAM-SUPVISR-3-4_asteroid_base%2C_Pyro.jpg/900px-PYAM-SUPVISR-3-4_asteroid_base%2C_Pyro.jpg.webp?d9trf`,
    boards: [],
    needs: ['1 fusible (sur place)'],
    levels: [svL(800, 680, 1010, 800, 1.2, 'Salle de l’imprimante')],
    markers: [
      sv('access', 'Sas d’entrée', 1187, 1556),
      sv('danger', 'PNJ dans les couloirs', 1100, 1060),
      sv('fuse', 'Fusible', 1458, 1181, 'Récupère-le au fond du couloir est.'),
      sv('fuse', 'Porte à fusible', 893, 888),
      sv('printer-red', 'Imprimante carte rouge', 893, 755, 'Recharge de 30 min entre deux cartes.'),
      sv('extract', 'Passage secret / sortie', 1018, 736, 'Monte sur les deux caisses, saute sur le rebord, puis tout droit et à gauche.'),
      sv('area', 'Dortoirs', 1030, 874),
      sv('area', 'Labo de drogue', 1218, 853),
    ],
    steps: [
      {
        title: 'Trouver la base',
        text: [
          'Les bases n’apparaissent pas dans la recherche de la carte stellaire : zoome manuellement sur le marqueur PYR3 L4 ou L5 (ou double-clique dessus) pour faire apparaître PYAM-SUPVISR-3-4 / 3-5.',
        ],
      },
      {
        title: 'Traverser la base',
        text: [
          'Entre par le sas au sud et remonte le couloir principal : des PNJ gardent les couloirs.',
          'Va chercher le fusible au bout de la branche est, puis ouvre la porte à fusible au nord-ouest.',
        ],
      },
      {
        title: 'Imprimer la carte rouge',
        text: [
          'L’imprimante est dans une salle fermée : grimpe sur les deux caisses, fais demi-tour, saute sur le rebord puis passe par le conduit au plafond.',
          'Imprime la carte (30 min de recharge par imprimante), puis ressors par la porte latérale ou en te laissant tomber dans le vide sanitaire.',
        ],
      },
    ],
    tips: ['Imprime une carte par membre du groupe si tu peux attendre : chaque porte rouge en consomme une.', 'Les deux bases ont le même plan.'],
  },
  {
    slug: 'checkmate',
    name: 'Checkmate',
    kicker: 'Cartes mères 1, 2 et 3',
    where: 'Station Checkmate, point L4 de Monox',
    summary:
      'Le meilleur point de départ : quatre imprimantes de cartes bleues faciles d’accès, et trois cartes mères dont deux dans le hangar de la zone, accessible par des ascenseurs à sens unique.',
    cover: `${M}/thumb/b/b8/Cutter_Approaching_Checkmate_Station.png/900px-Cutter_Approaching_Checkmate_Station.png.webp?ljfn6`,
    boards: [1, 2, 3],
    needs: ['2 à 4 fusibles', '1 carte rouge (carte mère 1)', 'Cartes bleues (imprimées sur place)'],
    levels: [cmL(320, 380, 720, 560, 2.5, 'Hangar de la zone'), cmL(790, 110, 1090, 470, 1, 'Aile nord')],
    markers: [
      cm('access', 'Accès 1', 1822, 592),
      cm('access', 'Accès 2', 1322, 128),
      cm('fuse', 'Porte à fusible', 1322, 428),
      cm('fuse', 'Porte à fusible', 1452, 592),
      cm('fuse', 'Porte à fusible', 1192, 604),
      cm('fuse', 'Porte à fusible', 1270, 632),
      cm('door-red', 'Porte rouge', 1270, 518, 'Mène à la carte mère 1 et au hangar.'),
      cm('door-blue', 'Porte bleue', 1063, 757),
      cm('door-blue', 'Porte bleue', 628, 912),
      cm('door-blue', 'Porte bleue', 895, 165),
      cm('printer-blue', 'Imprimante carte bleue', 905, 563),
      cm('printer-blue', 'Imprimante carte bleue', 702, 686),
      cm('printer-blue', 'Imprimante carte bleue', 851, 968),
      cm('board', 'Carte mère 1', 1040, 176, 'Derrière une porte à fusible puis la porte rouge.'),
      cm('board', 'Carte mère 2', 484, 508, 'Dans le hangar de la zone.'),
      cm('board', 'Carte mère 3', 484, 425, 'Dans le hangar de la zone.'),
      cm('loot', 'Zone de butin', 1187, 1146, 'Accessible sans carte, après une porte à fusible.'),
      cm('loot', 'Salle verrouillée', 1063, 1110, 'Derrière la porte bleue sud.'),
      cm('lift', 'Ascenseur à sens unique', 741, 165),
      cm('lift', 'Ascenseur à sens unique', 460, 910),
      cm('lift', 'Monte-charge', 330, 466),
      cm('extract', 'Extraction', 920, 354),
      cm('extract', 'Extraction', 372, 420),
    ],
    steps: [
      {
        title: 'Entrer et imprimer des cartes bleues',
        text: [
          'Entre par l’accès 1 (est) ou l’accès 2 (nord). Deux portes à fusible suffisent pour atteindre les imprimantes de cartes bleues à l’ouest.',
          'Imprime autant de cartes bleues que possible : il en faut deux pour le hangar, et Orbituary en demande aussi.',
        ],
      },
      {
        title: 'Carte mère 1',
        text: ['Passe la porte à fusible puis la porte rouge au centre, remonte vers le nord : la carte mère 1 est dans l’aile nord.'],
      },
      {
        title: 'Cartes mères 2 et 3 (hangar)',
        text: [
          'Deux chemins : porte rouge puis porte bleue au nord et l’ascenseur à sens unique ; ou deux portes bleues au sud et l’autre ascenseur à sens unique.',
          'Le second chemin évite la carte rouge si tu as assez de fusibles et de cartes bleues.',
          'Ressors par le monte-charge ou l’extraction du hangar.',
        ],
      },
    ],
    tips: [
      'Commence la tournée ici : c’est la zone la plus simple pour faire le plein de cartes bleues.',
      'Les ascenseurs du hangar sont à sens unique : prévois ta sortie avant d’entrer.',
    ],
  },
  {
    slug: 'orbituary',
    name: 'Orbituary',
    kicker: 'Cartes mères 4 et 7',
    where: 'Station Orbituary, en orbite de Bloom',
    summary:
      'Tout passe par la porte rouge au centre de l’anneau. La carte mère 4 est dans l’aile ouest, la 7 dans le hangar au nord-est derrière deux portes bleues.',
    cover: `${M}/thumb/2/24/Pyro_-_Orbituary_space_station.png/900px-Pyro_-_Orbituary_space_station.png.webp?elkcl`,
    boards: [4, 7],
    needs: ['3 fusibles', '1 carte rouge', '2 cartes bleues (carte mère 7)'],
    levels: [obL(740, 230, 1150, 700, 1, 'Ailes nord'), obL(1130, 90, 1340, 380, 2.5, 'Hangar de la zone')],
    markers: [
      ob('access', 'Accès A', 618, 773),
      ob('access', 'Accès B', 1470, 773),
      ob('access', 'Accès C', 836, 1090),
      ob('fuse', 'Porte à fusible', 797, 773),
      ob('fuse', 'Porte à fusible', 1307, 773),
      ob('fuse', 'Porte à fusible', 1024, 1090),
      ob('door-red', 'Porte rouge', 1055, 736, 'La seule entrée vers les cartes mères.'),
      ob('fuse', 'Porte à fusible', 1055, 517),
      ob('fuse', 'Porte à fusible', 934, 527),
      ob('fuse', 'Porte à fusible', 858, 388),
      ob('printer-blue', 'Imprimante carte bleue', 891, 555),
      ob('printer-blue', 'Imprimante carte bleue', 1239, 236),
      ob('door-blue', 'Porte bleue', 1113, 343),
      ob('door-blue', 'Porte bleue', 1264, 166),
      ob('board', 'Carte mère 4', 820, 479, 'Fusible, porte rouge, puis un second fusible.'),
      ob('loot', 'Zone de butin', 858, 354),
      ob('board', 'Carte mère 7', 1264, 96, 'Dans le hangar, derrière deux portes bleues.'),
      ob('extract', 'Extraction (carte mère 4)', 790, 470),
      ob('lift', 'Monte-charge / extraction', 1290, 70),
    ],
    steps: [
      {
        title: 'Rejoindre la porte rouge',
        text: ['Entre par A, B ou C : chaque accès a une porte à fusible. Tous mènent au carrefour central et à la porte rouge.'],
      },
      {
        title: 'Carte mère 4',
        text: [
          'Après la porte rouge, monte vers le nord puis prends à gauche : porte à fusible, et la carte mère 4 est au fond de l’aile ouest, avec la zone de butin juste au nord.',
          'Une imprimante de cartes bleues se trouve sur le chemin.',
        ],
      },
      {
        title: 'Carte mère 7',
        text: [
          'Continue tout droit vers le nord (porte à fusible), puis la porte bleue à droite.',
          'Une seconde porte bleue ouvre le hangar : la carte mère 7 est près du monte-charge, qui sert aussi de sortie.',
        ],
      },
    ],
    tips: [
      'Les imprimantes bleues d’Orbituary sont derrière la porte rouge : arrive avec des cartes bleues de Checkmate.',
      'La porte rouge est un goulot : un joueur la tient pendant que les autres fouillent.',
    ],
  },
  {
    slug: 'ruin',
    name: 'Ruin Station (Ghost Arena)',
    kicker: 'Cartes mères 5 et 6',
    where: 'Ruin Station, en orbite de Terminus',
    summary:
      'Une arène centrale reliée à trois ailes (Crypt, Wasteland, Last Resort) qui fournissent chacune une carte spéciale, et un coffre (The Vault) qui ne s’ouvre qu’une minute toutes les 20 minutes.',
    cover: `${M}/thumb/0/0c/Ruin_Station%2C_Terminus%2C_Pyro.webp/900px-Ruin_Station%2C_Terminus%2C_Pyro.webp?i6saf`,
    boards: [5, 6],
    needs: ['3 fusibles', 'Carte Crypt (carte mère 5)', 'Le bon moment pour la porte à minuterie'],
    levels: [ruL(900, 120, 1260, 470, 2, 'The Vault')],
    markers: [
      ru('access', 'Accès A', 531, 615),
      ru('access', 'Accès B', 758, 162),
      ru('access', 'Accès C', 1401, 919),
      ru('area', 'Ghost Arena', 983, 684),
      ru('fuse', 'Porte à fusible (Last Resort)', 826, 682),
      ru('fuse', 'Porte à fusible (Wasteland)', 1096, 654),
      ru('fuse', 'Porte à fusible (Crypt)', 983, 753),
      ru('key-special', 'Carte Wasteland', 1537, 654),
      ru('key-special', 'Carte Last Resort', 580, 1097),
      ru('key-special', 'Carte Crypt', 983, 1092, 'Indispensable pour la carte mère 5.'),
      ru('door-timer', 'Porte à minuterie', 952, 566, 'Ouverte 1 min, fermée 20 min. Lumières bleues 30 s avant, blanches pendant l’ouverture.'),
      ru('door-wasteland', 'Porte Wasteland', 1120, 292),
      ru('door-lastresort', 'Porte Last Resort', 1172, 341),
      ru('door-crypt', 'Porte Crypt', 1120, 392),
      ru('board', 'Carte mère 6', 998, 302, 'Au-dessus de l’entrée, dans la deuxième salle du coffre.'),
      ru('board', 'Carte mère 5', 1120, 452, 'Derrière la porte Crypt.'),
      ru('loot', 'Butin Wasteland', 1120, 244),
      ru('loot', 'Butin Last Resort', 1226, 341),
      ru('lift', 'Monte-charge', 1030, 150),
      ru('extract', 'Extraction', 1200, 219),
      ru('extract', 'Extraction', 1262, 524),
      ru('extract', 'Extraction', 466, 805),
      ru('extract', 'Extraction', 821, 1178),
      ru('area', 'The Wasteland', 1475, 560),
      ru('area', 'The Last Resort', 527, 995),
      ru('area', 'The Crypt', 978, 1180),
    ],
    steps: [
      {
        title: 'Récupérer la carte Crypt',
        text: [
          'Depuis la Ghost Arena (le grand hall central), passe la porte à fusible sud et descends jusqu’au fond de la Crypt pour imprimer la carte.',
          'Wasteland (est) et Last Resort (sud-ouest) fonctionnent pareil : une porte à fusible, une imprimante au bout. Utiles pour le butin, pas pour les cartes mères.',
        ],
      },
      {
        title: 'Attendre la porte à minuterie',
        text: [
          'La porte du coffre, au nord de l’arène, s’ouvre 1 minute toutes les 20 minutes.',
          'Les lumières de l’arène passent au bleu 30 secondes avant l’ouverture, puis au blanc. Sois devant à ce moment-là.',
        ],
      },
      {
        title: 'Cartes mères 6 et 5',
        text: [
          'Dans le coffre, la carte mère 6 est en hauteur dans la deuxième salle.',
          'La carte mère 5 est derrière la porte Crypt, au sud du carrefour du coffre. Wasteland et Last Resort ouvrent les deux autres salles.',
          'Sors par le monte-charge ou l’extraction nord-est : la porte à minuterie ne se rouvre pas de l’intérieur.',
        ],
      },
    ],
    tips: [
      'Tout le monde attend la même minute : attends-toi à un combat devant la porte du coffre.',
      'Ne confonds pas la carte Wasteland (or / bleu) avec une carte bleue Security.',
    ],
  },
  {
    slug: 'executive-hangar',
    name: 'Hangar exécutif',
    kicker: 'Les 7 cartes mères → un vaisseau',
    where: 'PYAM-EXHANG-0-1, trois bases près de l’étoile Pyro (une seule active)',
    summary: 'Avec les sept cartes mères, on ouvre le hangar exécutif : un vaisseau Executive à réclamer, plus des composants de grade A et des armes rares.',
    cover: `${M}/thumb/8/8d/PYAM-EXHANG-0-1_Entrance.png/900px-PYAM-EXHANG-0-1_Entrance.png.webp?8v8gm`,
    boards: [1, 2, 3, 4, 5, 6, 7],
    needs: ['Les cartes mères 1 à 7', 'Au moins un voyant vert, aucun rouge', 'Un cargo pour le butin'],
    levels: [hxL(940, 660, 1190, 1290, 1.5, 'Zone EVA'), hxL(1260, 360, 1730, 740, 2.5, 'Hangar exécutif')],
    markers: [
      hx('access', 'Entrée principale', 1063, 1520),
      hx('access', 'Accès de service A', 623, 1214),
      hx('access', 'Accès de service B', 1415, 1381),
      hx('board', 'Prises 1, 2, 3', 1063, 1155),
      hx('board', 'Prises 4, 5, 6', 1099, 1084),
      hx('board', 'Prise 7', 1025, 1084),
      hx('door-hangar', 'Porte du hangar', 1063, 966, 'S’ouvre 30 min une fois les 7 cartes insérées pendant une fenêtre verte.'),
      hx('lift', 'Ascenseur vers le hangar', 1063, 704),
      hx('lift', 'Ascenseur A', 1406, 403),
      hx('lift', 'Ascenseur B', 1406, 672),
      hx('terminal', 'Réclamer le vaisseau', 1683, 533, 'Comme dans une station : terminal ASOP.'),
      hx('loot', 'Vaisseau et butin', 1500, 550),
      hx('area', 'Zone EVA (gravité zéro)', 1063, 880),
    ],
    steps: [
      {
        title: 'Trouver la base active',
        text: [
          'Trois bases identiques près de l’étoile, une seule active à la fois. L’entrée ressemble à celle des bases Supervisor.',
          'La porte du hangar est cachée de l’autre côté de l’astéroïde, sur le même plan que l’entrée.',
        ],
      },
      {
        title: 'Lire les voyants',
        text: [
          'Dans la zone EVA, cinq voyants : il faut au moins un vert et aucun rouge.',
          'En charge, un voyant rouge passe au vert toutes les 24 min (2 h max). Une fois débloqué, un vert s’éteint toutes les 12 min (1 h). 5 min après le dernier, tout repasse au rouge.',
        ],
      },
      {
        title: 'Insérer les 7 cartes et réclamer',
        text: [
          'Insère les sept cartes mères dans les prises le long des tuyaux (1-2-3 au centre, 4-5-6 à droite, 7 à gauche).',
          'La porte reste ouverte 30 min : une alarme sonne avant la fermeture, et tout ce qui reste dedans est détruit.',
          'Réclame le vaisseau au terminal. Une seule personne peut le prendre ; la porte du hangar s’ouvre ensuite 10 min, et ne se rouvre plus.',
        ],
      },
    ],
    tips: [
      'Choisis avec ton groupe qui prend le vaisseau avant d’arriver : une seule personne peut le réclamer.',
      'Viens avec un cargo : composants de grade A et armes (lance-grenades, railguns) apparaissent dans le hangar.',
    ],
  },
])

export const zone = (slug: string) => ZONES.find((z) => z.slug === slug) ?? null

// executive hangar rewards; slug in the ship list, base hull for the picture
export const HANGAR_SHIPS: {
  name: string
  slug: string
  base: string
  image?: string
}[] = hideImages([
  {
    name: 'F7A Hornet Mk II PYAM Exec',
    slug: 'anvl-hornet-f7a-mk2-exec-stealth',
    base: 'anvl-hornet-f7a-mk2',
    image: `${M}/thumb/3/3c/Execf7a.png/900px-Execf7a.png.webp?0mq3v`,
  },
  {
    name: 'F8C Lightning PYAM Exec',
    slug: 'anvl-lightning-f8c-exec-stealth',
    base: 'anvl-lightning-f8c',
    image: `${M}/thumb/f/f0/Execf8c.png/900px-Execf8c.png.webp?6ul7q`,
  },
  {
    name: 'Corsair PYAM Exec',
    slug: 'drak-corsair-exec-military',
    base: 'drak-corsair',
    image: `${M}/thumb/2/24/ExecCorsair.png/900px-ExecCorsair.png.webp?mw2f7`,
  },
  {
    name: 'Cutlass Black PYAM Exec',
    slug: 'drak-cutlass-black-exec-stealth',
    base: 'drak-cutlass-black',
  },
  {
    name: 'Syulen PYAM Exec',
    slug: 'gama-syulen-exec-stealth',
    base: 'gama-syulen',
  },
  {
    name: 'Meteor PYAM Exec',
    slug: 'rsi-meteor-collector-military',
    base: 'rsi-meteor',
  },
  {
    name: 'Guardian MX Wikelo War Special',
    slug: 'mrai-guardian-mx-collector-military',
    base: 'mrai-guardian-mx',
  },
  {
    name: 'Scorpius Wikelo War Special',
    slug: 'rsi-scorpius',
    base: 'rsi-scorpius',
  },
])

export const KEYCARDS = [
  {
    name: 'Fusible',
    color: '#facc15',
    from: 'Boîtiers électriques près des portes, vaisseaux de salvage, certains avant-postes',
    opens: 'Portes à fusible (toutes les zones)',
  },
  {
    name: 'Carte rouge Supervisor',
    color: '#ef4444',
    from: 'Bases PYAM-SUPVISR-3-4 / 3-5',
    opens: 'Portes rouges de Checkmate et Orbituary',
  },
  {
    name: 'Carte bleue Security',
    color: '#3b82f6',
    from: 'Checkmate (4 imprimantes), Orbituary (2, derrière la porte rouge)',
    opens: 'Portes bleues de Checkmate et Orbituary',
  },
  {
    name: 'Carte Crypt',
    color: '#22c55e',
    from: 'Ruin Station, aile Crypt',
    opens: 'Salle de la carte mère 5 dans le coffre',
  },
  {
    name: 'Carte Wasteland',
    color: '#38bdf8',
    from: 'Ruin Station, aile Wasteland',
    opens: 'Salle de butin du coffre',
  },
  {
    name: 'Carte Last Resort',
    color: '#eab308',
    from: 'Ruin Station, aile Last Resort',
    opens: 'Salle de butin du coffre',
  },
]
