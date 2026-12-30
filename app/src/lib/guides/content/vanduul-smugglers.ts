import { IMG } from './images'
import type { PlayGuide } from './types'

export const vanduulSmugglers: PlayGuide = {
  slug: 'vanduul-smugglers',
  kind: 'lieu',
  title: 'Contrebandiers de technologie Vanduul',
  kicker: 'InterSec · station QV assiégée, Nyx',
  summary:
    'InterSec traque ceux qui ont fourni corps et technologie Vanduul au Dr Jorrit. La piste mène à une station QV assiégée par les Vanduul, en sept étapes, avec un Polaris à aborder.',
  cover: IMG.qvOdin,
  system: 'Nyx',
  facts: [
    { label: 'Donneur', value: 'InterSec Defense Solutions' },
    { label: 'Réputation', value: 'Prestataire Junior', tone: 'violet' },
    { label: 'Onglet', value: 'Investigation' },
    { label: 'Danger', value: 'Vanduul en vaisseau et au sol', tone: 'red' },
  ],
  gear: [
    'Un chasseur solide pour les vagues de 4 Vanduul',
    'Arme FPS de courte portée (combat rapproché à bord du Polaris)',
    'Multi-outil pour réparer les tuyaux et ouvrir des passages',
    'Une personne en Cambio pour passer au vestiaire de la sécurité',
  ],
  steps: [
    {
      title: 'Débloquer',
      text: [
        'Monte InterSec au rang Prestataire Junior avec leurs contrats de patrouille et de défense dans Nyx. Pas besoin d’avoir fini Onyx.',
        'La mission apparaît alors dans l’onglet Investigation.',
      ],
    },
    {
      title: 'Arrivée : défendre le Polaris',
      text: [
        'Quatre chasseurs Vanduul (Scythe, Blade, Glaive, Stinger) t’attendent. Ils se téléportent beaucoup : sers-toi de la station et des astéroïdes comme couverture.',
        'Pose-toi au hangar moyen, ou sur la plateforme alignée avec le tronc de la station, face au Polaris.',
      ],
      image: IMG.scythe,
    },
    {
      title: 'Lever le confinement',
      text: [
        'Monte à gauche, traverse les planches derrière le panneau et enjambe la rambarde : la salle de maintenance.',
        'Élimine les gardes, puis abaisse le levier. Évite l’atrium central : il déclenche une embuscade.',
      ],
      image: IMG.qvHall,
    },
    {
      title: 'Déchiffrer les données',
      text: [
        'Nettoie la salle de sécurité, abats le chef de l’embuscade et télécharge ses données chiffrées. Prends la clé sur son corps et insère-la au terminal.',
        'Cinq lieutenants portent les autres clés : Sécurité, Cargo A, Cargo B, Polaris et station auxiliaire.',
      ],
    },
    {
      title: 'Les ponts cargo et le Polaris',
      text: [
        'Cargo A et B : lieutenants, PNJ et tourelles au fond. Une embuscade part de l’entrée après la récupération.',
        'Pour le Polaris, passe par le hangar ou en EVA depuis la plateforme (une vague Vanduul apparaît en sortant). Entrée par l’amarrage bâbord, puis la passerelle : 6 caisses Testudo à bord.',
      ],
    },
    {
      title: 'Les épaves auxiliaires',
      text: [
        'Fouille les trois épaves : chacune déclenche une vague de 4 chasseurs Vanduul.',
        'Le corps du lieutenant avec la carte d’accès n’est marqué qu’à moins de 10 m.',
        'Dans la station auxiliaire : 8 corps Vanduul à looter (nouvelles marchandises), codes de portes sur des portables, tuyaux à réparer.',
      ],
    },
    {
      title: 'Conclure',
      text: ['Retourne à la salle de sécurité et insère la clé de déchiffrement. Les ennemis peuvent être réapparus : reste prudent.'],
    },
  ],
  rewards: [
    'Paie InterSec et réputation',
    'Caisses Testudo et corps Vanduul (marchandises rares)',
    'Contrats de suite : « Retrieve Additional Smuggler Intel », récupération de tech Vanduul',
  ],
  tips: ['Garde un vaisseau prêt dehors : les vagues Vanduul reviennent à chaque sortie.', 'Le loot vaut le détour : prends de la place en soute.'],
  dangers: ['Vagues de chasseurs Vanduul', 'Embuscades répétées', 'Tourelles PNJ'],
  gallery: [
    { src: IMG.qvStation, caption: 'Station QV' },
    { src: IMG.qvEntrance, caption: 'Entrée de la station' },
    { src: IMG.scythe, caption: 'Vanduul Scythe' },
  ],
  contracts: /Smuggler Intel|Vanduul Tech|Vanduul Corpses/i,
  links: [
    { href: '/guides/onyx', label: 'Avant : installations Onyx' },
    { href: '/gear/set/set-testudo', label: 'Armure Testudo' },
  ],
}
