// pledge / warbond / upgrade guide texts (the French is the key, the page passes them through t())
// checked on 2026-10-25 against the pledge store listing and the community wiki: every rule below is one both agree on

export const PLEDGE_CHECKED = '25 octobre 2026'

export const TOC = [
  ['glossary', 'Le vocabulaire'],
  ['warbond', 'Warbond ou pas ?'],
  ['ccu', 'Les upgrades (CCU)'],
  ['calculator', 'Calcul'],
  ['path', 'Pas à pas'],
  ['pitfalls', 'Pièges'],
  ['faq', 'Questions'],
] as const

interface Term {
  id: string
  icon: string
  name: string
  short: string
  text: string
  tone?: 'green' | 'amber' | 'red' | 'violet'
}

export const TERMS: Term[] = [
  {
    id: 'pledge',
    icon: 'i-cart',
    name: 'Pledge',
    short: 'Un achat dans la boutique RSI',
    text: 'Un pledge, c’est tout ce que tu paies en argent réel pour soutenir le développement : un vaisseau, un pack, un abonnement, des peintures. Rien d’obligatoire : les vaisseaux jouables s’obtiennent aussi en jeu avec des aUEC.',
    tone: 'violet',
  },
  {
    id: 'package',
    icon: 'i-box',
    name: 'Pack de jeu',
    short: 'Le jeu + un vaisseau de départ',
    text: 'Le « game package » contient le jeu lui-même. Il te faut en avoir un (ou un compte qui en a un) avant de pouvoir acheter des vaisseaux seuls. Il est parfois en promotion, par exemple à −25 %.',
  },
  {
    id: 'standalone',
    icon: 'i-ship',
    name: 'Vaisseau seul',
    short: 'Un vaisseau, sans le jeu',
    text: 'Un « standalone ship » s’achète seul, avec de l’argent réel ou du crédit boutique. Il vient souvent avec une assurance et parfois des peintures bonus. C’est la base de toutes les promotions de vaisseaux.',
  },
  {
    id: 'credit',
    icon: 'i-coins',
    name: 'Crédit boutique',
    short: 'De l’argent à dépenser dans la boutique',
    text: 'Le store credit sert à payer d’autres articles de la boutique. Il vient d’une fonte (melt), d’un cadeau ou d’un remboursement. Il se dépense, il ne se retire pas en argent réel.',
    tone: 'green',
  },
  {
    id: 'melt',
    icon: 'i-trash',
    name: 'Fonte (melt)',
    short: 'Transformer un pledge en crédit',
    text: 'Fondre un pledge le retire de ton compte et te rend sa valeur en crédit boutique. Ce n’est pas anodin : certains avantages de l’offre d’origine peuvent disparaître. Lis la fenêtre de confirmation avant de valider.',
    tone: 'red',
  },
  {
    id: 'buyback',
    icon: 'i-undo',
    name: 'Rachat (buy-back)',
    short: 'Récupérer un vaisseau fondu',
    text: 'RSI permet, sous conditions et à un moment donné, de racheter un vaisseau qu’on a fondu. Les règles exactes changent : vérifie l’article officiel de l’assistance avant de fondre quoi que ce soit.',
    tone: 'amber',
  },
  {
    id: 'insurance',
    icon: 'i-shield',
    name: 'Assurance et LTI',
    short: 'Combien de temps le vaisseau est remplacé',
    text: 'L’assurance rembourse ton vaisseau s’il est détruit. La LTI (Lifetime Insurance) est une assurance sans limite de durée, réservée aux offres anciennes ou aux promotions Warbond. Les autres durées sont écrites sur la page de l’offre.',
  },
  {
    id: 'ccu',
    icon: 'i-arrow-up',
    name: 'CCU / upgrade',
    short: 'Changer de vaisseau en payant la différence',
    text: 'Un Cross Chassis Upgrade transforme un vaisseau acheté en un autre qui coûte au moins autant. Tu gardes l’assurance et les objets limités : tu ne paies que l’écart de prix.',
    tone: 'green',
  },
]

interface Row {
  label: string
  game: string
  standalone: string
  warbond: string
}

// from the community wiki table, checked on the store listing
export const COMPARE: Row[] = [
  { label: 'Le jeu est inclus', game: 'Oui', standalone: 'Non', warbond: 'Non' },
  { label: 'Argent réel', game: 'Oui', standalone: 'Oui', warbond: 'Oui' },
  { label: 'Crédit boutique', game: 'Oui', standalone: 'Oui', warbond: 'Non' },
  { label: 'Prix réduit', game: 'Rarement', standalone: 'Non', warbond: 'Oui' },
]

export const WARBOND_PROS = [
  'Un prix plus bas que l’offre standard du même vaisseau.',
  'Souvent des bonus : peintures, assurance plus longue ou LTI. L’offre le dit sur sa page.',
  'Les upgrades Warbond sont aussi moins chers, pour monter en gamme à petit prix.',
]

export const WARBOND_CONS = [
  'Impossible à payer avec du crédit boutique : uniquement de l’argent réel.',
  'Souvent limité dans le temps : l’offre disparaît à la fin de la promotion.',
  'Fondre un Warbond te rend ce que tu as payé, pas le prix « public » du vaisseau.',
]

interface Step {
  title: string
  text: string
}

