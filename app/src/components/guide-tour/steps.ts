import type { ReactNode } from 'react'
import type { IconName } from '../icon'
import { Cart, Compare, Events, Routes, Search, Sheet, Welcome, Wikelo, type SceneProps } from './scenes'
import type { Tone } from './tone'

interface Step {
  id: string
  tone: Tone
  icon: IconName
  kicker: string
  title: string
  text: string
  // phone text, where navigation differs (the section bar at the bottom)
  textPhone?: string
  link?: { href: string; label: string }
  more?: { href: string; label: string; icon: IconName }[]
  // element to light up; the first one visible wins
  target?: string
  tag?: string
  Scene: (p: SceneProps) => ReactNode
}

export const STEPS: Step[] = [
  {
    id: 'bienvenue',
    tone: 'ink',
    icon: 'i-logo',
    kicker: 'Bienvenue à bord',
    title: 'La Citadelle, ton compagnon SC',
    text: 'Événements, achats, commerce, vaisseaux : tout pour préparer tes sessions, en français et à jour chaque jour.',
    Scene: Welcome,
  },
  {
    id: 'applis',
    tone: 'ink',
    icon: 'i-grid',
    kicker: 'Navigation',
    title: 'Neuf catégories, toujours sous la main',
    text: 'À gauche, neuf catégories, chacune avec son icône et sa couleur. Clique une catégorie : ses pages s’ouvrent juste à côté (la touche M replie le panneau). L’étoile ★ d’une page la garde dans « À moi », avec ta flotte, ton panier et tes plans.',
    textPhone:
      '« Menu », en bas de l’écran, montre les neuf catégories et, juste dessous, les pages de celle que tu touches. L’étoile ★ d’une page la garde dans « À moi », avec ta flotte, ton panier et tes plans.',
    target: '.rail, .mdock',
    tag: 'Les catégories',
    Scene: Welcome,
  },
  {
    id: 'evenements',
    tone: 'green',
    icon: 'i-event',
    kicker: 'Événements en cours',
    title: 'Ne rate plus un événement',
    text: 'Le compte à rebours, les contrats dédiés et, pour chaque événement, un guide pas à pas : paliers, récompenses et la meilleure façon de les décrocher.',
    link: { href: '/events', label: 'Voir les événements' },
    Scene: Events,
  },
  {
    id: 'panier',
    tone: 'amber',
    icon: 'i-cart',
    kicker: 'Achats & itinéraire',
    title: 'Ton panier, ton trajet',
    text: 'Ajoute vaisseaux, armures, armes ou outils de minage au panier depuis leur fiche : on calcule le meilleur trajet d’achat, boutique par boutique, sur la carte.',
    link: { href: '/cart', label: 'Voir l’itinéraire' },
    target: '.fabs .fab--cyan',
    tag: 'Ton panier est ici',
    Scene: Cart,
  },
  {
    id: 'routes',
    tone: 'amber',
    icon: 'i-arrow-up',
    kicker: 'Commerce',
    title: 'Les routes qui rapportent',
    text: 'Indique ta soute et ton budget : tu obtiens les trajets les plus rentables, avec les prix d’achat et de revente de chaque marchandise.',
    link: { href: '/routes', label: 'Voir les routes' },
    more: [{ href: '/trade', label: 'Marchandises', icon: 'i-box' }],
    Scene: Routes,
  },
  {
    id: 'comparer',
    tone: 'blue',
    icon: 'i-swap',
    kicker: 'Comparateur',
    title: 'Compare avant d’acheter',
    text: 'Vaisseaux, armes, armures, composants : mets-les côte à côte. Le bouton flottant, en bas à droite, garde ta sélection d’une page à l’autre.',
    link: { href: '/compare', label: 'Ouvrir le comparateur' },
    target: '.fabs .fab--violet',
    tag: 'Ton comparateur',
    Scene: Compare,
  },
  {
    id: 'fiches',
    tone: 'blue',
    icon: 'i-ship',
    kicker: 'Fiches détaillées',
    title: 'Chaque vaisseau à la loupe',
    text: 'L’essentiel en un coup d’œil, la soute en 3D, l’armement, les composants et où l’acheter : les fiches répondent aux vraies questions.',
    link: { href: '/ships', label: 'Voir les vaisseaux' },
    more: [{ href: '/gear', label: 'Armures', icon: 'i-helmet' }],
    Scene: Sheet,
  },
  {
    id: 'wikelo',
    tone: 'green',
    icon: 'i-bookmark',
    kicker: 'Wikelo',
    title: 'Les échanges de Wikelo',
    text: 'Ce qu’il faut lui rapporter, où trouver chaque objet et les vaisseaux spéciaux à la clé : tous ses échanges, triés et expliqués.',
    link: { href: '/wikelo', label: 'Voir les échanges' },
    Scene: Wikelo,
  },
  {
    id: 'recherche',
    tone: 'ink',
    icon: 'i-search',
    kicker: 'Et tout le reste',
    title: 'Tout trouver en deux touches',
    text: 'Depuis n’importe quelle page : vaisseau, arme, lieu, minerai, contrat. Et si tu ne sais pas quoi faire ce soir, « Ma session » te la prépare.',
    more: [
      { href: '/play', label: 'Ma session', icon: 'i-compass' },
      { href: '/map', label: 'Carte', icon: 'i-orbit' },
      { href: '/minerals', label: 'Minage', icon: 'i-pick' },
    ],
    target: '.hdr-inner > .hdr-search, .mdock-search',
    tag: 'La recherche',
    Scene: Search,
  },
]
