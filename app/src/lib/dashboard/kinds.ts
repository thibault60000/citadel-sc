// read by the builder in the browser and by the server page
import type { IconName } from '@/components/icon'
import type { Tone } from '@/lib/apps'
import type { DashWidth } from './model'

// the colour of the category the block leads to (lib/apps.ts)
type DashTone = Tone

interface DashModule {
  id: string
  label: string
  icon: IconName
  tone: DashTone
}

export interface DashKind {
  kind: string
  module: string
  label: string
  hint: string
  icon: IconName
  // starting width
  w: DashWidth
  // when the block is about one thing: « minerai », « zone »…
  pick?: { one: string; placeholder: string }
  // search words (« plan », « prix »…)
  words: string
  // one block per part of the picked thing's page (a ship's hold, its stealth…)
  parts?: boolean
}

// parts of the ship sheet a block can show alone (components/ship-sheet/)
export interface DashPart {
  id: string
  label: string
  icon: IconName
  w: DashWidth
  words: string
}
export const SHIP_PARTS: DashPart[] = [
  { id: 'glance', label: 'En un coup d’œil', icon: 'i-grid', w: 'full', words: 'resume coup oeil apercu' },
  { id: 'combat', label: 'Combat', icon: 'i-target', w: 'full', words: 'combat arme armes dps canon bouclier missile tourelle' },
  { id: 'flight', label: 'Pilotage', icon: 'i-compass', w: 'half', words: 'pilotage vitesse scm agilite manoeuvre' },
  { id: 'travel', label: 'Voyage', icon: 'i-fuel', w: 'half', words: 'voyage quantique quantum carburant autonomie' },
  {
    id: 'resupply',
    label: 'Ravitailler et réarmer',
    icon: 'i-wrench',
    w: 'half',
    words: 'ravitailler rearmer reparer plein carburant hydrogene quantique munitions missiles leurres rmc baie service hangar',
  },
  { id: 'stealth', label: 'Discrétion', icon: 'i-eye-off', w: 'half', words: 'discretion furtif furtivite signature em ir stealth' },
  { id: 'hold', label: 'Soute', icon: 'i-box', w: 'full', words: 'soute cargo scu caisse fret' },
  {
    id: 'parts',
    label: 'Armement et composants',
    icon: 'i-chip',
    w: 'full',
    words: 'armement armes canon missile minage salvage composants generateur refroidisseur bouclier radar energie',
  },
  { id: 'modes', label: 'Alimentation', icon: 'i-fuel', w: 'half', words: 'alimentation energie pips modes vol scm nav' },
  { id: 'modules', label: 'Modules', icon: 'i-swap', w: 'full', words: 'module modules modulaire baie torpille cargo lit medical retaliator apollo aurora' },
  { id: 'life', label: 'Vie à bord', icon: 'i-home', w: 'half', words: 'vie bord couchette lit medical hangar garage' },
  { id: 'price', label: 'Prix et où l’acheter', icon: 'i-coins', w: 'full', words: 'prix acheter achat boutique location' },
  { id: 'insurance', label: 'Assurance', icon: 'i-shield', w: 'half', words: 'assurance claim reclamation' },
  { id: 'specs', label: 'Fiche technique', icon: 'i-db', w: 'half', words: 'fiche technique dimensions masse equipage specs' },
  { id: 'wikelo', label: 'Wikelo', icon: 'i-bookmark', w: 'full', words: 'wikelo' },
  { id: 'base', label: 'Le modèle de base', icon: 'i-ship', w: 'full', words: 'modele base' },
  { id: 'family', label: 'Même constructeur', icon: 'i-ship', w: 'full', words: 'constructeur famille' },
]
// ship part ids are `<slug>__<part>`; a bare slug is the old « fiche en bref » card
export const PART_SEP = '__'
export const partOfId = (id: string) => {
  const i = id.indexOf(PART_SEP)
  return i < 0 ? { slug: id, part: null } : { slug: id.slice(0, i), part: id.slice(i + PART_SEP.length) }
}

