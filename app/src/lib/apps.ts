// the site's pages in nine categories; one list for the rail and its panel, the phone menu and the home page
import type { IconName } from '@/components/icon'
import { msg } from '@/i18n/runtime'

export type Tone = 'green' | 'sand' | 'blue' | 'violet' | 'teal' | 'amber' | 'pink' | 'slate' | 'lime' | 'ink'

export interface App {
  href: string
  label: string
  hint: string
  icon: IconName
  // pages reached from this one, listed under it
  subs?: App[]
}

interface Group {
  label: string
  apps: App[]
}

export interface Sector {
  id: string
  label: string
  icon: IconName
  // always shown with the icon and the name: nine colours are too many to tell apart alone (design/HANGAR.md, rule 2)
  tone: Tone
  // `home` lists the apps the home page puts forward (components/home-apps.tsx)
  pitch: string
  home: string[]
  groups: Group[]
}

export const SECTORS: Sector[] = [
  {
    id: 'missions',
    label: msg('Missions'),
    icon: 'i-target',
    tone: 'green',
    pitch: msg('Choisir quoi faire ce soir et ne rien rater'),
    home: ['/play', '/events', '/contracts'],
    groups: [
      {
        label: msg('Préparer'),
        apps: [
          { href: '/play', label: 'Ma session', hint: 'Ta session en 4 choix : contrat, vaisseau, équipement', icon: 'i-compass' },
          { href: '/events', label: 'Événements', hint: 'En cours, à venir, guides de paliers', icon: 'i-event' },
        ],
      },
      {
        label: msg('Trouver une mission'),
        apps: [
          {
            href: '/contracts',
            label: 'Contrats',
            hint: 'Toutes les missions, filtrées par style',
            icon: 'i-target',
            subs: [
              { href: '/contracts/reputations', label: msg('Réputations'), hint: msg('Les organisations du jeu et leurs rangs'), icon: 'i-shield' },
              { href: '/contracts/scenarios', label: msg('Scénarios'), hint: msg('Les missions qui racontent une histoire'), icon: 'i-news' },
            ],
          },
          {
            href: '/wikelo',
            label: 'Wikelo',
            hint: 'Échanges, objets à rapporter',
            icon: 'i-bookmark',
            subs: [{ href: '/wikelo/inventory', label: 'Inventaire Wikelo', hint: 'Ce que tu as déjà, ce qu’il te manque', icon: 'i-box' }],
          },
        ],
      },
    ],
  },
  {
    id: 'carte',
    label: msg('Carte'),
    icon: 'i-orbit',
    tone: 'sand',
    pitch: msg('Savoir où aller et comment y entrer'),
    home: ['/map', '/map/nyx-i/biomes', '/contested-zones'],
    groups: [
      {
        label: msg('Tout l’univers'),
        apps: [{ href: '/map', label: 'Carte stellaire', hint: msg('Stanton, Pyro et Nyx : où garer, acheter, habiter, miner'), icon: 'i-orbit' }],
      },
      {
        label: msg('Une seule planète'),
        apps: [{ href: '/map/nyx-i/biomes', label: msg('Carte de Nyx I'), hint: msg('Le globe de Nyx I, ses biomes et leurs ressources'), icon: 'i-globe' }],
      },
      {
        label: msg('Zones contestées'),
        apps: [
          { href: '/contested-zones', label: 'Zones contestées', hint: 'Plans 3D, portes, cartes et butin', icon: 'i-hex' },
          { href: '/timers', label: 'Minuteurs', hint: 'Hangar exécutif en direct, chronos des cartes et du laser', icon: 'i-clock' },
        ],
      },
    ],
  },
  {
    id: 'vaisseaux',
    label: msg('Vaisseaux'),
    icon: 'i-ship',
    tone: 'blue',
    pitch: msg('Choisir, équiper et suivre tes vaisseaux'),
    home: ['/ships', '/compare', '/fleet'],
    groups: [
      {
        label: msg('Choisir'),
        apps: [
          { href: '/ships', label: 'Vaisseaux', hint: 'Stats, armement, composants, prix, 3D', icon: 'i-ship' },
          { href: '/compare', label: 'Comparateur', hint: 'Vaisseaux, armes, armures, pièces côte à côte', icon: 'i-swap' },
          { href: '/rental', label: 'Location', hint: 'Louer pour essayer : prix par jour, comptoirs', icon: 'i-clock' },
        ],
      },
      {
        label: msg('Équiper'),
        apps: [
          { href: '/components', label: 'Composants', hint: 'Boucliers, générateurs, armes, radars : classe, grade, prix', icon: 'i-chip' },
          { href: '/ships/modules', label: 'Modules de vaisseau', hint: 'Retaliator, Apollo, Aurora Mk II : ce que fait chaque module', icon: 'i-layout' },
        ],
      },
      {
        label: msg('Mon hangar'),
        apps: [
          {
            href: '/fleet',
            label: 'Ma flotte',
            hint: 'Tes vaisseaux, leur configuration, leur valeur',
            icon: 'i-key',
            subs: [{ href: '/fleet/chart', label: 'Armada', hint: 'L’image de ta flotte à l’échelle, à composer et à partager', icon: 'i-grid' }],
          },
        ],
      },
    ],
  },
  {
    id: 'equipement',
    label: msg('Équipement'),
    icon: 'i-helmet',
    tone: 'violet',
    pitch: msg('Trouver, comparer et fabriquer ton matériel'),
    home: ['/gear', '/weapons', '/crafting'],
    groups: [
      {
        label: msg('Porter'),
        apps: [
          { href: '/gear', label: 'Armures', hint: 'Par set et par rareté, où les looter', icon: 'i-helmet' },
          { href: '/weapons', label: 'Armes', hint: 'DPS, cadence, loot et boutiques', icon: 'i-target' },
        ],
      },
      {
        label: msg('Fabriquer'),
        apps: [{ href: '/crafting', label: 'Fabrication', hint: 'Plans, matériaux, comment crafter', icon: 'i-wrench' }],
      },
    ],
  },
  {
    id: 'minage',
    label: msg('Minage'),
    icon: 'i-pick',
    tone: 'teal',
    pitch: msg('Miner, raffiner et récupérer des épaves'),
    home: ['/minerals', '/mining/calculator', '/mining/gear'],
    groups: [
      {
        label: msg('Minage'),
        apps: [
          { href: '/minerals', label: 'Minerais', hint: 'Où miner, teneur, raffineries', icon: 'i-gem' },
          { href: '/mining/calculator', label: 'Calculateur de minage', hint: 'Ça casse ?, méthode de raffinage, partage des gains', icon: 'i-chart' },
          { href: '/mining/gear', label: 'Matériel de minage', hint: 'Têtes, modules, cuves, tenues de mineur', icon: 'i-pick' },
        ],
      },
      {
        label: msg('Salvage'),
        apps: [{ href: '/salvage/gear', label: 'Matériel de salvage', hint: 'Têtes, modules, rayons tracteurs', icon: 'i-recycle' }],
      },
    ],
  },
  {
    id: 'commerce',
    label: msg('Commerce'),
    icon: 'i-coins',
    tone: 'amber',
    pitch: msg('Gagner des aUEC et savoir où acheter'),
    home: ['/routes', '/trade', '/cart'],
    groups: [
      {
        label: msg('Transporter et vendre'),
        apps: [
          { href: '/routes', label: 'Routes', hint: 'Les trajets qui rapportent, selon ta soute', icon: 'i-route' },
          { href: '/trade', label: 'Marchandises', hint: 'Prix d’achat et de revente', icon: 'i-coins' },
          { href: '/cargo', label: 'Cargaison', hint: 'Tes livraisons rangées dans la soute, en 3D', icon: 'i-box' },
        ],
      },
      {
        label: msg('Acheter en jeu'),
        apps: [{ href: '/cart', label: 'Panier', hint: 'Ton itinéraire d’achat, boutique par boutique', icon: 'i-cart' }],
      },
    ],
  },
  {
    // the studio's shop, in real money: kept apart from what is bought in game
    id: 'boutique',
    label: msg('Boutique RSI'),
    icon: 'i-card',
    tone: 'pink',
    pitch: msg('Acheter en argent réel au meilleur prix'),
    home: ['/trade/promos', '/ccu-chains', '/guides/pledges'],
    groups: [
      {
        label: msg('Acheter en argent réel'),
        apps: [
          { href: '/trade/promos', label: 'Promotions', hint: 'Promos et Warbond de la boutique RSI, historique', icon: 'i-star' },
          { href: '/ccu-chains', label: 'Chaînes CCU', hint: 'Tes upgrades étape par étape, le prix de chacune', icon: 'i-link' },
          { href: '/guides/pledges', label: msg('Pledge et Warbond'), hint: msg('Comprendre la boutique avant de payer'), icon: 'i-card' },
        ],
      },
    ],
  },
  {
    id: 'guides',
    label: msg('Guides et actus'),
    icon: 'i-news',
    tone: 'slate',
    pitch: msg('Apprendre le jeu et suivre ses mises à jour'),
    home: ['/guides', '/guides/alpha-5', '/patch-notes'],
    groups: [
      {
        label: msg('Apprendre'),
        apps: [
          { href: '/guides', label: 'Guides', hint: 'Minage, salvage, lieux clés pas à pas', icon: 'i-help' },
          { href: '/guides/shortcuts', label: msg('Raccourcis clavier'), hint: msg('Toutes les touches du jeu'), icon: 'i-grid' },
          { href: '/guides/armor', label: msg('Boucliers et blindage'), hint: msg('Comment les dégâts passent'), icon: 'i-shield' },
          { href: '/guides/emissions', label: msg('Émissions et scan'), hint: msg('Signatures EM, IR et CS'), icon: 'i-sound' },
        ],
      },
      {
        label: msg('Suivre le jeu'),
        apps: [
          { href: '/guides/alpha-5', label: msg('Alpha 5.0'), hint: msg('Ce qui change avec la 5.0'), icon: 'i-event' },
          { href: '/patch-notes', label: 'Patch notes', hint: 'Les grandes mises à jour du jeu, avec leur date en LIVE', icon: 'i-news' },
          { href: '/jump-point', label: 'Jump Point', hint: 'Le magazine du studio : tous les numéros et leur sommaire', icon: 'i-bookmark' },
          { href: '/funding', label: 'Financement', hint: 'Montants et citoyens, mois par mois depuis 2012', icon: 'i-chart' },
        ],
      },
    ],
  },
  {
    id: 'communaute',
    label: msg('Communauté'),
    icon: 'i-user',
    tone: 'lime',
    pitch: msg('Jouer à plusieurs et défier les autres'),
    home: ['/orgs', '/citadle', '/fragment'],
    groups: [
      {
        label: msg('Jouer ensemble'),
        apps: [
          { href: '/orgs', label: 'Organisations', hint: 'Ton orga : rangs, flotte et plans partagés, sorties, demandes de ressources', icon: 'i-shield' },
        ],
      },
      {
        label: msg('Jeux du jour'),
        apps: [
          { href: '/citadle', label: 'Citadle', hint: 'Le vaisseau du jour à deviner, avec classement', icon: 'i-star' },
          { href: '/fragment', label: 'Fragment', hint: 'Le vaisseau du jour à reconnaître sur un gros plan, avec classement', icon: 'i-eye' },
          { href: '/echo', label: 'Écho', hint: 'Le vaisseau du jour à reconnaître à son bruit, avec classement', icon: 'i-sound' },
        ],
      },
    ],
  },
]

