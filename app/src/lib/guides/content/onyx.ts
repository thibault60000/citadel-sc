import { IMG } from './images'
import type { PlayGuide } from './types'

export const onyx: PlayGuide = {
  slug: 'onyx',
  kind: 'lieu',
  title: 'Installations Onyx (ASD)',
  kicker: 'Dossier Jorrit · Stanton',
  summary:
    'Labos souterrains abandonnés d’Associated Science & Development. L’Agence Hockrow t’envoie fouiller leurs archives, jusqu’au projet Hyperion et ce qui se cache dans le Site B.',
  cover: IMG.onyxOutside,
  system: 'Stanton · une centaine de sites',
  facts: [
    { label: 'Donneur', value: 'Agence Hockrow' },
    { label: 'Accès', value: 'Contrats « Jorrit Dossier »', tone: 'violet' },
    { label: 'Joueurs', value: 'Solo possible, 2 à 4 conseillés' },
    { label: 'Danger', value: 'Radiations + Kopions', tone: 'red' },
  ],
  gear: [
    'Armure avec bonne protection aux radiations, ou stylos de décontamination',
    'Arme FPS de courte portée et beaucoup de munitions',
    'Multi-outil et fusibles',
    'Stylos médicaux : le hall a 3 lits médicaux de niveau 1',
  ],
  steps: [
    {
      title: 'Phase 1 : entrer et explorer',
      text: [
        'Accepte « Jorrit Dossier: Onyx Personnel Files » puis « Access Engineering Files ». Le marqueur quantique mène à l’installation, accessible par deux grands hangars.',
        'Le hall central donne à gauche sur l’Ingénierie (secteur A) et à droite sur la Recherche (secteur B).',
      ],
      image: IMG.onyxLobby,
    },
    {
      title: 'Phase 2 : récupérer les données',
      text: [
        'Quatre contrats en parallèle : données de l’anomalie énergétique, de sécurité, sismiques et de consommation électrique.',
        'Le cœur énergétique (secteur A) est un dôme avec une anomalie qui envoie une impulsion de radiations toutes les 30 secondes : avance entre deux impulsions.',
        'La Recherche descend sur 9 sous-niveaux : on y passe en sautant dans les cages d’ascenseur et le puits de descente.',
      ],
      image: IMG.onyxCore,
    },
    {
      title: 'Phase 3 : projet Hyperion',
      text: [
        'Le niveau 6 abrite un Vanduul Glaive suspendu (xénotechnologie) et le labo d’énergie. Les niveaux 8 et 9 sont infestés de Kopions échappés.',
        'L’ascenseur au fond de l’atrium (niveau 9) mène au Site B, une grotte avec inspection cargo et labo Hyperion.',
        'Au bout du labo : le spécimen. Les contrats « Updated … Data » relancent la boucle avec des données mises à jour.',
      ],
      image: IMG.onyxGlaive,
    },
  ],
  rewards: [
    'Paie croissante jusqu’à ~770 000 aUEC pour Project Hyperion',
    '« Jorrit Dossier: Lab Sample » : contrat de minage à plus d’un million',
    'Suite de l’histoire : la piste mène aux contrebandiers de technologie Vanduul (InterSec, Nyx)',
  ],
  tips: ['L’Agence Hockrow n’exige pas de rang : ces contrats sont ouverts à tous.', 'Note où sont les lits médicaux du hall : c’est ton point de repli.'],
  dangers: ['Impulsions de radiations dans le cœur', 'Kopions aux niveaux 8-9', 'Chutes dans les puits'],
  gallery: [
    { src: IMG.onyxLab, caption: 'Labo du projet Hyperion' },
    { src: IMG.onyxSpecimen, caption: 'Le spécimen du Site B' },
    { src: IMG.onyxGlaive, caption: 'Xénotechnologie, niveau 6' },
  ],
  contracts: /^Jorrit Dossier/i,
  links: [
    {
      href: '/guides/vanduul-smugglers',
      label: 'La suite : contrebandiers Vanduul',
    },
  ],
}