export const CCU_STEPS: Step[] = [
  { title: 'Tu as un vaisseau A', text: 'Acheté seul, dans un pack ou en Warbond. Il garde son assurance quoi qu’il arrive.' },
  { title: 'Tu choisis un vaisseau B', text: 'Il doit coûter au moins autant que A. On ne descend pas en gamme avec un upgrade.' },
  { title: 'Tu paies la différence', text: 'B moins A. Si l’upgrade est en Warbond, l’écart est payé en argent réel.' },
  { title: 'A devient B', text: 'Le pledge change de vaisseau et conserve ses avantages : assurance et objets limités.' },
]

export const CCU_TIPS = [
  'Pour un gros vaisseau, enchaîne des promotions : un petit vaisseau acheté en Warbond puis un upgrade Warbond vers le grand.',
  'Chaque marche garde sa petite remise ; la planification compte plus que la vitesse.',
  'La plupart des erreurs viennent d’une chaîne montée trop vite : regarde le prix final avant de valider.',
]

export const JOURNEY: Step[] = [
  {
    title: 'Teste avant d’acheter',
    text: 'Joue gratuitement pendant les périodes d’essai de la communauté, loue un vaisseau en jeu, et garde ton argent pour plus tard.',
  },
  { title: 'Prends le jeu, sans plus', text: 'Un pack de jeu suffit. Les promos du pack sont rares ; guette la page Promotions du site.' },
  { title: 'Gagne tes premiers aUEC', text: 'Missions, minage, transport : le site te guide. Beaucoup de vaisseaux s’achètent ainsi.' },
  {
    title: 'Décide si un pledge vaut le coup',
    text: 'Un vaisseau à pledger, c’est du temps de jeu gagné. Si tu l’achètes, attends une promotion plutôt que le prix public.',
  },
  {
    title: 'Compare Warbond et standard',
    text: 'Si tu paies en argent réel, le Warbond est presque toujours plus avantageux. Si tu as du crédit, c’est le standard.',
  },
  { title: 'Garde une trace', text: 'Note ce que tu paies et ce que tu fonds. Une fonte est difficile à défaire.' },
]

interface Trap {
  title: string
  text: string
  tone: 'red' | 'amber'
}

export const TRAPS: Trap[] = [
  {
    title: 'Payer un Warbond avec du crédit',
    text: 'Ça ne marche pas : le bouton de paiement par crédit est désactivé. Garde ton crédit pour les offres standard.',
    tone: 'amber',
  },
  {
    title: 'Fondre trop vite',
    text: 'Une fonte transforme un vaisseau en crédit. Le rachat est soumis à des conditions qui changent : vérifie avant, pas après.',
    tone: 'red',
  },
  { title: 'Oublier les taxes', text: 'La boutique affiche les prix hors taxes. Ils s’ajoutent à la fin, selon ton pays.', tone: 'amber' },
  {
    title: 'Acheter un upgrade « plus petit »',
    text: 'Un upgrade va vers un vaisseau au moins aussi cher. Pour un modèle moins cher, il faut un autre chemin.',
    tone: 'amber',
  },
  { title: 'Rater la fin d’une promo', text: 'Les Warbond durent peu de temps. Suis la page Promotions et regarde la durée écoulée.', tone: 'red' },
  {
    title: 'Passer par un vendeur tiers',
    text: 'Des sites revendent des upgrades. Rien ne garantit leur origine ; ton compte peut être sanctionné. Reste sur la boutique officielle.',
    tone: 'red',
  },
]

interface Faq {
  q: string
  a: string
}

export const FAQ: Faq[] = [
  {
    q: 'Faut-il payer pour jouer sérieusement ?',
    a: 'Non. Les vaisseaux jouables s’obtiennent aussi en jeu avec des aUEC. Un pledge fait surtout gagner du temps ; seuls quelques objets de collection restent propres à la boutique.',
  },
  {
    q: 'Quelle différence entre Warbond et promotion normale ?',
    a: 'Une promotion normale baisse le prix tout en gardant le crédit boutique possible. Un Warbond baisse le prix mais n’accepte que l’argent réel.',
  },
  { q: 'Un upgrade garde-t-il mon assurance ?', a: 'Oui. L’upgrade conserve l’assurance et les objets limités du vaisseau de départ.' },
  { q: 'Puis-je revenir en arrière après un upgrade ?', a: 'Pas simplement : un upgrade ne descend pas en gamme. Réfléchis au vaisseau cible avant de payer.' },
  { q: 'Où voir les promotions en cours ?', a: 'Sur la page Promotions du site : en cours, à venir et terminées, avec la durée et le prix.' },
  {
    q: 'Les prix sont-ils à jour ?',
    a: 'Les prix sont relevés régulièrement et la page Promotions indique la date du dernier relevé. Vérifie toujours le prix final dans le panier RSI avant de payer.',
  },
]

export const SOURCES: [string, string][] = [
  ['Boutique RSI : prix et indicateur Warbond', 'https://robertsspaceindustries.com/en/pledge/ships'],
  ['Wiki communautaire : Warbond', 'https://starcitizen.tools/Warbond'],
  ['Wiki communautaire : Ship Upgrades', 'https://starcitizen.tools/Ship_Upgrades'],
  ['FAQ officielle des pledges (assistance RSI)', 'https://support.robertsspaceindustries.com/hc/en-us/articles/115013194987-Pledges-FAQ'],
]
