import { IMG } from './images'
import type { PlayGuide } from './types'

export const cargoHauling: PlayGuide = {
  slug: 'cargo-hauling',
  kind: 'activite',
  title: 'Transport de fret',
  kicker: 'Caisses, monte-charges et contrats',
  summary:
    'Charger des conteneurs, les déposer au monte-charge et monter les rangs de Covalex, Red Wind ou Ling Family : tailles de caisses, types de contrats et pièges, surtout dans Pyro.',
  cover: IMG.hullC,
  system: 'Stanton · Pyro · Nyx',
  facts: [
    {
      label: 'Pour débuter',
      value: 'Contrats Direct Small (4 SCU)',
      tone: 'green',
    },
    { label: 'Contrats', value: 'Covalex, Red Wind, Ling, Dead Saints' },
    {
      label: 'Gros contrats',
      value: 'Jusqu’à ~2 M aUEC (Maître)',
      tone: 'amber',
    },
    { label: 'Danger', value: 'Pyro : avant-postes exposés', tone: 'red' },
  ],
  gear: [
    'Un vaisseau cargo dont la rampe accepte la taille des caisses (pas seulement le total en SCU)',
    'Un rayon tracteur : multi-outil pour les petites caisses, MaxLift ou ATLS (jusqu’à 32 SCU) pour les grosses',
    'Du temps : certains contrats ont un délai, passé lequel la cargaison est réputée volée',
  ],
  steps: [
    {
      title: 'Livraison, transport, interstellaire : la différence',
      text: [
        'Livraison : un petit colis porté à la main (jusqu’à 0,25 SCU), 25 000 à 100 000 aUEC (FTL, Covalex, Red Wind, Bit Zeros…).',
        'Transport (hauling) : des conteneurs de 1 à 32 SCU à déplacer. Le nom du contrat dit tout : rang, type, distance, taille.',
        'Direct : 2 lieux seulement. Local : autour d’une planète. Stellaire : entre planètes du même système. Interstellaire : entre systèmes par les points de saut.',
      ],
      image: IMG.raft,
    },
    {
      title: 'La taille des caisses suit ton rang',
      text: [
        'Rangs Covalex, Red Wind et Ling : Apprenti, Recrue, Junior, Membre, Expérimenté, Senior, Maître.',
        'Small : jusqu’à 24 SCU en caisses de 4. Medium : caisses de 8 jusqu’à Membre, puis 200 à 600 SCU en caisses de 16. Large : plus de 600 SCU en caisses de 32.',
        'Vérifie que ton vaisseau accepte la plus grosse caisse : une 32 SCU fait 10 m de long.',
      ],
    },
    {
      title: 'Charger au monte-charge',
      text: [
        'Dans le Freight Manager du monte-charge (hangar, centre de distribution, certains avant-postes, extérieur des stations et de Levski), fais passer les caisses de l’entrepôt au plateau, puis monte le plateau.',
        'Au rayon tracteur, pose les caisses sur la grille de ton vaisseau : elles doivent s’y fixer.',
        'Tailles des monte-charges : petit 120 SCU, moyen 224, grand 896, très grand 1 120.',
      ],
      image: IMG.freightManager,
    },
    {
      title: 'Livrer',
      text: [
        'À destination, pose les caisses sur la grille du monte-charge et descends le plateau.',
        'Sur l’écran de soumission, vérifie que chaque caisse est reconnue, puis confirme. La paie est au prorata de ce qui est livré.',
        'La cargaison d’un contrat est unique : une marchandise identique achetée ailleurs ne compte pas.',
      ],
      image: IMG.freightElevator,
    },
    {
      title: 'Les avant-postes de Pyro',
      text: [
        'Les contrats préviennent eux-mêmes : routes risquées, avant-postes CFP exposés à l’activité illégale.',
        'Pas d’armistice hors des stations : on peut te tirer dessus pendant que tu décharges, et certains avant-postes ont des tourelles ou des joueurs embusqués.',
        'Les avant-postes sans monte-charge se livrent à la main : sors les caisses au rayon tracteur et dépose-les à l’endroit indiqué par le contrat.',
      ],
      image: IMG.freightBase,
      tip: 'Fais un tour au-dessus de l’avant-poste avant de te poser, et ne laisse jamais la rampe ouverte sans surveillance.',
    },
  ],
  rewards: [
    'Des revenus réguliers, de 100 000 aUEC (Apprenti) à environ 2 M aUEC (Maître)',
    'La réputation des sociétés de transport, qui débloque les grosses caisses',
    'Des plans de fabrication sur certains contrats',
  ],
  tips: [
    'Charge les plus grosses caisses en premier.',
    'Une caisse qui ne s’accroche pas : tourne-la et refais l’approche.',
    'Une caisse manquante n’est pas à racheter : revérifie les étapes du contrat.',
    'Si le monte-charge du hangar bugue, essaie celui de l’extérieur (teste avec un objet sans valeur).',
    'L’assurance du vaisseau ne rembourse pas la cargaison : une soute perdue est perdue.',
  ],
  dangers: ['Embuscades aux avant-postes de Pyro', 'Délais : cargaison réputée volée', 'Rampes trop étroites pour les grosses caisses'],
  gallery: [
    { src: IMG.c2Hold, caption: 'Soute d’un C2 Hercules' },
    { src: IMG.srvTow, caption: 'Remorquage d’un conteneur' },
    { src: IMG.freightLevski, caption: 'Petit monte-charge à Levski' },
  ],
  contracts: /Cargo Haul|Hauler Needed|New Haulers|Shipment|Inter-Outpost/i,
  extra: 'containers',
  links: [
    { href: '/routes', label: 'Routes commerciales' },
    {
      href: '/ships?career=Transporter',
      label: 'Vaisseaux de transport',
    },
  ],
}
