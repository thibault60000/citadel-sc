import { IMG } from './images'
import type { PlayGuide } from './types'

export const crafting: PlayGuide = {
  slug: 'crafting',
  kind: 'activite',
  title: 'Fabrication (crafting)',
  kicker: 'Fabricatrice, plans et qualité',
  summary:
    'Fabriquer ses armes, armures et composants : se procurer un fabricateur, gagner des plans en mission, réunir les bons matériaux et jouer sur leur qualité pour améliorer l’objet.',
  cover: IMG.golem,
  system: 'Stanton · Pyro · Nyx',
  facts: [
    { label: 'Machine', value: 'Fabricateur', tone: 'violet' },
    { label: 'Plans', value: 'Récompenses de contrats', tone: 'green' },
    { label: 'Matériaux', value: 'Minage, raffinage, achat' },
    { label: 'Qualité', value: '0 à 1000, change les stats', tone: 'amber' },
  ],
  gear: [
    'Un fabricateur (« Item Fabricator » en jeu) : boutiques Kel-To et Dumper’s Depot en Stanton, boutiques des raffineries en Pyro',
    'Un hangar personnel ou un vaisseau avec une grille cargo assez grande pour la poser',
    'Un rayon tracteur pour la déplacer (porte fermée)',
    'Les matériaux du plan dans ton inventaire local',
  ],
  steps: [
    {
      title: 'Installer le fabricateur',
      text: [
        'Achète-le, récupère-le au monte-charge (cherche « fab » dans la console de fret) et pose-le dans ton hangar ou sur la grille cargo d’un vaisseau.',
        'Astuce : le laisser sur le monte-charge évite qu’il disparaisse du hangar.',
      ],
    },
    {
      title: 'Obtenir des plans',
      text: [
        'Tu commences avec quelques plans (dont le fusil P4-AR). Les autres se gagnent en récompense de contrats : chaque contrat a sa liste de plans possibles, un seul est tiré au sort.',
        'Les embuscades Foxwell, Citizens for Prosperity, Headhunters ou la chaîne de Recco Battaglia sont de bonnes sources. Certains contrats demandent un rang de réputation.',
        'Un plan obtenu est lié au compte, ne se consomme pas et survit à la mort.',
      ],
      tip: 'Chaque plan de la page Fabrication liste les contrats qui peuvent le donner.',
    },
    {
      title: 'Réunir les matériaux',
      text: [
        'Chaque plan découpe l’objet en emplacements (châssis, canon, crosse, blindage…) avec un matériau et une quantité en SCU.',
        'Minerais de vaisseau : mine, puis raffine (la qualité est conservée). Gemmes : à la main ou au ROC, sans raffinage. Beaucoup de métaux s’achètent aussi au terminal, en qualité standard.',
        'Quelques matériaux sont exclusifs à une activité : Carinite, Jaclium et Saldynium (laser Hathor), Sadaryx (QV Breaker Stations).',
      ],
    },
    {
      title: 'Comprendre la qualité',
      text: [
        'Chaque lot de matériau a une qualité de 0 à 1000. Autour de 500, l’objet a ses stats normales ; en dessous il perd, au-dessus il gagne.',
        'Chaque emplacement agit sur des stats précises : le canon sur les dégâts et la cadence, la crosse sur le recul… Mets ton meilleur matériau là où ça compte.',
        'Certains plans exigent une qualité minimum : la machine refuse un matériau trop faible.',
      ],
    },
    {
      title: 'Fabriquer',
      text: [
        'Ouvre le fabricateur, choisis le plan, assigne les matériaux (ou le remplissage automatique), vérifie l’aperçu des stats, choisis où livrer l’objet, puis lance.',
        'Les tâches s’enchaînent dans une file d’attente ; une munition prend quelques secondes, une arme quelques minutes.',
        'La même machine démonte les objets en matériaux : qualité 500 pour un objet acheté ou trouvé, la qualité d’origine (en moindre quantité) pour un objet fabriqué.',
      ],
    },
  ],
  rewards: [
    'Des armes et armures aux stats meilleures que celles des boutiques',
    'Des composants de vaisseau et des armes de vaisseau',
    'Une utilité à tous les minerais que tu mines',
  ],
  tips: [
    'Commence par un plan de départ pour apprendre l’interface avant de dépenser des matériaux rares.',
    'Ne mets pas tout en qualité maximale : vise les emplacements qui changent les stats que tu veux.',
    'Garde une liste des plans que tu vises et des contrats qui les donnent.',
  ],
  links: [
    { href: '/crafting', label: 'Tous les plans' },
    { href: '/crafting/p4-ar-rifle', label: 'Exemple : fusil P4-AR' },
    { href: '/guides/mining', label: 'Guide du minage' },
    { href: '/minerals', label: 'Où miner chaque minerai' },
  ],
}
