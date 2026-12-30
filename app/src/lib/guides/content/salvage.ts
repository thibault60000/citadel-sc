import { shipUrlSlug } from '../../ships/url'
import { IMG } from './images'
import type { PlayGuide } from './types'

export const salvage: PlayGuide = {
  slug: 'salvage',
  kind: 'activite',
  title: 'Salvage',
  kicker: 'Gratter, découper, revendre',
  summary:
    'Transformer des épaves en argent : gratter la coque pour du RMC, découper la structure en matériaux de construction (CM), et récupérer les composants encore bons.',
  cover: IMG.vultureScrape,
  system: 'Stanton · Pyro · Nyx',
  facts: [
    { label: 'Pour commencer', value: 'Multi-outil Cambio', tone: 'green' },
    { label: 'Solo rentable', value: 'Drake Vulture' },
    { label: 'En groupe', value: 'Aegis Reclaimer' },
    { label: 'Signature d’épave', value: '2 000 au scanner' },
  ],
  gear: [
    'Vaisseau de salvage : Vulture (solo, 12+ SCU), Reclaimer (équipage, 300+ SCU), ou multi-outil pour débuter',
    'Têtes de salvage : Cinch (lente, meilleur rendement) ou Abrade (rapide, faisceau large)',
    'Rayon tracteur pour sortir les composants des épaves',
    'Fusibles de rechange : le Reclaimer en consomme beaucoup, garde-en un stock à bord',
  ],
  steps: [
    {
      title: 'Trouver une épave',
      text: [
        'Prends un contrat de salvage au gestionnaire de contrats : droits d’épave légaux (2 000 à 50 000+ aUEC), épaves à risque en zone non surveillée, ou nettoyage illégal de preuves.',
        'Sinon, après un combat, toute épave non revendiquée se gratte. Au scanner, une épave signale environ 2 000.',
      ],
      image: IMG.salvage,
    },
    {
      title: 'Étape 1 : gratter la coque',
      text: [
        'Les faisceaux de salvage transforment le blindage en RMC (composite de matériaux recyclés, affiché « C.M.R. » dans le jeu en français), stocké en conteneurs.',
        'Garde le faisceau perpendiculaire à la surface et balaye toute la coque avant de passer à la structure.',
      ],
      image: IMG.vultureScrape,
    },
    {
      title: 'Étape 2 : découper la structure',
      text: [
        'Passe en mode salvage (M) et fracture l’épave en morceaux (Alt droit + W).',
        'Désintègre les morceaux en matériaux de construction (CM) avec Alt droit + S.',
      ],
      image: IMG.structural,
    },
    {
      title: 'Étape 3 : démonter les composants',
      text: [
        'Refroidisseurs, centrales, générateurs de bouclier et fusibles se retirent au rayon tracteur depuis les baies internes.',
        'Un vaisseau à 0 de coque reste alimenté un moment avant de se désintégrer : c’est le moment de sortir les composants.',
      ],
      image: IMG.reclaimerRoom,
    },
    {
      title: 'Vendre',
      text: [
        'Légal : terminaux de commerce de New Babbage, Orison, Area18, Lorville.',
        'Zone grise : GrimHEX, Brio’s Breaker Yard, Samson & Son’s.',
        'Nyx : la Nyx Gateway et Levski ont des contrats et des locations dédiés.',
      ],
      image: IMG.vultureStack,
    },
  ],
  rewards: ['RMC et CM au SCU', 'Composants de vaisseau réutilisables ou revendus', 'Fusibles pour tes propres vaisseaux'],
  tips: [
    'Les têtes de salvage tirent beaucoup de courant : active les relais utilitaires au terminal d’ingénierie.',
    'Sous 75 % de santé, un module perd beaucoup d’efficacité ; le surcadencer peut déclencher un incendie.',
    'Des bidons de RMC à remplir (centres cargo) permettent de réparer une coque à la main sans vaisseau spécialisé.',
  ],
  gallery: [
    { src: IMG.reclaimer, caption: 'Reclaimer posé sur Daymar' },
    { src: IMG.moth, caption: 'Bras de salvage du MOTH' },
    { src: IMG.cambio, caption: 'Multi-outil en mode salvage' },
  ],
  contracts: /salvage|scrap|wreck/i,
  links: [
    { href: '/ships?career=Industrial', label: 'Vaisseaux industriels' },
    { href: `/ships/${shipUrlSlug('drak-vulture')}`, label: 'Fiche du Vulture' },
    { href: `/ships/${shipUrlSlug('aegs-reclaimer')}`, label: 'Fiche du Reclaimer' },
    { href: '/trade/recycled-material-composite', label: 'Prix du RMC' },
    { href: '/trade/construction-materials', label: 'Prix des matériaux de construction' },
    { href: '/rental', label: 'Louer un vaisseau pour essayer' },
  ],
}
