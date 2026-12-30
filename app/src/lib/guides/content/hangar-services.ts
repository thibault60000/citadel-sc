import { msg } from '@/i18n/runtime'
import { shipUrlSlug } from '../../ships/url'
import { IMG } from './images'
import type { PlayGuide } from './types'

export const hangarServices: PlayGuide = {
  slug: 'hangar-services',
  kind: 'activite',
  title: msg('Services de hangar'),
  kicker: 'Réparer, ravitailler, réarmer à bord',
  summary:
    'Un vaisseau porteur répare, ravitaille et réarme les vaisseaux posés dans sa baie, avec les consommables de sa propre soute : ce qu’il faut acheter, où, et comment demander le service.',
  cover: IMG.bayRepair,
  system: 'Stanton · Pyro · Nyx',
  facts: [
    { label: 'Le service', value: 'Gratuit pour l’instant', tone: 'green' },
    { label: 'Ce qui coûte', value: 'Les consommables en soute', tone: 'amber' },
    { label: 'Où', value: 'Dans la baie d’un vaisseau porteur', tone: 'violet' },
    { label: 'La demande', value: 'App Vehicle Maintenance' },
  ],
  gear: [
    'Un vaisseau à baie de service : Idris, Polaris, 890 Jump, 600i, Carrack, Starlancer TAC, Ironclad Assault, Tyilui, Galaxy ou Liberator',
    'Carburant : Hydrogen Fuel et Quantum Fuel, au SCU',
    'Munitions : Ship Ammunition, une commodité par taille d’arme',
    'Contre-mesures : Ship Decoy Countermeasures (leurres) et Ship Noise Countermeasures (paillettes)',
    'Missiles : les missiles eux-mêmes, achetés à la pièce',
    'Réparation : du RMC (Recycled Material Composite)',
  ],
  steps: [
    {
      title: 'Le principe',
      text: [
        'Un vaisseau porteur doté d’une baie de service répare, ravitaille et réarme les vaisseaux et les véhicules posés dedans : le menu d’une station, loin de toute station.',
        'Le service lui-même ne coûte rien pour l’instant. Tout ce qui est consommé sort de la soute du porteur : sans stock, pas de service.',
        'Ce sont trois demandes séparées : réparer, faire le plein, réarmer. Il n’y a pas de bouton pour tout faire d’un coup.',
      ],
      image: IMG.bayPolaris,
    },
    {
      title: 'Remplir la soute du porteur',
      text: [
        'Achète les consommables aux terminaux de commodités des stations et des villes. Carburants, munitions et contre-mesures s’y vendent presque partout au même prix, en caisses de 1 à 32 SCU.',
        'Les missiles ne sont pas une commodité : ils s’achètent à la pièce en boutique d’armes de vaisseau et se rangent sur la grille de soute.',
        'Tout doit être posé sur la grille de soute du porteur. Ce que transporte le vaisseau à servir ne compte pas, l’inventaire d’une station non plus.',
      ],
      image: IMG.bayGalaxy,
      tip: 'La fiche de chaque vaisseau indique, dans « Ravitailler et réarmer », les quantités qu’un plein complet lui demande et ce qu’elles coûtent.',
    },
    {
      title: 'Se poser et demander',
      text: [
        'Pose-toi entièrement dans la baie et reste assis aux commandes.',
        'mobiGlas > Vehicle Maintenance Services : choisis la réparation, le carburant ou le réarmement.',
        'Le plein se fait au complet ou pour une quantité choisie.',
        'C’est le pilote servi qui fait la demande : l’équipage du porteur n’a rien à valider pour l’instant. Plusieurs vaisseaux peuvent être servis en même temps, tant qu’ils tiennent dans la baie.',
      ],
      image: IMG.bayIdris,
    },
    {
      title: 'Ce que consomme chaque service',
      text: [
        'Carburant : l’hydrogène remplit le réservoir des propulseurs, le carburant quantique celui du moteur quantique. L’un ne remplace pas l’autre.',
        'Munitions : la taille de la commodité doit être celle de l’arme. Les armes à énergie n’en demandent pas.',
        'Missiles : un rack entamé ne se complète qu’avec le même missile ; un rack vide accepte tout missile de la bonne taille.',
        'Contre-mesures : leurres et paillettes sont deux commodités distinctes.',
        'Réparation : elle consomme du RMC, et c’est tout ou rien. S’il en manque, rien n’est réparé.',
      ],
    },
    {
      title: 'Combien prévoir',
      text: [
        'Carburant et munitions se comptent au volume : la capacité des réservoirs, le volume des chargeurs. Un chasseur léger demande quelques SCU, un vaisseau armé de grosses gatlings bien davantage.',
        'Le RMC que demande une réparation n’est documenté nulle part. Prévois large : les retours de joueurs parlent de réparations coûteuses, même pour des dégâts légers.',
      ],
      image: IMG.bayCarrack,
      tip: 'Note les tailles d’armes et les missiles de ta flotte avant d’acheter : une taille manquante bloque le réarmement.',
    },
  ],
  rewards: [
    'Rester en opération sans repasser par une station',
    'Des pleins au prix des consommables, sans frais de service',
    'Un vrai rôle de soutien pour le porteur et son équipage',
  ],
  tips: [
    'Le Carrack et le 600i Explorer servent les véhicules terrestres qui tiennent dans leur baie ; le Tyilui, ses petits vaisseaux embarqués.',
    'Un intrus n’est pas servi : il faut être le bienvenu à bord.',
    'Les prix des consommables sont sur la page Commerce, lieu par lieu.',
    'Sur le Liberator, seuls les garages internes servent pour l’instant. Des délais d’attente et des tarifs sont annoncés : le système va encore changer.',
  ],
  dangers: ['Pas de réparation s’il manque du RMC', msg('Liberator : garages internes seulement'), 'Délais et tarifs annoncés'],
  gallery: [
    { src: IMG.bayRepair, caption: 'Réparation dans le hangar d’un Idris' },
    { src: IMG.bayPolaris, caption: 'Scorpius dans le hangar d’un Polaris' },
    { src: IMG.bayCarrack, caption: 'C8R Pisces dans la baie d’un Carrack' },
  ],
  links: [
    { href: '/trade/hydrogen-fuel', label: 'Prix de l’hydrogène' },
    { href: '/trade/quantum-fuel', label: 'Prix du carburant quantique' },
    { href: '/trade/ship-ammunition-size-3', label: 'Prix des munitions de taille 3' },
    { href: '/trade/recycled-material-composite', label: 'Prix du RMC' },
    { href: '/guides/refueling', label: 'Guide du ravitaillement en carburant' },
    { href: `/ships/${shipUrlSlug('rsi-polaris')}`, label: 'Fiche du Polaris' },
  ],
}
