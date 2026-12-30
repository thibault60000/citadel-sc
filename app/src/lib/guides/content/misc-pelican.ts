import { IMG } from './images'
import type { PlayGuide } from './types'

export const miscPelican: PlayGuide = {
  slug: 'misc-pelican',
  kind: 'vehicule',
  title: 'Débloquer le MISC Pelican',
  kicker: 'Contrat unique · Nyx I',
  summary: 'Un seul contrat offre ce petit camion de fret. Avant de le voir au tableau, il faut atteindre trois rangs de réputation : voici comment y arriver.',
  cover: IMG.pelican,
  render: true,
  system: 'Nyx · Nyx I et Levski',
  facts: [
    { label: 'Récompense', value: 'MISC Pelican, 2 SCU', tone: 'green' },
    { label: 'Rangs à atteindre', value: '3 réputations' },
    { label: 'Contrats à faire', value: 'Environ 49, puis le contrat final' },
    { label: 'Où s’installer', value: 'People’s Service Station Delta' },
  ],
  plan: {
    goals: [
      { faction: 'Hockrow Agency', slug: 'hockrow-agency', rank: 'Veteran Contractor', points: 4800, step: 5, steps: 7 },
      { faction: 'Mercenary Guild', slug: 'mercenary-guild', rank: 'Head Contractor', points: 5050, step: 6, steps: 6 },
      { faction: 'Interstellar Transport Guild', slug: 'interstellar-transport-guild', rank: 'Head Contractor', points: 5050, step: 6, steps: 6 },
    ],
    scopes: [
      { name: 'Local', text: 'Tout près de ton point de départ. Rapporte le moins.' },
      { name: 'Regional', text: 'Une zone plus large autour de toi.' },
      { name: 'Global', text: 'N’importe où sur Nyx I. Rapporte le plus.' },
      { name: 'Intra-System', text: 'N’importe où dans le système Nyx.' },
    ],
    routes: [
      {
        title: 'Hockrow Agency et Mercenary Guild en même temps',
        intro: 'Chaque contrat Hockrow fait monter les deux réputations à la fois.',
        guild: 'Mercenary Guild',
        jobs: [
          { runs: 11, contracts: ['Stolen Item Recovery'], scope: 'Regional', text: 'Ouvert dès le début.', guild: 150, faction: ['Hockrow Agency', 175] },
          {
            runs: 11,
            contracts: ['Retrieve Ransomed Goods'],
            scope: 'Global',
            text: 'S’ouvre à 1 550 points de guilde.',
            opens: 1550,
            guild: 200,
            faction: ['Hockrow Agency', 400],
          },
          {
            runs: 3,
            contracts: ['Shadow Server Virus Upload', 'Recover High-Value Item'],
            scope: 'Global',
            text: 'S’ouvrent à 3 750 points de guilde et rapportent autant l’un que l’autre. Évite la version Local du second : elle paie quatre fois moins.',
            opens: 3750,
            guild: 400,
            faction: ['Hockrow Agency', 400],
          },
        ],
      },
      {
        title: 'Interstellar Transport Guild, avec Covalex',
        intro: 'Il faut un vaisseau qui emporte au moins 465 SCU.',
        guild: 'Interstellar Transport Guild',
        jobs: [
          {
            runs: 1,
            contracts: ['Opportunity for Independent Cargo Hauler'],
            scope: 'Intra-System',
            text: 'Commence par celui-ci : 6 SCU seulement, et il ouvre d’autres transports Covalex dans Nyx.',
            guild: 50,
            faction: ['Covalex', 50],
          },
          {
            runs: 13,
            contracts: ['Large Supply Delivery to Planet', 'Large Mining Supplies Delivery Off-World', 'Large Multi-Delivery Supply Run'],
            scope: 'Intra-System',
            text: 'De 380 à 465 SCU par voyage. Prends celui qui est disponible, ils rapportent autant.',
            guild: 200,
            faction: ['Covalex', 400],
          },
          {
            runs: 10,
            contracts: ['Large Multi-Pickup Construction Run'],
            scope: 'Global',
            text: 'S’ouvre à 2 600 points de guilde. 435 SCU à charger en plusieurs points.',
            opens: 2600,
            guild: 250,
            faction: ['Covalex', 425],
          },
        ],
      },
      {
        title: 'Petit vaisseau : la même guilde, avec Red Wind',
        intro: 'À la place des transports Covalex : une à trois caisses par contrat, quatre voyages de plus.',
        guild: 'Interstellar Transport Guild',
        instead: true,
        jobs: [
          { runs: 11, contracts: ['Return Missing Box'], scope: 'Regional', text: 'Ouvert dès le début.', guild: 150, faction: ['Red Wind Linehaul', 175] },
          {
            runs: 17,
            contracts: ['Lost Shipment Recovery'],
            scope: 'Regional',
            text: 'La version à 200 points s’ouvre à 1 550 points de guilde.',
            opens: 1550,
            guild: 200,
            faction: ['Red Wind Linehaul', 400],
          },
        ],
      },
    ],
  },
  gear: [
    'Armure, arme et de quoi te soigner : attends-toi à des ennemis chez Hockrow et sur le contrat final',
    'Un vaisseau d’au moins 465 SCU pour les gros transports, comme le C2 Hercules',
    'Ou un petit vaisseau avec soute si tu choisis Red Wind',
  ],
  steps: [
    {
      title: 'Accepte « Tools Stolen from Teach’s »',
      text: [
        'Va dans un Guild Hall de Nyx I et ouvre le tableau de la Mercenary Guild.',
        'Le contrat est donné par Hockrow Agency, dans la portée Intra-System. S’il n’apparaît pas, vérifie tes trois rangs.',
      ],
    },
    {
      title: 'Récupère les outils de Cleever',
      text: [
        'Rejoins le lieu indiqué et nettoie la zone avant de toucher à la caisse.',
        'La caisse à outils se porte à deux mains : tu ne peux pas tirer en la tenant.',
      ],
    },
    {
      title: 'Livre-les à Levski',
      text: ['Dépose la caisse dans le casier de livraison de Teach’s Ship Shop, à Levski.'],
      image: IMG.levski,
    },
    {
      title: 'Récupère ton Pelican',
      text: ['Le camion est envoyé à ton lieu de résidence (« home location »).'],
    },
  ],
  rewards: ['MISC Pelican : camion de fret léger, 1 place, 2 SCU', 'Trois rangs élevés, utiles pour les autres contrats de Nyx I'],
  tips: [
    'People’s Service Station Delta est la station la plus proche de Nyx I. Levski est un bon second choix.',
    'Le contrat final ne se termine qu’une fois, et seul le joueur qui l’accepte reçoit le camion.',
    'Les totaux partent de zéro : si tu as déjà de la réputation, il te faudra moins de contrats.',
  ],
  dangers: ['Ennemis sur le lieu des outils', 'Mains prises pendant le transport'],
  contracts: /^Tools Stolen from Teach/i,
  links: [
    { href: '/ships/misc-raptor-cargo', label: 'Fiche du MISC Pelican' },
    { href: '/contracts/reputations', label: 'Toutes les réputations' },
    { href: '/map/nyx-i', label: 'Nyx I sur la carte' },
    { href: '/guides/cargo-hauling', label: 'Guide du transport de fret' },
  ],
}
