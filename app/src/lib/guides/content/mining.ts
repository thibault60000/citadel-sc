import { IMG } from './images'
import type { PlayGuide } from './types'

export const mining: PlayGuide = {
  slug: 'mining',
  kind: 'activite',
  title: 'Minage',
  kicker: 'Du multi-outil au MOLE',
  summary:
    'Trouver la bonne roche au scanner, la fracturer sans la faire exploser, puis raffiner et revendre. Quatre échelles : à la main, en ATLS GEO, en ROC et en vaisseau.',
  cover: IMG.prospector,
  system: 'Stanton · Pyro · Nyx',
  facts: [
    { label: 'Pour commencer', value: 'Multi-outil + OreBit', tone: 'green' },
    { label: 'Solo rentable', value: 'Prospector (32 SCU)' },
    { label: 'En groupe', value: 'MOLE (96 SCU)' },
    { label: 'Réputation', value: 'Shubin Interstellar', tone: 'violet' },
  ],
  gear: [
    'Multi-outil avec embout OreBit (minage à la main) et embout tracteur',
    'Combinaison adaptée : Pembroke pour la chaleur (Aberdeen, Pyro I), Novikov pour le froid (microTech, Euterpe)',
    'Un vaisseau cargo pour ramener les conteneurs si tu mines au ROC ou à la main',
    'Modules de minage (Surge, Stampede, Optimum…) pour les roches résistantes',
  ],
  steps: [
    {
      title: 'Choisir son échelle',
      text: [
        'À la main : gemmes dans les grottes et au sol (Hadanite, Aphorite, Dolivine, Janalite). Zéro investissement, revente directe sans raffinage.',
        'ATLS GEO et ROC : gemmes plus grosses au sol, stockées dans un pod de 1 SCU (GEO) ou 0,8 SCU (ROC, 2 SCU en ROC-DS).',
        'Vaisseau : minerais industriels (Quantainium, Or, Bexalite…) à raffiner. Golem ou Prospector en solo, MOLE en équipage.',
      ],
      image: IMG.geo,
    },
    {
      title: 'Scanner et lire la signature',
      text: [
        'Passe en mode scan (V) sous 2 000 m d’altitude ou dans un champ d’astéroïdes, puis lance un ping radar (maintiens puis relâche Tab).',
        'Chaque roche affiche un chiffre : la signature du minerai principal multipliée par le nombre de roches. 6 340 = 2 roches de Quantainium (3 170).',
        'Repères fixes : 3 000 = gemme à la main, 4 000 = gemme ROC/GEO (quel que soit le minerai), 2 000 = plantes ou épave.',
      ],
      image: IMG.field,
      tip: 'Le décodeur de la page Minerais trouve le minerai et le nombre de roches à partir du chiffre.',
    },
    {
      title: 'Analyser la roche',
      text: [
        'Approche et scanne la roche : composition, masse, résistance et instabilité.',
        'Fuis les roches avec beaucoup d’inerte (matériau sans valeur) : elles remplissent ta soute pour rien.',
        'Résistance haute = il faut plus de puissance (modules, ou laser plus gros). Instabilité haute = la jauge bouge vite, sois doux.',
      ],
    },
    {
      title: 'Fracturer',
      text: [
        'Monte la puissance du laser pour amener la jauge dans la zone verte et garde-la là jusqu’à la fracture.',
        'La zone rouge fait exploser la roche (et abîme ton vaisseau). Relâche la puissance dès que la jauge s’emballe.',
        'Les minerais rares comme le Quantainium sont très instables : petites touches de gâchette, pas de plein régime.',
      ],
      image: IMG.golem,
    },
    {
      title: 'Extraire',
      text: [
        'Passe en mode extraction (clic droit) et aspire les fragments qui contiennent le bon minerai.',
        'Au ROC ou en GEO, quand le pod est plein : déverrouille les ports (Alt droit + K), sors le pod au rayon tracteur et remplace-le par un vide.',
      ],
      image: IMG.roc,
    },
    {
      title: 'Raffiner puis vendre',
      text: [
        'Gemmes : pas de raffinage, revente directe aux terminaux de minage, dans les villes et les bureaux administratifs des stations.',
        'Minerai de vaisseau : dépose-le à une raffinerie de station (ex. CRU-L1), choisis la méthode (lente et rentable, ou rapide), récupère le raffiné à l’ascenseur de fret et revends-le en ville.',
        'Chaque raffinerie a des bonus par minerai : la page de chaque minerai indique la meilleure.',
      ],
      image: IMG.mole,
    },
  ],
  rewards: [
    'Gemmes revendues tout de suite, sans raffinage',
    'Minerais raffinés : Quantainium, Stileron, Savrilium en tête',
    'Réputation Shubin : débloque les contrats de minage et les QV Breaker Stations de Nyx',
  ],
  tips: [
    'Commence par les commandes « Small Purchase Order: Hand Mined Materials » : elles lancent la réputation Shubin.',
    'Un laser qui consomme trop surcharge le réseau électrique du vaisseau : surveille la chaleur et les fusibles.',
    'Les pods physiques doivent être posés sur la grille de l’ascenseur de fret pour être vendus.',
  ],
  gallery: [
    { src: IMG.asteroid, caption: 'Minage en champ d’astéroïdes' },
    { src: IMG.geo, caption: 'ATLS GEO au laser' },
    { src: IMG.mole, caption: 'MOLE, minage en équipage' },
  ],
  contracts: /Purchase Order/i,
  links: [
    { href: '/minerals#scan', label: 'Décodeur de signatures' },
    { href: '/minerals', label: 'Où miner chaque minerai' },
    { href: '/mining/gear', label: 'Têtes, modules et gadgets' },
    { href: '/guides/rock-breaker', label: 'QV Breaker Stations' },
    { href: '/guides/hathor', label: 'Laser orbital Hathor' },
    { href: '/guides/refinery', label: 'Guide de la raffinerie' },
    { href: '/mining/calculator', label: 'Calculateur de minage' },
  ],
}
