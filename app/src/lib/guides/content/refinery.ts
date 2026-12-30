import { IMG } from './images'
import type { PlayGuide } from './types'

export const refinery: PlayGuide = {
  slug: 'refinery',
  kind: 'activite',
  title: 'Raffinerie',
  kicker: 'Du minerai brut aux aUEC',
  summary:
    'Le minerai de vaisseau ne se vend pas brut au bon prix : il passe par la raffinerie d’une station. Choisir la station, la méthode, attendre, récupérer, revendre : c’est là que se joue la moitié du gain.',
  cover: IMG.refinery,
  system: 'Stanton · Pyro · Nyx',
  facts: [
    { label: 'Où', value: 'Stations aux points de Lagrange, Levski', tone: 'green' },
    { label: 'Méthodes', value: '9, du plus rapide au plus rentable' },
    { label: 'Durée', value: 'De 48 min à plus de 19 h pour 32 SCU', tone: 'amber' },
    { label: 'Hors ligne', value: 'Le raffinage continue', tone: 'violet' },
  ],
  gear: [
    'Un vaisseau avec du minerai dans sa soute, ou le contenu de ton sac de minage déposé dans l’inventaire de la station',
    'De quoi payer les frais : quelques milliers d’aUEC pour 32 SCU',
    'Un vaisseau cargo pour repartir avec le raffiné (la soute à minerai n’accepte pas les caisses)',
    'Le devis noté quelque part : le site garde tes ordres et te prévient quand ils sont prêts',
  ],
  steps: [
    {
      title: 'Choisir la station',
      text: [
        'Les raffineries sont dans les stations des points de Lagrange de Stanton (CRU-L1, HUR-L1, HUR-L2, ARC-L1, MIC-L1…), dans les stations de Pyro et à Levski dans Nyx.',
        'Chaque raffinerie rend un peu plus ou un peu moins selon le minerai : de quelques % en plus à quelques % en moins. La page de chaque minerai donne la plus douée.',
        'Pense au trajet d’après : le raffiné se revend souvent ailleurs. Une station proche du point de vente fait gagner un aller-retour.',
      ],
      image: IMG.refinery,
    },
    {
      title: 'Déposer le minerai',
      text: [
        'Pose-toi à la station : le vaisseau part au hangar avec sa soute. Va au terminal de la raffinerie (le « Refinery Deck »).',
        'Choisis le vaisseau qui contient le minerai, ou l’inventaire de la station pour les gemmes et le contenu du sac de minage.',
        'Sélectionne les minerais à raffiner : tu peux tout envoyer d’un coup, ou garder l’inerte et les minerais sans valeur hors du lot.',
      ],
    },
    {
      title: 'Choisir la méthode',
      text: [
        'Neuf méthodes, trois critères : le rendement (combien de raffiné tu récupères), la vitesse et le coût. Aucune n’est bonne partout.',
        'Minerai cher (Quantainium, Stileron, Savrilium) : rendement haut, Dinyx, Ferron ou Pyrometric. 15 à 30 % de raffiné en plus valent bien des heures d’attente.',
        'Minerai bon marché, ou besoin d’argent tout de suite : XCR, Gaskin ou Cormack, en moins de 3 h pour 32 SCU.',
        'Les infobulles du jeu sont fausses : le comparateur du site classe les méthodes, le devis donne les vrais chiffres.',
      ],
      tip: 'Le comparateur « Quelle méthode ? » du calculateur de minage classe les neuf méthodes pour ton minerai, ta quantité et ta raffinerie.',
    },
    {
      title: 'Demander le devis et valider',
      text: [
        'Le terminal affiche un devis : quantité de raffiné, frais et durée. Compare deux ou trois méthodes avant de valider.',
        'Les frais se paient à la validation. Le minerai quitte alors ta soute : tu peux repartir miner aussitôt.',
        'Note l’ordre (station, méthode, quantité, durée) : dans « Mes raffinages », le site lance le chrono et te prévient à la fin.',
      ],
    },
    {
      title: 'Attendre',
      text: [
        'Le temps court en vrai, même déconnecté : un raffinage de 19 h lancé le soir est prêt le lendemain.',
        'Plus le lot est gros, plus c’est long : le temps augmente avec la quantité.',
        'Plusieurs ordres peuvent tourner en même temps, dans la même station ou dans plusieurs.',
      ],
    },
    {
      title: 'Récupérer et vendre',
      text: [
        'À la fin, l’ordre passe en « terminé » au terminal de la raffinerie. Le raffiné attend dans l’inventaire de la station.',
        'Demande-le à l’ascenseur de fret, charge les caisses dans un vaisseau cargo, puis vends-les à un terminal de commerce qui achète ce minerai raffiné.',
        'En équipage, celui qui vend encaisse tout : le partage des gains du calculateur dit qui reçoit quoi, frais de transfert compris.',
      ],
      image: IMG.mole,
    },
  ],
  rewards: [
    'Le raffiné vaut bien plus que le brut : c’est le vrai salaire du mineur',
    'Les bonus de station peuvent ajouter quelques % sur chaque lot',
    'Plusieurs ordres en parallèle pendant que tu retournes miner',
  ],
  tips: [
    'Lance les méthodes lentes avant de te déconnecter : la nuit travaille pour toi.',
    'Ne mélange pas un minerai cher et de l’inerte dans un lot payé au rendement : trie avant.',
    'Garde une trace de tes devis : le rendement réel varie selon la station et la quantité.',
    'Vends le raffiné là où il est le mieux payé : la page de chaque marchandise classe les terminaux.',
    'Le raffiné n’est pas assuré : si le cargo est détruit pendant la revente, tout est perdu. Ne charge pas plus que ce que tu peux perdre.',
  ],
  dangers: ['Cargaison non assurée pendant la revente', 'Pirates à la sortie des stations de Pyro'],
  gallery: [
    { src: IMG.refinery, caption: 'Raffinerie de station' },
    { src: IMG.prospector, caption: 'Prospector, la soute à minerai du mineur solo' },
  ],
  links: [
    { href: '/mining/calculator#refining', label: 'Quelle méthode de raffinage ?' },
    { href: '/mining/calculator#my-refining', label: 'Mes raffinages' },
    { href: '/mining/calculator#split', label: 'Partage des gains' },
    { href: '/minerals', label: 'Minerais et raffineries' },
    { href: '/guides/mining', label: 'Guide du minage' },
  ],
}