export const DASH_MODULES: DashModule[] = [
  { id: 'jouer', label: 'Événements', icon: 'i-event', tone: 'green' },
  { id: 'orgas', label: 'Organisations', icon: 'i-shield', tone: 'lime' },
  { id: 'wikelo', label: 'Wikelo', icon: 'i-bookmark', tone: 'green' },
  { id: 'minage', label: 'Minage', icon: 'i-gem', tone: 'teal' },
  { id: 'commerce', label: 'Commerce', icon: 'i-box', tone: 'amber' },
  { id: 'zones', label: 'Zones contestées', icon: 'i-hex', tone: 'sand' },
  { id: 'minuteurs', label: 'Minuteurs', icon: 'i-clock', tone: 'sand' },
  { id: 'vaisseaux', label: 'Vaisseaux', icon: 'i-ship', tone: 'blue' },
  { id: 'ccu', label: 'Chaînes CCU', icon: 'i-route', tone: 'pink' },
  { id: 'promos', label: 'Promotions', icon: 'i-coins', tone: 'pink' },
  { id: 'equipement', label: 'Équipement', icon: 'i-helmet', tone: 'violet' },
]

export const DASH_KINDS: DashKind[] = [
  {
    kind: 'events',
    module: 'jouer',
    label: 'Événements en cours',
    hint: 'Ceux qui tournent, sinon les prochains, avec leur guide',
    icon: 'i-event',
    w: 'full',
    words: 'evenement event en cours live a venir prochain calendrier',
  },
  {
    kind: 'servers',
    module: 'jouer',
    label: 'État des serveurs',
    hint: 'Univers persistant, Arena Commander : tout tourne ?',
    icon: 'i-db',
    w: 'half',
    words: 'serveur status etat panne maintenance rsi',
  },
  {
    kind: 'orgs',
    module: 'orgas',
    label: 'Mes organisations',
    hint: 'Tes orgas, ton rang, leur prochain événement et leurs demandes ouvertes',
    icon: 'i-shield',
    w: 'half',
    words: 'organisation orga orgas guilde clan corpo rang membres evenement demandes',
  },
  {
    kind: 'wikelo-mine',
    module: 'wikelo',
    label: 'Mes contrats Wikelo suivis',
    hint: 'Ta progression sur chaque contrat suivi, ce qu’il te manque',
    icon: 'i-bookmark',
    w: 'full',
    words: 'wikelo suivi suivis progression inventaire mes contrats',
  },
  {
    kind: 'wikelo',
    module: 'wikelo',
    label: 'Un contrat Wikelo',
    hint: 'Ce qu’il demande, ce qu’il donne, où tu en es',
    icon: 'i-bookmark',
    w: 'half',
    pick: { one: 'contrat', placeholder: 'Un vaisseau, une armure, un objet…' },
    words: 'wikelo contrat echange recompense',
  },
  {
    kind: 'ore',
    module: 'minage',
    label: 'Où miner un minerai',
    hint: 'Les lieux du plus riche au moins riche, et où le vendre',
    icon: 'i-gem',
    w: 'half',
    pick: { one: 'minerai', placeholder: 'Or, Quantainium, Hadanite…' },
    words: 'minerai ou miner trouver gisement roche minage ore',
  },
  {
    kind: 'refining',
    module: 'minage',
    label: 'Mes raffinages',
    hint: 'Tes ordres de raffinage en cours, le temps qu’il reste et ce qu’ils valent',
    icon: 'i-clock',
    w: 'half',
    words: 'raffinage raffinerie ordre ordres refinery minage chrono valeur',
  },
  {
    kind: 'commodity',
    module: 'commerce',
    label: 'Prix d’une marchandise',
    hint: 'Où l’acheter le moins cher, où la vendre le plus cher',
    icon: 'i-box',
    w: 'half',
    pick: { one: 'marchandise', placeholder: 'Laranite, Agricium, Médicaments…' },
    words: 'prix marchandise commerce acheter vendre terminal cours',
  },
  {
    kind: 'routes',
    module: 'commerce',
    label: 'Meilleures routes de mon vaisseau',
    hint: 'Les trajets qui rapportent le plus à la minute, selon sa soute',
    icon: 'i-route',
    w: 'full',
    pick: { one: 'vaisseau', placeholder: 'Hull C, Caterpillar, C2…' },
    words: 'route trajet commerce transport soute profit rentable cargo',
  },
  {
    kind: 'zone',
    module: 'zones',
    label: 'Plan d’une zone contestée',
    hint: 'Le plan 3D avec les portes, les cartes et le butin',
    icon: 'i-hex',
    w: 'full',
    pick: { one: 'zone', placeholder: 'Checkmate, Orbituary, Ruin Station…' },
    words: 'zone contestee plan carte 3d porte butin pyro',
  },
  {
    kind: 'timers-mine',
    module: 'minuteurs',
    label: 'Mes chronos',
    hint: 'Ceux qui tournent, et tes raccourcis pour en lancer un',
    icon: 'i-clock',
    w: 'full',
    words: 'minuteur minuteurs chrono chronos timer timers compte rebours recharge cooldown raccourci',
  },
  {
    kind: 'exec-hangar',
    module: 'minuteurs',
    label: 'Hangar exécutif en direct',
    hint: 'Les voyants, l’ouverture suivante, une alerte à chaque voyant',
    icon: 'i-hex',
    w: 'half',
    words: 'hangar executif exec pyam ouverture voyant voyants cycle minuteur timer',
  },
  {
    kind: 'timer',
    module: 'minuteurs',
    label: 'Un minuteur',
    hint: 'Une imprimante, le laser Hathor, ton propre minuteur : le lancer et le suivre',
    icon: 'i-clock',
    w: 'half',
    pick: { one: 'minuteur', placeholder: 'Imprimante, Hathor, raffinage, un des tiens…' },
    words: 'minuteur chrono timer imprimante carte hathor laser raffinage reclamation recharge',
  },
  {
    kind: 'ship',
    module: 'vaisseaux',
    label: 'Un vaisseau, partie par partie',
    hint: 'Choisis le vaisseau, puis les parties de sa fiche : soute, discrétion, combat…',
    icon: 'i-ship',
    w: 'half',
    pick: { one: 'vaisseau', placeholder: 'Cutlass, Carrack, Polaris…' },
    parts: true,
    words: 'vaisseau fiche ship',
  },
  {
    kind: 'fleet',
    module: 'vaisseaux',
    label: 'Ma flotte',
    hint: 'Tes vaisseaux, avec leur configuration',
    icon: 'i-key',
    w: 'full',
    words: 'ma flotte hangar mes vaisseaux',
  },
  {
    kind: 'ccu-mine',
    module: 'ccu',
    label: 'Mes chaînes CCU',
    hint: 'Où tu en es sur chaque chaîne, la prochaine étape et ce qu’il reste à payer',
    icon: 'i-route',
    w: 'full',
    words: 'ccu chaine chaines upgrade upgrades etape warbond mes chaines',
  },
  {
    kind: 'ccu-owned',
    module: 'ccu',
    label: 'Mes upgrades CCU',
    hint: 'Les upgrades que tu détiens : ce qu’il te reste en réserve, ce que tu as payé et ce que tu gagnes',
    icon: 'i-swap',
    w: 'half',
    words: 'ccu upgrade upgrades reserve mes upgrades paye gain economie warbond',
  },
  {
    kind: 'ccu-deals',
    module: 'ccu',
    label: 'Upgrades Warbond en vente',
    hint: 'Les upgrades Warbond du moment, avec ce qu’ils font économiser',
    icon: 'i-arrow-up',
    w: 'half',
    words: 'ccu upgrade upgrades warbond vente promo economie chaine',
  },
  {
    kind: 'promos',
    module: 'promos',
    label: 'Meilleures promos du moment',
    hint: 'Les remises les plus fortes de la boutique RSI, vaisseaux, upgrades et packs',
    icon: 'i-coins',
    w: 'half',
    words: 'promo promos promotion promotions remise soldes boutique rsi warbond offre',
  },
  {
    kind: 'promos-new',
    module: 'promos',
    label: 'Nouvelles promos',
    hint: 'Les dernières offres apparues dans la boutique RSI',
    icon: 'i-news',
    w: 'half',
    words: 'promo promos promotion nouveau nouvelles recent boutique rsi offre',
  },
  {
    kind: 'set',
    module: 'equipement',
    label: 'Une arme ou une armure',
    hint: 'Ses versions, sa rareté, où la trouver',
    icon: 'i-helmet',
    w: 'half',
    pick: { one: 'arme ou armure', placeholder: 'P8-AR, Arrowhead, Pembroke…' },
    words: 'arme armure equipement set loot fusil casque',
  },
]

export const dashKind = (kind: string) => DASH_KINDS.find((k) => k.kind === kind)
export const dashModule = (id: string) => DASH_MODULES.find((m) => m.id === id)

export interface DashEntity {
  kind: string
  id: string
  title: string
  sub: string
  image: string | null
  // english name, a code
  alias?: string
}

export const plainText = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
