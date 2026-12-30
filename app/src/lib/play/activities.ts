import type { TrackId } from '../events/types'
import type { MissionTag } from '../missions/types'
import type { PlayActivity, PlayGroup, ShipNeed } from './types'

// the editorial side of the planner (what each activity is, the contracts feeding it, ships that fit, what to buy
// and watch out for); the data (contracts, prices, rentals, shops) fills the rest

export interface MissionMatch {
  // all of these tags, at least one of, none of
  all?: MissionTag[]
  any?: MissionTag[]
  not?: MissionTag[]
  title?: RegExp
  legal?: boolean
}

export type KitSpec = 'fps-heavy' | 'fps-medium' | 'mining-hand' | 'mining-ship'
export type ExtraSpec = 'contested' | 'wikelo' | 'materials'

export interface ActivityDef extends Pick<
  PlayActivity,
  'id' | 'group' | 'icon' | 'label' | 'pitch' | 'minMinutes' | 'overhead' | 'need' | 'steps' | 'tips' | 'links'
> {
  mode: NonNullable<PlayActivity['mode']>
  match?: MissionMatch
  kit?: KitSpec
  extras?: ExtraSpec
}

export const GROUPS: Omit<PlayGroup, 'note'>[] = [
  { id: 'event', icon: 'i-event', label: 'Événement du moment', pitch: 'Les paliers de l’événement en cours, avec le contrat qui rapporte le plus de points.' },
  { id: 'money', icon: 'i-coins', label: 'Gagner de l’argent', pitch: 'Fret, commerce, minage, salvage : des aUEC sans prise de tête.' },
  { id: 'combat', icon: 'i-target', label: 'Combat', pitch: 'Primes et escortes en vaisseau, bunkers et zones contestées à pied.' },
  { id: 'farm', icon: 'i-wrench', label: 'Farm et préparation', pitch: 'Récupérer du butin, avancer Wikelo, crafter, améliorer ton vaisseau.' },
]

// ---------------------------------------------------------------- ships --

const CARGO_PICKS = [
  'misc-hull-a',
  'misc-freelancer-max',
  'crus-spirit-c1',
  'drak-cutlass-black',
  'argo-raft',
  'rsi-hermes',
  'cnou-nomad',
  'aegs-avenger-titan',
]
const SMALL_PICKS = ['aegs-avenger-titan', 'drak-cutter', 'cnou-mustang-alpha', 'rsi-aurora-mk2', 'cnou-nomad', 'drak-cutlass-black']
const FIGHTER_PICKS = ['drak-buccaneer', 'orig-325a', 'drak-cutlass-black', 'anvl-arrow', 'aegs-gladius', 'anvl-hornet-f7c-mk2', 'aegs-sabre', 'aegs-vanguard']
const COMBAT_CLS: ShipNeed['cls'] = ['military', 'competition', 'civilian', 'industrial', 'stealth']
const HAUL_CLS: ShipNeed['cls'] = ['industrial', 'civilian', 'military', 'competition', 'stealth']
const STEALTH_CLS: ShipNeed['cls'] = ['stealth', 'military', 'civilian', 'industrial', 'competition']

const fighter: ShipNeed = {
  careers: ['Combat', 'Multi-Role'],
  role: 'Chasseur|Fighter|Interc|Canon|Cannon|Gun',
  picks: FIGHTER_PICKS,
  cls: COMBAT_CLS,
  parts: ['shield', 'power', 'cooler'],
}
const anyShip = (note: string): ShipNeed => ({ any: true, picks: SMALL_PICKS, cls: HAUL_CLS, parts: ['quantum', 'shield'], note })

// ---------------------------------------------------------------- event --

// one entry per track, with defense split between ground and space since they need very different ships
interface EventTrackDef extends Omit<ActivityDef, 'id' | 'group' | 'mode' | 'match'> {
  key: string
  track: TrackId
  tags?: { any?: MissionTag[]; not?: MissionTag[] }
}