// the desktop app, at the foot of the rail and in « À moi » on a phone: not a category, in the neutral ink
export const APP_SECTOR: Sector = {
  id: 'app',
  label: msg('App'),
  icon: 'i-download',
  tone: 'ink',
  pitch: '',
  home: [],
  groups: [
    {
      label: msg('Sur ton PC'),
      apps: [
        {
          href: '/companion',
          label: 'App de bureau',
          hint: 'Widgets et 3D en direct, overlay et jusqu’à 4 écrans en plus, sur Windows et Linux',
          icon: 'i-download',
        },
        {
          href: '/companion/telemetry',
          label: 'Télémétrie',
          hint: 'Ton vaisseau en direct grâce à la télémétrie officielle du jeu : la configurer, les widgets, les données',
          icon: 'i-compass',
        },
      ],
    },
  ],
}

export const appsOf = (s: Sector): App[] => s.groups.flatMap((g) => g.apps.flatMap((a) => [a, ...(a.subs ?? [])]))

export type PlacedApp = App & { sector: Sector }
export const APPS: PlacedApp[] = [...SECTORS, APP_SECTOR].flatMap((s) => appsOf(s).map((a) => ({ ...a, sector: s })))

// favourites until the player picks their own
export const DEFAULT_PINS = ['/play', '/events', '/wikelo', '/ships', '/components', '/compare', '/weapons', '/crafting', '/routes', '/trade', '/trade/promos']

// old weapons links (/gear?kind=weapon) belong to Armes and items to Wikelo; otherwise the longest matching prefix wins
export function appOf(path: string, kind: string | null) {
  if (path.startsWith('/gear')) return APPS.find((a) => a.href === (kind === 'weapon' ? '/weapons' : '/gear'))
  if (path.startsWith('/items')) return APPS.find((a) => a.href === '/wikelo')
  return APPS.filter((a) => path === a.href || path.startsWith(`${a.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]
}
