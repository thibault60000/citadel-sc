import { IMG } from './images'
import type { PlayGuide } from './types'

export const stormBreaker: PlayGuide = {
  slug: 'storm-breaker',
  kind: 'lieu',
  title: 'Storm Breaker et complexe Lazarus',
  kicker: 'ASD · Pyro IV puis Pyro I',
  summary:
    'Infiltrer un centre de données ASD sur Pyro IV, traverser la tempête de Pyro I jusqu’au complexe Lazarus, faire éclore un œuf de Valakkar et abattre le ver géant Apex.',
  cover: IMG.lazarus,
  system: 'Pyro · Pyro IV et Pyro I',
  facts: [
    { label: 'Accès', value: 'Activité libre, sans contrat', tone: 'green' },
    { label: 'Joueurs', value: '3 à 6 conseillés' },
    { label: 'Boss', value: 'Valakkar Apex', tone: 'red' },
    {
      label: 'Exclusif',
      value: 'Armes VOLT, ATLS-RAD, Sterling',
      tone: 'amber',
    },
  ],
  gear: [
    'Combinaison de protection Sterling, obligatoire dans la salle de l’œuf (Stanton Gateway ou Ruin Station)',
    'Stylos de décontamination si tu restes en armure lourde',
    'Mitrailleuses (LMG) : environ 4 000 cartouches pour un trio contre l’Apex',
    'Multi-outil avec embouts tracteur et minage pour la récolte finale',
  ],
  steps: [
    {
      title: 'Phase 1 : centre de données Farro (Pyro IV)',
      text: [
        'Choisis l’un des 10 centres de données. Détruis les tourelles ou approche au sol depuis 2 km.',
        'Récupère la carte de maintenance ASD sur le bureau de l’abri d’urgence, près de la cour (elle réapparaît toutes les 2 h).',
      ],
      image: IMG.farro,
    },
    {
      title: 'Phase 1 : les salles biométriques',
      text: [
        'Le salon de direction et le labo d’étude des tempêtes exigent un scan biométrique.',
        'Assomme un scientifique sans le tuer, traîne-le jusqu’au scanner et réveille-le une seconde au stylo médical. Ou enfile ses vêtements.',
      ],
    },
    {
      title: 'Phase 1 : imprimer la carte Lazarus',
      text: [
        'Trouve le code à 5 chiffres sur un ordinateur portable du Data Processing, puis entre-le dans la Tour 01.',
        'L’impression dure 3 minutes. Une force d’intervention arrive, et il faut réactiver la console à 50 %.',
      ],
      image: IMG.farroData,
    },
    {
      title: 'Phase 2 : rejoindre Lazarus (Pyro I)',
      text: [
        'Un champ de distorsion coupe l’alimentation des vaisseaux sous 12 km d’altitude : pose-toi à une station de transit et prends la navette automatique (25 km).',
        'Sur place, fixe ta réapparition à l’infirmerie extérieure.',
        'L’ATLS-RAD est le seul engin insensible à la distorsion : ouvre son garage avec la carte ASD, installe la batterie, et deux joueurs pressent les terminaux en même temps.',
      ],
      image: IMG.lazarusHub,
    },
    {
      title: 'Phase 3 : l’œuf de Valakkar',
      text: [
        'En combinaison Sterling, entre dans le Specimen Cache avec la carte Lazarus et lance la « cuisson » de l’œuf. Les alarmes se déclenchent ; une interaction console est nécessaire pendant le compte à rebours.',
        'L’œuf expire 15 minutes après : porte-le à la main jusqu’à la tour d’appel, en repoussant les petits vers.',
      ],
      image: IMG.egg,
      tip: 'N’utilise pas le rayon tracteur sur l’œuf : il peut passer à travers le sol.',
    },
    {
      title: 'Phase 4 : le Valakkar Apex',
      text: [
        'Insère l’œuf dans la tour : le ver géant apparaît.',
        'Seuls les pustules vertes et l’intérieur de la gueule encaissent les dégâts (éclaboussure verte = touché).',
        'Reste entre 150 et 750 m : crachat de bile jusqu’à 750 m, et frappe au sol mortelle sous 150 m.',
      ],
      image: IMG.valakkar,
    },
    {
      title: 'Récolte',
      text: [
        'Arrache les 6 crocs au rayon tracteur et mine les 15 perles Apex au multi-outil.',
        'Dépose le butin dans les monte-charges à sens unique du complexe : on le récupère en sécurité au hub de transport.',
      ],
    },
  ],
  rewards: [
    'Crocs et perles d’Apex : revente et contrats Rayari (œufs, crocs, perles de Valakkar irradiés)',
    'Armes VOLT, combinaison Sterling, accès à l’ATLS-RAD',
    'Loot des labos ASD',
  ],
  tips: ['Prépare une équipe : une personne porte l’œuf, les autres la couvrent.', 'Les monte-charges sont la seule sortie sûre pour le butin.'],
  dangers: ['Radiations fortes', 'Distorsion qui coupe les vaisseaux', 'Frappe au sol mortelle de l’Apex'],
  gallery: [
    { src: IMG.storm, caption: 'Tempête polaire de Pyro I' },
    { src: IMG.specimenCache, caption: 'Accès au Specimen Cache' },
    { src: IMG.asdSuit, caption: 'Combinaisons ASD et râtelier' },
  ],
  contracts: /Irradiated Valakkar/i,
  links: [
    { href: '/gear', label: 'Armures' },
    { href: '/weapons', label: 'Armes (VOLT, ATLS-RAD)' },
    { href: '/crafting', label: 'Plans de fabrication' },
  ],
}