export const EVENT_TRACKS: EventTrackDef[] = [
  {
    key: 'transport',
    icon: 'i-box',
    track: 'transport',
    label: 'Transport',
    pitch: 'Livraisons et fret de l’événement : la piste la plus simple à remplir seul.',
    minMinutes: 20,
    overhead: 4,
    need: {
      cargo: 2,
      careers: ['Transporter', 'Multi-Role', 'Starter'],
      picks: ['aegs-avenger-titan', 'misc-hull-a', 'misc-freelancer-max', 'drak-cutlass-black', 'crus-spirit-c1', 'rsi-hermes'],
      cls: HAUL_CLS,
      parts: ['quantum', 'shield'],
      note: 'Les coursiers tiennent dans une poche, le fret demande la soute indiquée par le contrat.',
    },
    steps: [
      'Ouvre l’onglet Contrats du mobiGlas, catégorie de l’événement : les contrats débloqués apparaissent au fil des points.',
      'Commence par un contrat sans prérequis pour débloquer les suivants, puis enchaîne celui qui rapporte le plus de points à la minute.',
      'Pour le fret, demande la marchandise au terminal de fret : elle arrive à l’ascenseur, charge-la au rayon tracteur.',
    ],
    tips: [
      'Les points de la piste comptent aussi pour le total : ne change de piste qu’au palier atteint.',
      'Un contrat de fret raté rend la marchandise : vérifie la place libre avant d’accepter.',
    ],
    links: [],
  },
  {
    key: 'collection',
    icon: 'i-recycle',
    track: 'collection',
    label: 'Collecte',
    pitch: 'Salvage de coques fournies et commandes de minerai raffiné.',
    minMinutes: 30,
    overhead: 6,
    need: {
      careers: ['Industrial'],
      role: 'Récup|Recycl|Salvage|Minage|Mining',
      picks: ['rsi-salvation', 'misc-fortune', 'drak-vulture', 'misc-prospector', 'argo-mole', 'aegs-reclaimer'],
      cls: HAUL_CLS,
      parts: ['shield', 'power'],
      note: 'Un petit vaisseau de salvage suffit pour les commandes S et M, les grosses demandent un Reclaimer.',
    },
    steps: [
      'Commandes de salvage : la coque est fournie, découpe-la au rayon de salvage puis livre les morceaux.',
      'Commandes de minerai : il faut du minerai raffiné, lance le raffinage en lot dès le début de la session.',
    ],
    tips: [
      'Le raffinage prend des heures : couple-le avec une autre piste en attendant.',
      'Les commandes marquées « divisé » partagent les points en groupe : fais-les seul.',
    ],
    links: [{ href: '/guides/salvage', label: 'Guide du salvage' }],
  },
  {
    key: 'defense-ground',
    icon: 'i-helmet',
    track: 'defense',
    tags: { any: ['fps'] },
    label: 'Défense au sol',
    pitch: 'Combats FPS contre des PNJ : il suffit d’un vaisseau pour s’y rendre.',
    minMinutes: 20,
    overhead: 6,
    need: anyShip('N’importe quel vaisseau qui te pose sur place.'),
    kit: 'fps-heavy',
    steps: ['Équipe-toi avant de partir : armure, deux armes, MedPens et chargeurs.', 'Pose ton vaisseau hors de portée des tourelles, finis à pied.'],
    tips: ['Garde une MedPen en raccourci rapide.', 'Les PNJ réapparaissent rarement : nettoie méthodiquement pièce par pièce.'],
    links: [],
  },
  {
    key: 'defense-space',
    icon: 'i-shield',
    track: 'defense',
    tags: { any: ['space'] },
    label: 'Défense spatiale',
    pitch: 'Patrouilles et soutien de vaisseaux : du combat spatial court et répétable.',
    minMinutes: 20,
    overhead: 4,
    need: fighter,
    steps: ['Commence par le niveau Jaune (cibles débutantes), le niveau Orange se débloque avec les points.'],
    tips: ['Répare et réarme entre deux contrats : un bouclier entamé coûte le contrat suivant.'],
    links: [],
  },
]

