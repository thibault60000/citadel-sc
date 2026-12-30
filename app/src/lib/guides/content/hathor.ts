import { IMG } from './images'
import type { PlayGuide } from './types'

export const hathor: PlayGuide = {
  slug: 'hathor',
  kind: 'lieu',
  title: 'Laser orbital Hathor',
  kicker: 'Align & Mine · Daymar et Aberdeen',
  summary:
    'Aligner trois stations au sol, alimenter une plateforme orbitale avec leurs batteries, puis tirer un laser géant qui creuse une grotte remplie de minerais exclusifs pour Wikelo.',
  cover: IMG.attritus,
  system: 'Stanton · Daymar et Aberdeen',
  facts: [
    { label: 'Accès', value: 'Activité libre, sans contrat', tone: 'green' },
    { label: 'Joueurs', value: '3 à 5 conseillés' },
    {
      label: 'Minerais exclusifs',
      value: 'Carinite, Jaclium, Saldynium',
      tone: 'amber',
    },
    { label: 'Danger', value: 'Mercenaires + vers Valakkar', tone: 'red' },
  ],
  gear: [
    'Rayon tracteur MaxLift : obligatoire pour déplacer les batteries industrielles',
    'Multi-outil avec embouts minage et tracteur, plus des fusibles pour les panneaux électriques',
    'Greycat ROC ou ATLS GEO pour les gros nœuds dans la grotte',
    'Vaisseau médical de niveau 3 (Terrapin Medic…) : les PNJ tuent vite',
  ],
  steps: [
    {
      title: 'Choisir sa plateforme',
      text: [
        'Quatre plateformes laser orbitales (OLP) : Attritus et Lamina au-dessus de Daymar, Ruptura et Vivere au-dessus d’Aberdeen.',
        'Chacune est reliée à trois stations au sol (PAF, Planetary Alignment Facilities) : il faut les faire toutes les trois.',
      ],
      image: IMG.lamina,
    },
    {
      title: 'Station au sol : les cartes',
      text: [
        'Récupère des cartes de maintenance bleues dans les bâtiments extérieurs.',
        'Utilise-les aux bornes des garages doubles pour imprimer des cartes rouges.',
      ],
      tip: 'Regarde les écrans des bornes avant d’insérer une carte : un compte à rebours indique si elle est encore en recharge.',
    },
    {
      title: 'Station au sol : l’alignement',
      text: [
        'Avec les cartes rouges, entre dans les « salles rouges » au pied de l’antenne et ramasse les trois lames d’alignement.',
        'Insère-les dans la station de contrôle au rez-de-chaussée, avec 60 secondes d’attente entre chaque.',
        'Chaque insertion fait apparaître des jeunes Valakkar qui crachent à distance : reste mobile.',
      ],
      tip: 'Certaines salles rouges sont accessibles en parkour, sans carte.',
    },
    {
      title: 'Station au sol : la batterie',
      text: [
        'Une fois alignée, la porte jaune du garage s’ouvre : sors la batterie industrielle au MaxLift.',
        'Recommence sur les deux autres stations : il faut trois batteries.',
      ],
    },
    {
      title: 'Plateforme orbitale : alimenter et amorcer',
      text: [
        'Monte à la plateforme et installe les trois batteries au bout intérieur des deux grands bras d’atterrissage.',
        'Descends à la salle de contrôle du laser (niveau inférieur) et amorce le laser quand tous les voyants sont verts.',
        'Récupère la carte de tir imprimée.',
      ],
      image: IMG.ruptura,
      tip: 'Fouille les quatre salles de stockage de la plateforme : il y a du matériel en plus.',
    },
    {
      title: 'Tirer et miner',
      text: [
        'Redescends au bunker de tir, à environ 1 km du point d’impact, signalé par une balise rouge. Insère la carte et déclenche le laser.',
        'Entre dans la grotte creusée : petits nœuds au multi-outil, gros nœuds au ROC ou au GEO.',
        'Ces minerais sont très sensibles : dose la puissance au millimètre ou ils se brisent.',
      ],
      image: IMG.vivere,
    },
  ],
  rewards: [
    'Carinite, Jaclium et Saldynium : demandés par Wikelo',
    'Loot des stations au sol : SMG Custodian « Executive Edition », pièces d’armure Antium',
    'Composants de vaisseau dans les garages (boucliers, refroidisseurs, centrales militaires)',
  ],
  tips: [
    'Les mercenaires réapparaissent vite : avance sur l’objectif plutôt que de tout nettoyer.',
    'Pose un point de réapparition médical près des stations au sol.',
  ],
  dangers: ['Mercenaires PNJ à gros dégâts', 'Jeunes Valakkar à chaque lame insérée', 'Chaleur extrême sur Aberdeen'],
  gallery: [
    { src: IMG.hathorStation, caption: 'Station d’alignement Hathor' },
    { src: IMG.attritus, caption: 'Attritus OLP, Daymar' },
    { src: IMG.ruptura, caption: 'Ruptura OLP, Aberdeen' },
  ],
  links: [
    { href: '/minerals', label: 'Minerais' },
    { href: '/wikelo', label: 'Échanges Wikelo' },
    { href: '/gear/set/set-antium', label: 'Armure Antium' },
  ],
}
