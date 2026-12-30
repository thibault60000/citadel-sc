import { IMG } from './images'
import type { PlayGuide } from './types'

export const contestedZones: PlayGuide = {
  slug: 'contested-zones',
  kind: 'lieu',
  title: 'Zones contestées et hangar exécutif',
  kicker: 'Pyro · les 7 cartes mères',
  summary:
    'La boucle complète : cartes rouges dans les bases Supervisor, cartes mères 1 à 3 à Checkmate, 4 et 7 à Orbituary, 5 et 6 à Ruin Station, puis le hangar exécutif pour repartir avec un vaisseau.',
  cover: IMG.czCover,
  system: 'Pyro · 5 lieux',
  facts: [
    { label: 'Accès', value: 'Libre, sans réputation', tone: 'green' },
    { label: 'Joueurs', value: 'Solo possible, 3 à 5 idéal' },
    {
      label: 'Récompense',
      value: 'Vaisseau Executive + grade A',
      tone: 'amber',
    },
    { label: 'Danger', value: 'JcJ partout, PNJ costauds', tone: 'red' },
  ],
  gear: [
    'Armure moyenne ou lourde que tu acceptes de perdre, et une arme de courte portée',
    'Stylos médicaux en quantité, et un point de réapparition en Pyro',
    'Des fusibles d’avance (salvage d’épaves ou avant-postes), en plus de ceux sur place',
    'Un sac à dos pour les cartes et les cartes mères',
    'Un cargo pour la fin : le hangar exécutif regorge de composants',
  ],
  steps: [
    {
      title: 'Comprendre les portes',
      text: [
        'Porte à fusible : un fusible (boîtiers rouges qui crépitent près de la porte) dans la prise en bas à gauche. Elle se referme seule après 30 à 60 s ; referme-la derrière toi.',
        'Porte à carte : la carte de la bonne couleur dans la fente sous le panneau. Rouge Supervisor, bleue Security, et trois cartes spéciales à Ruin (Crypt, Wasteland, Last Resort).',
        'Porte à minuterie (Ruin) : ouverte 1 min toutes les 20 min, impossible à forcer.',
      ],
      image: IMG.czCrypt,
      tip: 'Si l’action « insérer le fusible » n’apparaît pas : pose-le au sol, prends-le au rayon tracteur, oriente-le flèche vers le bas jusqu’au contour vert.',
    },
    {
      title: '1. Bases Supervisor : les cartes rouges',
      text: [
        'PYAM-SUPVISR-3-4 ou 3-5, aux points L4 / L5 de Bloom (zoome à la main sur la carte stellaire, elles n’apparaissent pas à la recherche).',
        'Une porte à fusible, puis le passage secret au plafond mène à l’imprimante. 30 min de recharge par imprimante.',
      ],
      image: IMG.czSupervisor,
    },
    {
      title: '2. Checkmate : cartes mères 1, 2, 3',
      text: [
        'Fais le plein de cartes bleues (4 imprimantes à deux portes à fusible de l’entrée).',
        'Carte mère 1 : fusible puis porte rouge, aile nord. Cartes mères 2 et 3 : le hangar de la zone, par la porte rouge puis une bleue, ou par deux portes bleues.',
      ],
      image: IMG.czCheckmate,
    },
    {
      title: '3. Orbituary : cartes mères 4 et 7',
      text: [
        'Tout passe par la porte rouge au centre. Carte mère 4 : aile ouest après un second fusible. Carte mère 7 : le hangar au nord-est, derrière deux portes bleues.',
        'Ses imprimantes bleues sont derrière la porte rouge : arrive avec tes cartes de Checkmate.',
      ],
      image: IMG.czOrbituary,
    },
    {
      title: '4. Ruin Station : cartes mères 5 et 6',
      text: [
        'Va chercher la carte Crypt (aile sud de la Ghost Arena, une porte à fusible).',
        'Attends l’ouverture du coffre : lumières bleues 30 s avant, blanches pendant la minute d’ouverture.',
        'Carte mère 6 en hauteur dans la deuxième salle, carte mère 5 derrière la porte Crypt.',
      ],
      image: IMG.czRuin,
    },
    {
      title: '5. Hangar exécutif',
      text: [
        'PYAM-EXHANG-0-1 près de l’étoile : trois bases, une seule active. Dans la zone EVA, il faut au moins un voyant vert et aucun rouge.',
        'Insère les 7 cartes mères : la porte reste ouverte 30 min. Un joueur réclame le vaisseau au terminal ; la porte du hangar s’ouvre ensuite 10 min, une seule fois.',
      ],
      image: IMG.czHangar,
    },
  ],
  rewards: [
    'Un vaisseau : F7A Mk II, F8C, Corsair, Cutlass Black, Syulen, Meteor ou Scorpius (versions PYAM Exec), ou le Guardian MX Wikelo War Special',
    'Composants de vaisseau de grade A et armes rares (lance-grenades, railguns) dans le hangar',
    'Composants de grade B et armes de vaisseau derrière les portes des stations',
  ],
  tips: [
    'Fais la tournée dans l’ordre : rouges → Checkmate → Orbituary → Ruin → hangar, pour ne jamais revenir sur tes pas.',
    'Note qui porte quelle carte mère : en perdre une, c’est tout recommencer pour ce numéro.',
    'Une copie en double ne remplace pas un numéro manquant.',
    'Ne fais pas les fonds de tiroir avec les cartes mères sur toi : extrais d’abord.',
    'Les imprimantes affichent parfois un faux 00:00 : essaie quand même.',
  ],
  dangers: ['Joueurs embusqués aux portes', 'PNJ qui réapparaissent', 'Fermeture mortelle du hangar exécutif'],
  gallery: [
    { src: IMG.czBoard, caption: 'Une carte mère (comp-board)' },
    { src: IMG.czHangar, caption: 'Entrée du hangar exécutif' },
    { src: IMG.czRuin, caption: 'Ruin Station' },
  ],
  links: [
    { href: '/contested-zones', label: 'Plans 3D des zones' },
    { href: '/contested-zones/supervisor', label: 'Bases Supervisor' },
    { href: '/contested-zones/checkmate', label: 'Checkmate' },
    { href: '/contested-zones/orbituary', label: 'Orbituary' },
    { href: '/contested-zones/ruin', label: 'Ruin Station' },
    { href: '/contested-zones/executive-hangar', label: 'Hangar exécutif' },
  ],
}