// --------------------------------------------------------------- others --

export const ACTIVITIES: ActivityDef[] = [
  // ------------------------------------------------------------- money
  {
    id: 'freight',
    icon: 'i-box',
    group: 'money',
    mode: 'missions',
    label: 'Fret sous contrat',
    pitch: 'Des caisses d’un point A à un point B, payées d’avance par le contrat : zéro mise de départ.',
    minMinutes: 30,
    overhead: 5,
    match: { all: ['hauling'], legal: true },
    need: { cargo: 16, careers: ['Transporter', 'Multi-Role', 'Starter'], picks: CARGO_PICKS, cls: HAUL_CLS, parts: ['quantum', 'shield'] },
    steps: [
      'Prends le contrat dans le mobiGlas, onglet Transport : la taille de caisse maximale est indiquée.',
      'Au terminal de fret de ton astroport, demande la marchandise : elle sort à l’ascenseur de fret.',
      'Charge au rayon tracteur, livre, et décharge sur l’ascenseur de destination.',
    ],
    tips: [
      'Les contrats multi-arrêts paient mieux à la minute : regroupe-les par planète.',
      'Un vaisseau de location a assez de soute pour les contrats de premier rang.',
    ],
    links: [{ href: '/guides/cargo-hauling', label: 'Guide du fret' }],
  },
  {
    id: 'trading',
    icon: 'i-swap',
    group: 'money',
    mode: 'loop',
    label: 'Commerce (achat-revente)',
    pitch: 'Acheter ici, revendre là : la meilleure boucle autour de toi, sans avant-poste.',
    minMinutes: 30,
    overhead: 0,
    need: {
      cargo: 16,
      careers: ['Transporter', 'Multi-Role', 'Starter'],
      picks: CARGO_PICKS,
      cls: HAUL_CLS,
      parts: ['quantum', 'shield'],
      note: 'Le bénéfice suit la soute : plus elle est grande, plus la boucle rapporte.',
    },
    steps: [
      'Achète la marchandise au terminal de commerce, elle est livrée à l’ascenseur de fret.',
      'Vole jusqu’au point de revente, vends au terminal, recommence.',
    ],
    tips: [
      'Les prix bougent avec les ventes des joueurs : vérifie la demande avant de remplir la soute.',
      'Assure-toi d’avoir de quoi payer la cargaison : la mise est indiquée.',
    ],
    links: [{ href: '/routes', label: 'Toutes les routes' }],
  },
  {
    id: 'delivery',
    icon: 'i-compass',
    group: 'money',
    mode: 'missions',
    label: 'Livraisons de colis',
    pitch: 'Des boîtes à porter à la main : idéal pour une petite session et un petit vaisseau.',
    minMinutes: 15,
    overhead: 3,
    match: { all: ['delivery'], not: ['hauling'], legal: true },
    need: anyShip('Un petit vaisseau rapide suffit, les colis se portent à la main.'),
    steps: ['Prends plusieurs livraisons vers la même planète, ramasse les colis, livre-les dans l’ordre du trajet.'],
    tips: ['Les colis tiennent dans ton sac : pas besoin de soute.'],
    links: [],
  },
  {
    id: 'ship-mining',
    icon: 'i-pick',
    group: 'money',
    mode: 'missions',
    label: 'Minage en vaisseau',
    pitch: 'Prospector ou MOLE : scanner, fracturer, remplir la soute, raffiner ou revendre.',
    minMinutes: 60,
    overhead: 10,
    match: { all: ['mining'], not: ['salvage'], legal: true },
    need: {
      careers: ['Industrial'],
      role: 'Minage|Mining',
      picks: ['misc-prospector', 'drak-golem', 'argo-mole'],
      cls: HAUL_CLS,
      parts: ['shield', 'power'],
      note: 'La tête de minage compte bien plus que les composants : vois les setups ci-dessous.',
    },
    kit: 'mining-ship',
    steps: [
      'Scanne les roches (ping radar), vise une composition riche dans le minerai voulu.',
      'Fracture en gardant la jauge dans la zone verte, puis aspire les fragments.',
      'Revends brut à un terminal de minerai, ou raffine pour plus de valeur (plusieurs heures).',
    ],
    tips: [
      'Les commandes Shubin (Purchase Order) donnent un objectif clair pour démarrer.',
      'Évite les roches instables tant que tu n’as pas de module de stabilité.',
    ],
    links: [
      { href: '/guides/mining', label: 'Guide du minage' },
      { href: '/minerals', label: 'Où miner quoi' },
    ],
  },
  {
    id: 'hand-mining',
    icon: 'i-gem',
    group: 'money',
    mode: 'free',
    label: 'Minage à pied (gemmes)',
    pitch: 'Multi-outil et accessoire OreBit dans les grottes : mise ridicule, gemmes qui se vendent bien.',
    minMinutes: 30,
    overhead: 0,
    need: anyShip('N’importe quel vaisseau pour rejoindre une lune, ou un ROC loué sur place.'),
    kit: 'mining-hand',
    steps: [
      'Achète le multi-outil Pyro RYT et l’accessoire OreBit.',
      'Pose-toi près d’une grotte ou d’un champ de gemmes (Hadanite, Aphorite, Dolivine).',
      'Casse les cristaux, ramasse les gemmes dans ton sac et revends-les à un terminal qui les achète.',
    ],
    tips: ['Prends un sac à dos de grande capacité : c’est lui qui limite ce que tu ramènes.', 'Le ROC (véhicule) multiplie le rendement en surface.'],
    links: [{ href: '/minerals', label: 'Gemmes et où les vendre' }],
  },
  {
    id: 'salvage',
    icon: 'i-recycle',
    group: 'money',
    mode: 'missions',
    label: 'Salvage d’épaves',
    pitch: 'Gratter des coques au rayon de salvage et revendre le RMC.',
    minMinutes: 45,
    overhead: 8,
    match: { any: ['salvage'], legal: true },
    need: {
      careers: ['Industrial'],
      role: 'Récup|Recycl|Salvage',
      picks: ['rsi-salvation', 'misc-fortune', 'drak-vulture', 'argo-moth', 'aegs-reclaimer'],
      cls: HAUL_CLS,
      parts: ['shield', 'power'],
    },
    steps: ['Trouve une épave (contrat ou balise), gratte la coque, puis vends le RMC.'],
    tips: ['Les contrats de salvage fournissent la coque : c’est le plus simple pour commencer.'],
    links: [{ href: '/guides/salvage', label: 'Guide du salvage' }],
  },
  {
    id: 'refueling',
    icon: 'i-fuel',
    group: 'money',
    mode: 'missions',
    label: 'Ravitaillement',
    pitch: 'Vendre du carburant aux joueurs et PNJ en panne.',
    minMinutes: 45,
    overhead: 6,
    match: { any: ['refuel'] },
    need: {
      role: 'Ravitaill|Refuel',
      picks: ['misc-starfarer', 'misc-starfarer-gemini', 'misc-starlite'],
      cls: HAUL_CLS,
      parts: ['shield', 'quantum'],
    },
    steps: ['Remplis tes réservoirs, active les balises de ravitaillement et réponds aux demandes.'],
    tips: ['Aucun ravitailleur n’est en location : il faut en posséder un (Starfarer, Starfarer Gemini ou Starlite).'],
    links: [{ href: '/guides/refueling', label: 'Guide du ravitaillement' }],
  },
  // ------------------------------------------------------------ combat
  {
    id: 'bounties',
    icon: 'i-target',
    group: 'combat',
    mode: 'missions',
    label: 'Primes spatiales',
    pitch: 'Chasser des cibles en vaisseau, du plus facile (VLRT) au plus dur.',
    minMinutes: 20,
    overhead: 5,
    match: { all: ['bounty'], not: ['fps'], legal: true },
    need: fighter,
    steps: ['Prends une prime de ton rang, rends-toi au point, abats la cible, encaisse.', 'Monte en rang pour débloquer des cibles mieux payées.'],
    tips: ['Les composants militaires ne sont pas vendus : ils se lootent ou se craftent. En boutique, vise compétition ou civil grade A.'],
    links: [],
  },
  {
    id: 'escort',
    icon: 'i-shield',
    group: 'combat',
    mode: 'missions',
    label: 'Défense, escorte, patrouille',
    pitch: 'Protéger un vaisseau ou nettoyer une zone : des vagues d’ennemis IA.',
    minMinutes: 20,
    overhead: 5,
    match: { any: ['defense', 'escort', 'patrol'], not: ['fps'], legal: true },
    need: fighter,
    steps: ['Accepte, rejoins le point de rendez-vous, élimine les vagues, reste près de ce que tu protèges.'],
    tips: ['Un chasseur moyen ou lourd encaisse mieux les vagues qu’un léger.'],
    links: [],
  },
  {
    id: 'fps',
    icon: 'i-helmet',
    group: 'combat',
    mode: 'missions',
    label: 'FPS : bunkers et avant-postes',
    pitch: 'Nettoyer un bunker ou éliminer une cible à pied.',
    minMinutes: 20,
    overhead: 6,
    match: { all: ['fps'], not: ['mining', 'space', 'investigation', 'recovery', 'repair'], legal: true },
    need: anyShip('N’importe quel vaisseau pour te poser près du site.'),
    kit: 'fps-heavy',
    steps: ['Équipe armure lourde, fusil d’assaut, arme secondaire, MedPens.', 'Pose-toi hors de portée des tourelles et approche à pied.'],
    tips: ['Ramasse le butin : les armures et armes des PNJ se revendent ou servent pour Wikelo.'],
    links: [],
  },
  {
    id: 'contested-zones',
    icon: 'i-key',
    group: 'combat',
    mode: 'free',
    label: 'Zones contestées (Pyro)',
    pitch: 'Butin de haut niveau en PvPvE : cartes d’accès, portes, coffres.',
    minMinutes: 60,
    overhead: 0,
    need: anyShip('Un vaisseau pour rejoindre Pyro, rien de plus.'),
    kit: 'fps-medium',
    extras: 'contested',
    steps: ['Choisis une zone, récupère les cartes d’accès, ouvre les portes dans l’ordre du plan.'],
    tips: ['Prends une armure moyenne : tu bouges plus vite que les joueurs en lourde.', 'Ne garde pas le butin sur toi trop longtemps.'],
    links: [{ href: '/contested-zones', label: 'Plans des zones' }],
  },
  // -------------------------------------------------------------- farm
  {
    id: 'wrecks',
    icon: 'i-search',
    group: 'farm',
    mode: 'missions',
    label: 'Récup’ sur épaves',
    pitch: 'Fouiller des épaves et des sites : composants, objets, colis à rapporter.',
    minMinutes: 30,
    overhead: 6,
    match: { any: ['recovery', 'derelict', 'investigation'], not: ['hauling'], legal: true },
    need: {
      cargo: 4,
      careers: ['Multi-Role', 'Transporter', 'Exploration', 'Starter'],
      picks: ['drak-cutlass-black', 'cnou-nomad', 'aegs-avenger-titan', 'crus-spirit-c1'],
      cls: HAUL_CLS,
      parts: ['quantum', 'shield'],
    },
    kit: 'fps-medium',
    steps: [
      'Prends le contrat, fouille le site en combinaison, rapporte ce qui est demandé.',
      'Les composants d’épave se démontent au rayon tracteur du multi-outil.',
    ],
    tips: ['Garde de la place en soute : le butin d’épave se revend.'],
    links: [],
  },
  {
    id: 'wikelo',
    icon: 'i-bookmark',
    group: 'farm',
    mode: 'free',
    label: 'Avancer Wikelo',
    pitch: 'Rassembler les objets d’un contrat Wikelo et les échanger contre un vaisseau ou une armure.',
    minMinutes: 60,
    overhead: 0,
    need: anyShip('Un vaisseau avec un peu de soute pour rejoindre un Wikelo Emporium, en orbite dans Stanton.'),
    extras: 'wikelo',
    steps: ['Choisis un contrat simple ci-dessous, réunis les objets, apporte-les à un Wikelo Emporium.'],
    tips: ['Commence par les contrats sans réputation requise.'],
    links: [{ href: '/wikelo', label: 'Tous les contrats Wikelo' }],
  },
  {
    id: 'materials',
    icon: 'i-chip',
    group: 'farm',
    mode: 'free',
    label: 'Matériaux de fabrication',
    pitch: 'Farmer les matériaux qui servent à crafter armures et armes.',
    minMinutes: 30,
    overhead: 0,
    need: anyShip('Un vaisseau pour rejoindre les sites.'),
    extras: 'materials',
    steps: ['Repère un matériau trouvable dans ton système, va sur le site indiqué, récolte.'],
    tips: ['Les plans de fabrication s’obtiennent par contrats : vois l’onglet Fabrication.'],
    links: [{ href: '/crafting', label: 'Fabrication' }],
  },
  {
    id: 'loadout-combat',
    icon: 'i-wrench',
    group: 'farm',
    mode: 'loadout',
    label: 'Loadout combat',
    pitch: 'Améliorer bouclier, générateur et refroidisseurs de ton vaisseau, avec l’itinéraire des boutiques.',
    minMinutes: 15,
    overhead: 0,
    need: { any: true, picks: [], cls: COMBAT_CLS, parts: ['shield', 'power', 'cooler', 'quantum'] },
    steps: ['Achète les composants dans l’ordre de l’itinéraire, puis installe-les au hangar depuis le gestionnaire de vaisseau.'],
    tips: [
      'Ne change jamais la taille : un composant doit avoir la taille de l’emplacement.',
      'Les composants militaires ne sont pas en boutique : butin, contrats et fabrication.',
    ],
    links: [{ href: '/ships', label: 'Fiches vaisseaux' }],
  },
  {
    id: 'loadout-transport',
    icon: 'i-ship',
    group: 'farm',
    mode: 'loadout',
    label: 'Loadout transport',
    pitch: 'Un moteur quantique plus rapide et un bouclier plus solide pour le fret.',
    minMinutes: 15,
    overhead: 0,
    need: { any: true, picks: [], cls: HAUL_CLS, parts: ['quantum', 'shield', 'power', 'cooler'] },
    steps: ['Commence par le moteur quantique : c’est lui qui fait gagner du temps sur chaque trajet.'],
    tips: ['Les composants industriels durent plus longtemps, les civils sont moins chers.'],
    links: [],
  },
  {
    id: 'loadout-stealth',
    icon: 'i-eye-off',
    group: 'farm',
    mode: 'loadout',
    label: 'Loadout furtif',
    pitch: 'Réduire ta signature pour éviter les pirates ou surprendre une cible.',
    minMinutes: 15,
    overhead: 0,
    need: { any: true, picks: [], cls: STEALTH_CLS, parts: ['power', 'cooler', 'shield', 'quantum'] },
    steps: ['Le générateur et les refroidisseurs font l’essentiel de la signature : remplace-les en premier.'],
    tips: ['Furtif ne veut pas dire invisible : coupe le bouclier et les armes pour descendre encore.'],
    links: [],
  },
]
