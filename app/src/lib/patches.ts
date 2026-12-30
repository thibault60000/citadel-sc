import { msg } from '@/i18n/runtime'

// the game's major releases (x.y.0) with their LIVE date, newest first. Dates and official names come from the
// community wiki's Update pages (« Update:Star Citizen Alpha x.y.0 »). Keep each entry to one big
// idea (`head`) and one or two points, not the full notes; `major` marks a milestone shown with more weight
interface Patch {
  v: string
  date: string
  // a game name, never translated
  name?: string
  head: string
  points: string[]
  major?: boolean
  // written ahead of release: hidden on /patch-notes until the LIVE build reaches this version, dated by that
  // build until the real date replaces this flag
  upcoming?: boolean
}

interface PatchEra {
  id: string
  label: string
}

export const PATCH_ERAS: PatchEra[] = [
  { id: '5', label: msg('Alpha 5 : la technologie Genesis') },
  { id: '4', label: msg('Alpha 4 : plusieurs systèmes') },
  { id: '3', label: msg('Alpha 3 : l’univers persistant') },
  { id: '2', label: msg('Alpha 2 : les premiers modules') },
]

export const PATCHES: Patch[] = [
  {
    v: '5.0',
    date: '2026-12-18',
    name: 'New Horizons',
    head: msg('Genesis et Nyx I, la première planète nouvelle génération'),
    points: [
      msg('Nyx I : huit biomes, près de 2 000 lieux générés et des halls de guilde avec leurs tableaux de missions.'),
      msg(
        'Plusieurs serveurs sur une même planète, temps pour détruire un vaisseau revu ; Origin M60, MISC Raptor et Pelican, Greycat MFC, Anvil HM6 Auxilia.',
      ),
    ],
    major: true,
  },
  {
    v: '4.10',
    date: '2026-08-26',
    name: 'Siege of Orison',
    head: msg('Le retour du Siège d’Orison et l’instanciation du contenu'),
    points: [msg('Siege of Orison V2 : l’événement revient, joué en instances.'), msg('Recco Battaglia revient ; échanges Wikelo et butin rééquilibrés.')],
  },
  {
    v: '4.9',
    date: '2026-07-15',
    name: 'Frontier Tensions',
    head: msg('Les contrats de Recco Battaglia'),
    points: [
      msg('Missions répétables de minage, récupération et enquête, avec plans d’armure et variantes de vaisseaux à gagner.'),
      msg('Cadre de placement des missiles en soute, nouveaux marqueurs de touche.'),
    ],
  },
  {
    v: '4.8',
    date: '2026-05-14',
    name: 'Tactical Strike',
    head: msg('Les opérations du Tactical Strike Group'),
    points: [
      msg('Mission en 5 phases pour défendre Tranquility.'),
      msg('Loadout de véhicule pour récupérer ses objets, ravitaillement et services de hangar.'),
    ],
  },
  {
    v: '4.7',
    date: '2026-03-25',
    name: 'Welcome to the Rock',
    head: msg('Première version de l’artisanat et inventaire refondu'),
    points: [
      msg('Crafting : fabrique armes et armures à partir de plans.'),
      msg('Inventaire à deux panneaux avec tri et recherche ; opération Breaker Stations.'),
    ],
    major: true,
  },
  {
    v: '4.6',
    date: '2026-01-28',
    name: 'Lifeline for Levski',
    head: msg('Aide à Levski et vision LAMP'),
    points: [msg('Missions Alliance Aid et kiosques de ravitaillement Kel-To.'), msg('LAMP amplifie la lumière dans le noir ; l’Aurora est refaite.')],
  },
  {
    v: '4.5',
    date: '2025-12-17',
    name: 'Dawn of Engineering',
    head: msg('L’ingénierie arrive'),
    points: [
      msg('Réseau de ressources, énergie, fusibles et relais, réparation des composants.'),
      msg('Incendies, chaleur, autodestruction ; rendu Vulkan amélioré.'),
    ],
    major: true,
  },
  {
    v: '4.4',
    date: '2025-11-19',
    name: 'Welcome to Nyx',
    head: msg('Nyx, troisième système du jeu'),
    points: [
      msg('Retour à Levski, anneau de Glaciem et nouveaux points de saut.'),
      msg('Missions et opérations propres à Nyx, dont le transport interstellaire.'),
    ],
    major: true,
  },
  {
    v: '4.3',
    date: '2025-08-16',
    name: 'Dark Territory',
    head: msg('Neige dynamique et installations d’Onyx'),
    points: [msg('La météo dynamique gagne la neige ; échelles améliorées.'), msg('Installations d’Onyx à explorer : laboratoires, ingénierie.')],
  },
  {
    v: '4.2',
    date: '2025-06-19',
    name: 'Storm Breaker',
    head: msg('Pluie dynamique et radiation'),
    points: [msg('Un nouveau danger : la radiation.'), msg('Échanges Wikelo enrichis, hiérarchie d’échange d’équipement.')],
  },
  {
    v: '4.1',
    date: '2025-03-27',
    name: 'Orbital Assault',
    head: msg('Plateformes orbitales et minage au sol'),
    points: [
      msg('Installations d’alignement Hathor et plateformes en orbite.'),
      msg('Wikelo, missions de collectionneur ; minage de véhicule et à pied refondu.'),
    ],
  },
  {
    v: '4.0',
    date: '2024-12-19',
    name: 'Destination Pyro',
    head: msg('Pyro, premier système après Stanton'),
    points: [
      msg('Server meshing en version statique : un monde, plusieurs serveurs.'),
      msg('Nouveaux minerais et ressources propres à Pyro, avant-postes colonisés.'),
    ],
    major: true,
  },
  {
    v: '3.24',
    date: '2024-08-29',
    name: 'Cargo Empires',
    head: msg('Les empires du fret'),
    points: [msg('Parcours des missions de transport refondu.'), msg('Nombreuses mises à jour de vaisseaux.')],
  },
  {
    v: '3.23',
    date: '2024-05-10',
    name: 'Adventure Beckons',
    head: msg('Carte stellaire et mobiGlas refondus'),
    points: [msg('Carte pour l’FPS, EVA T2 pour se déplacer en apesanteur.'), msg('Gros chantier moteur et nombreuses améliorations de confort.')],
  },
  {
    v: '3.22',
    date: '2023-12-14',
    name: 'Wrecks to Riches',
    head: msg('Épaves à explorer et salvage structurel'),
    points: [msg('Colonies abandonnées à fouiller.'), msg('Salvage structurel et nouvelles coiffures.')],
  },
  {
    v: '3.21',
    date: '2023-10-19',
    head: msg('Trois stations-portes de saut à Stanton'),
    points: [
      msg('Pyro Gateway, Magnus Gateway et Terra Gateway, aux points de saut.'),
      msg('Nouvelle mission légale et illégale, Arena Commander mis à jour.'),
    ],
  },
  {
    v: '3.20',
    date: '2023-09-19',
    head: msg('Le Hull C et la fin de Port Olisar'),
    points: [msg('Le cargo Hull C arrive.'), msg('Seraphim Station remplace Port Olisar.')],
  },
  {
    v: '3.19',
    date: '2023-05-16',
    head: msg('Lorville repensée et minage mis à jour'),
    points: [msg('La ville de Lorville est refaite, avec le RSI Lynx.'), msg('Minage de vaisseau et à pied rééquilibré.')],
  },
  {
    v: '3.18',
    date: '2023-03-10',
    head: msg('Streaming des entités, salvage et fret refondu'),
    points: [
      msg('Persistent Entity Streaming et rendu Gen12 : les objets durent, l’image change.'),
      msg('Salvage de vaisseau et à pied, nouveau système de fret, Vulture.'),
    ],
    major: true,
  },
  {
    v: '3.17',
    date: '2022-04-29',
    head: msg('Gadgets de minage et ravitaillement en vol'),
    points: [msg('Ravitaillement de vaisseau à vaisseau.'), msg('Revente du butin, hôpital de Lorville.')],
  },
  {
    v: '3.16',
    date: '2021-12-21',
    name: 'Return to Jumptown',
    head: msg('Retour à Jumptown'),
    points: [msg('Hôpital d’Area18, véhicules gravlev, primes atmosphériques.'), msg('Système de loi amélioré.')],
  },
  {
    v: '3.15',
    date: '2021-11-10',
    head: msg('Soins, inventaire physique et butin'),
    points: [msg('Nouveau système de soins.'), msg('Inventaire entièrement physique et génération de butin.')],
  },
  {
    v: '3.14',
    date: '2021-08-06',
    head: msg('Orison, ville de la géante gazeuse Crusader'),
    points: [msg('Orison ouvre : une ville flottante au-dessus de Crusader.'), msg('Combat spatial rééquilibré : condensateurs, missiles, énergie v2, radar.')],
    major: true,
  },
  {
    v: '3.13',
    date: '2021-04-22',
    head: msg('Réputation, amarrage et boucliers'),
    points: [msg('Système de réputation et amarrage de vaisseau à vaisseau v1.'), msg('Nouvelle technologie de boucliers, coques plus belles.')],
  },
  {
    v: '3.12',
    date: '2020-12-17',
    head: msg('Planètes de Stanton améliorées'),
    points: [msg('Zones restreintes d’Area18 et de Lorville refaites.'), msg('Minage rééquilibré, baies de platine sur Clio.')],
  },
  {
    v: '3.11',
    date: '2020-10-08',
    head: msg('Ponts cargo et réactions de force'),
    points: [msg('Ponts cargo et inventaires externes.'), msg('Réactions de force quand tu es touché.')],
  },
  {
    v: '3.10',
    date: '2020-08-05',
    head: msg('IA de combat plus tactique et GrimHEX finalisé'),
    points: [msg('Les ennemis utilisent les couvertures et plus d’armes.'), msg('GrimHEX devient une zone d’atterrissage complète.')],
  },
  {
    v: '3.9',
    date: '2020-04-29',
    head: msg('New Babbage, lunes de microTech et prison Klescher'),
    points: [
      msg('Intérieurs de New Babbage, lunes Calliope, Clio et Euterpe avec grottes.'),
      msg('Prison automatisée Klescher, nourriture dans les boutiques.'),
    ],
  },
  {
    v: '3.8',
    date: '2019-12-21',
    head: msg('microTech, la planète glacée'),
    points: [msg('Nouvelle planète microTech.'), msg('Missions pour les joueurs de combat, rendu visuel amélioré.')],
  },
  {
    v: '3.7',
    date: '2019-10-11',
    head: msg('Location de vaisseaux et minage à pied'),
    points: [msg('Kiosques de location de vaisseaux.'), msg('Minage de petites roches à pied, objets à récolter sur les planètes.')],
  },
  {
    v: '3.6',
    date: '2019-07-19',
    head: msg('Loi et criminalité refondues'),
    points: [msg('Les biens volés ne se vendent plus que dans des lieux peu recommandables.'), msg('Nouveau lanceur de jeu.')],
  },
  {
    v: '3.5',
    date: '2019-04-17',
    head: msg('ArcCorp, Area18 et personnages féminins'),
    points: [msg('Planète ArcCorp, lunes Lyria et Wala, zone d’atterrissage Area18.'), msg('Personnages féminins jouables, visage personnalisable.')],
  },
  {
    v: '3.4',
    date: '2018-12-21',
    head: msg('Le quartier d’affaires de Lorville'),
    points: [
      msg('Lorville Central Business District : showroom Hurston Dynamics, bourse de marchandises.'),
      msg('Variantes du Freelancer et Constellation Phoenix Emerald.'),
    ],
  },
  {
    v: '3.3',
    date: '2018-11-09',
    head: msg('Le streaming des conteneurs d’objets'),
    points: [msg('Object Container Streaming : gros gain de performances.'), msg('Nouvelles missions et mises à jour de vaisseaux.')],
    major: true,
  },
  {
    v: '3.2',
    date: '2018-06-30',
    head: msg('Minage et lien quantique'),
    points: [msg('Minage de vaisseau, quantum linking en groupe.'), msg('Tourelles à distance et nouveaux systèmes de groupe.')],
  },
  {
    v: '3.1',
    date: '2018-03-31',
    head: msg('Personnalisation et balises de service'),
    points: [msg('Création et personnalisation de personnage, balises de service.'), msg('Plusieurs nouveaux vaisseaux.')],
  },
  {
    v: '3.0',
    date: '2017-12-23',
    head: msg('L’univers persistant'),
    points: [msg('Premiers lieux du système Stanton : planètes, lunes et stations.'), msg('Endurance, souffle et rythme cardiaque du joueur.')],
    major: true,
  },
  {
    v: '2.6',
    date: '2016-12-23',
    head: msg('Star Marine et combat à pied'),
    points: [msg('Premier module FPS Star Marine, avec scores.'), msg('Emotes de combat et santé du joueur.')],
  },
  {
    v: '2.5',
    date: '2016-08-25',
    head: msg('Item System 2.0 et nouvel atterrissage'),
    points: [msg('Système d’objets 2.0 et santé du joueur 2.0.'), msg('Nouveau système d’atterrissage et boutiques.')],
  },
  {
    v: '2.4',
    date: '2016-06-09',
    head: msg('Primes, réputation et aUEC'),
    points: [msg('Système de primes et de réputation.'), msg('L’aUEC, la monnaie de l’alpha, apparaît.')],
  },
  {
    v: '2.3',
    date: '2016-03-26',
    head: msg('ArcCorp et composants de vaisseau'),
    points: [msg('ArcCorp rejoint les lieux jouables.'), msg('Composants de vaisseau mis à jour, animations à la première personne.')],
  },
  {
    v: '2.2',
    date: '2016-03-04',
    head: msg('Crusader et premiers systèmes de jeu'),
    points: [msg('Crusader, premier lieu du système.'), msg('Espace surveillé, primes, hostilité, groupe et social.')],
  },
  {
    v: '2.1',
    date: '2016-01-15',
    head: msg('Hangar et Arena Commander'),
    points: [msg('Mises à jour du hangar et d’Arena Commander.')],
  },
  {
    v: '2.0',
    date: '2015-12-11',
    head: msg('Hangar et Arena Commander, version 2'),
    points: [msg('Premières bases de l’alpha 2 : modules Hangar et Arena Commander.')],
  },
]

export const patchId = (v: string) => `v${v.replace('.', '-')}`
export const patchEra = (v: string) => v.split('.')[0]

// a >= b for versions like 4.10 or 5.0.1
export function versionAtLeast(a: string, b: string) {
  const x = a.split('.').map(Number)
  const y = b.split('.').map(Number)
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)
  return true
}
