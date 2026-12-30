import { msg } from '@/i18n/runtime'
import { IMG } from './images'
import type { PlayGuide } from './types'

export const rockBreaker: PlayGuide = {
  slug: 'rock-breaker',
  kind: 'lieu',
  title: 'QV Breaker Stations (Rock Breaker)',
  kicker: 'Shubin · Nyx, ceinture Keeger',
  summary:
    'Relancer une station minière abandonnée autour d’un astéroïde géant : rétablir le courant, tailler des lentilles en Sadaryx, aligner les réfracteurs et tirer le laser pour miner le cœur de la roche.',
  cover: IMG.breaker,
  system: 'Nyx · ceinture Keeger',
  facts: [
    {
      label: 'Réputation',
      value: 'Shubin · Prestataire Junior',
      tone: 'violet',
    },
    { label: 'Ticket partagé', value: '175 000 aUEC' },
    {
      label: 'Ticket exclusif',
      value: '850 000 aUEC (Prestataire)',
      tone: 'amber',
    },
    { label: 'Joueurs', value: '4 à 6 conseillés' },
  ],
  gear: [
    'Armure lourde (Morozov…) ou adaptée au froid (Novikov)',
    'Arme FPS de courte portée et munitions',
    'Multi-outil couvrant minage, tracteur et salvage',
    'Au moins 10 fusibles',
    'Prospector ou MOLE pour la phase finale',
  ],
  steps: [
    {
      title: 'Débloquer l’accès',
      text: [
        'Commence par « Small Purchase Order: Hand Mined Materials » chez Shubin Interstellar.',
        'Enchaîne les « Small Purchase Order: Ship Mined Ore » jusqu’au rang Prestataire Junior : le contrat partagé apparaît.',
        'Les « Medium Purchase Order: Ship Mined Ore » mènent au rang Prestataire : contrat exclusif, sans autres joueurs.',
      ],
    },
    {
      title: 'Rétablir le courant',
      text: [
        'Récupère quatre condensateurs sur les drones de la zone minière et place-les dans le cœur énergétique supérieur, puis tire le levier.',
        'Mine au passage au moins 12 Sadaryx (3 lentilles × 4) dans les gisements de la station, et un peu plus par sécurité.',
        'Certains passages sont bloqués par de la glace (multi-outil minage) ou des panneaux à découper (salvage).',
      ],
      image: IMG.breakerInside,
    },
    {
      title: 'Redémarrer la station',
      text: [
        'Prends l’ascenseur vers les Opérations et lance le redémarrage au terminal.',
        'Note les codes des réfracteurs B et C affichés ici : un oubli = un aller-retour sous le feu.',
      ],
    },
    {
      title: 'Les catalyseurs',
      text: [
        'Prends le train jusqu’à l’entrepôt (zone de combat dure) et déclenche la libération des catalyseurs.',
        'Le code du réfracteur A est dans le bureau logistique.',
        'Ramène les quatre catalyseurs au rayon tracteur jusqu’au laser.',
      ],
    },
    {
      title: 'Lentilles et réfracteurs',
      text: [
        'Dans la zone du laser, fabrique trois lentilles (4 Sadaryx chacune) et installe-les dans les zones d’alignement.',
        'Aligne les trois réfracteurs avec les codes notés, insère le catalyseur de l’autre côté du laser.',
      ],
      image: IMG.breakerLaser,
    },
    {
      title: 'Tirer et miner',
      text: [
        'Vérifie : courant, redémarrage, 3 lentilles, 3 réfracteurs, catalyseurs. Puis tire depuis la salle de contrôle.',
        'L’astéroïde s’ouvre : les mineurs en vaisseau, déjà en position, attaquent le cœur.',
      ],
      image: IMG.breaker2,
    },
  ],
  rewards: [
    'Minerais du cœur de l’astéroïde, minés en vaisseau',
    'Sadaryx (minerai d’événement demandé ailleurs)',
    'Loot des PNJ, caisses et zones annexes (armure Monde notamment)',
  ],
  tips: [
    'Pour un premier passage, prends l’exclusif : moins de chaos.',
    'Une personne note tous les codes dès qu’ils apparaissent.',
    'Gère la logistique des catalyseurs en un seul voyage.',
  ],
  dangers: ['PNJ et Valakkar dans la station', msg('Zones froides'), 'Accès coupés tant que le courant n’est pas rétabli'],
  gallery: [
    { src: IMG.breaker3, caption: 'Une QV Breaker Station' },
    { src: IMG.breakerLaser, caption: 'Le laser en action' },
    { src: IMG.breakerInside, caption: 'Intérieur de la station' },
  ],
  contracts: /^QV Breaker Station Mining Rights|Breaker Station Population/i,
  links: [
    { href: '/guides/mining', label: 'Guide du minage' },
    { href: '/gear/set/set-monde', label: 'Armure Monde' },
  ],
}
