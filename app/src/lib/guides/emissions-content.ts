import type { QuizItem, ScanStep } from '@/components/emission-scan'
import type { SigKey } from './emissions'
import { msg } from '@/i18n/runtime'

// guide text, kept apart from the page so it can be checked line by line
// (alpha 4.10, research of October 2026, sources at the bottom of the page)

export const SIG_CARDS: { key: SigKey; what: string; raises: string; lowers: string; hunter: string; scale: string }[] = [
  {
    key: 'em',
    what: 'Tout ce qui consomme de l’énergie émet en électromagnétique. C’est le « bourdonnement » de ton vaisseau.',
    raises:
      'Le moteur quantique allumé (il double à peu près l’EM d’un chasseur), le générateur selon le nombre de segments utilisés, les boucliers, le radar lui-même.',
    lowers: 'Éteindre le moteur quantique hors trajet, couper boucliers (O) et armes (P), baisser les pips d’énergie, monter des pièces furtives.',
    hunter: 'Le radar passif de tout le monde, et les missiles à guidage EM.',
    scale: 'En vol SCM : ~4 000 (Eclipse) à ~65 000 (Idris). Moteur quantique allumé : jusqu’à 100 000 et plus.',
  },
  {
    key: 'ir',
    what: 'La chaleur des composants, récoltée par les refroidisseurs puis rejetée dans l’espace, plus celle des propulseurs.',
    raises: 'Le tir soutenu, le boost, un générateur poussé, des refroidisseurs saturés ou abîmés, et le pic au rallumage des refroidisseurs.',
    lowers: 'Arrêter de tirer et de booster puis laisser refroidir ; refroidisseurs furtifs (IR divisé par ~3).',
    hunter: 'Le radar passif et les missiles thermiques, les plus nombreux.',
    scale: '~1 500 (Eclipse) à ~16 000 (Hull C).',
  },
  {
    key: 'cs',
    what: 'La surface de coque qui renvoie l’onde radar : ta silhouette. Ni l’énergie ni la chaleur n’y changent rien.',
    raises: 'La taille et la forme du vaisseau, et l’angle sous lequel on te regarde : un Sabre vu de dessus est bien plus gros que de face.',
    lowers: 'Choisir sa coque, présenter son profil le plus fin. Depuis la 4.7, elle n’est plus captée en passif : seul un ping la révèle.',
    hunter: 'Ceux qui pinguent, et les missiles à guidage CS.',
    scale: '~5 000 (petits chasseurs) à 60 000 (Idris), sur la face la plus large.',
  },
]

export const SCAN_STEPS: ScanStep[] = [
  {
    id: 'passive',
    title: 'Radar passif',
    keys: [msg('rien à faire')],
    text: [
      'Ton radar écoute en continu : un contact apparaît quand sa plus forte signature, EM ou IR, dépasse ton seuil à cette distance. Elles ne s’additionnent pas.',
      'Règle de joueurs : portée en mètres ≈ (plus forte signature − bruit ambiant) × sensibilité du radar (0,8 pour un petit, 0,9 moyen, 0,95 grand).',
      'L’écoute est silencieuse. Et depuis la 4.7, la section radar (CS) n’y apparaît plus : une grosse coque froide reste invisible en passif.',
    ],
    tip: 'Près d’une planète, d’une station ou dans un nuage de gaz, le bruit ambiant noie les petites signatures : de bonnes cachettes.',
  },
  {
    id: 'ping',
    title: 'Ping actif',
    keys: [msg('Tab maintenu'), msg('relâcher'), msg('molette = angle')],
    text: [
      'Maintiens Tab pour charger, relâche pour émettre. La molette règle l’angle du cône : plus il est étroit, plus il porte loin.',
      'Le ping révèle ce que le passif rate, dont la section radar : vaisseaux froids, épaves, roches à miner.',
      'Revers : c’est une émission. Ta signature grimpe et ceux qui écoutent savent qu’il y a quelqu’un, et où.',
    ],
    tip: 'En embuscade, ne pingue pas : laisse ta proie le faire et écoute.',
  },
  {
    id: 'scan',
    title: 'Scanner un contact',
    keys: ['V', msg('viser'), msg('clic gauche maintenu')],
    text: [
      'V passe en mode scanner. Vise le contact et maintiens le clic gauche jusqu’à remplir la jauge.',
      'Tu obtiens l’identité, l’état des boucliers et de la coque, l’équipage, la cargaison, ou la composition d’une roche.',
      'Le radar donne déjà distance, vitesse relative et trajectoire sans verrouiller : le scan sert à savoir à qui tu as affaire.',
    ],
    tip: 'Options > HUD : active « Emissions HUD – Display Signature Values » pour lire tes propres chiffres EM, IR et CS (total / ambiant) en haut de l’écran.',
  },
  {
    id: 'lock',
    title: 'Cibler et verrouiller',
    keys: ['T', msg('4 attaquants'), msg('5 hostiles'), msg('R sous-cible')],
    text: [
      'T verrouille la cible sous ton réticule ; 4 fait défiler tes attaquants, 5 les hostiles, 6 les alliés, R les sous-composants. LAlt+T relâche.',
      'Depuis la 4.7, l’aide à la visée et la portée du point de tir dépendent de ton radar et de l’énergie qu’il reçoit.',
    ],
  },
  {
    id: 'missile',
    title: 'Tirer un missile',
    keys: [msg('clic molette'), msg('G armer'), msg('molette : type de missile'), msg('clic gauche')],
    text: [
      'Clic molette ouvre le mode missiles, G arme un missile de plus (jusqu’à 4 sur la plupart des vaisseaux, davantage sur certains), la molette passe d’un type de missile monté sur ton vaisseau à l’autre.',
      'Prends le missile dont le guidage correspond à la plus forte signature de la cible, attends le verrou complet (de 0,1 à 1 s selon le missile), puis tire.',
      'Un missile à signature de section (CS) demande d’abord un ping sur la cible pour verrouiller : tu as ensuite quelques secondes pour tirer, passé ce délai le missile ne suit plus la cible.',
      'Portée de verrouillage : ~10 km pour les tailles 1-2, ~25 km en taille 3.',
    ],
    tip: 'Une cible qui vient de tirer et de booster brûle en IR : c’est le moment du missile thermique.',
  },
]

export const COUNTERS: { key: SigKey; name: string; tracks: string; models: string; useOn: string; defeat: string }[] = [
  {
    key: 'ir',
    name: 'Infrarouge',
    tracks: 'La chaleur.',
    models: 'Marksman, Ignite, Rattler, Viper, Pathfinder, Typhoon…',
    useOn: 'Un chasseur en plein combat, qui tire et booste.',
    defeat: 'Leurres (H) en changeant de cap, puis cesser tir et boost pour refroidir.',
  },
  {
    key: 'em',
    name: 'Électromagnétique',
    tracks: 'L’énergie consommée.',
    models: 'Pioneer, Dominator, Thunderbolt, Raptor, Reaper, Seeker…',
    useOn: 'Une cible boucliers à fond, ou qui a allumé son moteur quantique.',
    defeat: 'Leurres (H) ou bruit (J) selon les sources, et couper ce qui consomme. Jamais de saut quantique sous le feu.',
  },
  {
    key: 'cs',
    name: 'Section radar',
    tracks: 'La silhouette.',
    models: 'Spark, Tempest, Arrester, Assailant, Stalker, Argos…',
    useOn: 'Les grosses coques : cargos, transporteurs, capitaux, même froids.',
    defeat: 'Bruit (J) pour casser le verrou, couvert derrière un relief ou un gros objet, manœuvre.',
  },
]

export const CHECKLIST = [
  { title: 'Moteur quantique éteint', text: 'Le plus gros poste d’EM : environ la moitié chez un Gladius. Ne l’allume qu’au moment de sauter.' },
  {
    title: 'Armes et boucliers coupés',
    text: 'P et O tant que personne n’est en vue. Les boucliers mettent du temps à remonter : rallume avant d’engager.',
  },
  { title: 'Pips au minimum', text: 'L’EM du générateur suit les segments utilisés. Baisse les pools armes et boucliers (LAlt+F5, LAlt+F7).' },
  { title: 'Pas de ping', text: 'Écoute, ne parle pas : le ping annonce ta présence à tous.' },
  { title: 'Arrivée à froid', text: 'Coupe tir et boost plusieurs kilomètres avant. Propulseurs par petites impulsions, mode découplé.' },
  { title: 'Profil le plus fin', text: 'Présente ton nez ou ton flanc, jamais ton dessus : la section radar dépend de l’angle.' },
  { title: 'Composants furtifs', text: 'Générateur, refroidisseurs et moteur quantique d’abord. Ils s’usent plus vite : surveille-les.' },
  { title: 'Ne pas couper les refroidisseurs trop longtemps', text: 'La chaleur s’accumule, risque d’arrêt thermique et gros pic IR au rallumage.' },
  {
    title: 'Cache-toi dans le bruit',
    text: 'Près d’une station, d’une planète ou d’un vaisseau bien plus bruyant, ta signature se noie dans l’ambiant.',
  },
]

export const MYTHS = [
  {
    myth: 'Mes trois signatures s’additionnent',
    truth: 'Non : seule la plus forte compte pour te détecter. Réduire l’IR ne sert à rien si ton EM reste énorme.',
  },
  {
    myth: 'Tout couper me rend invisible',
    truth: 'L’EM tombe, l’IR retombe lentement, et un ping proche trouve toujours ta coque. Tu es surtout sans défense.',
  },
  {
    myth: 'Un composant militaire est toujours mieux',
    truth: 'Solide et puissant, mais parmi les plus bruyants : jusqu’à 3 fois l’IR d’un refroidisseur furtif.',
  },
  {
    myth: 'Les leurres arrêtent tous les missiles',
    truth: 'Contre un missile CS, c’est le bruit (J), le couvert et la manœuvre. Les leurres visent surtout les thermiques.',
  },
]

export const QUIZ: QuizItem[] = [
  {
    q: 'Ton Gladius a 8 700 en IR et 22 000 en EM. Laquelle décide à quelle distance on te voit ?',
    options: ['L’IR', 'L’EM', 'La somme des deux'],
    answer: 1,
    why: 'Seule la plus forte signature compte, elles ne s’additionnent pas. Ici c’est l’EM.',
  },
  {
    q: 'Quel geste fait le plus grimper l’EM d’un chasseur ?',
    options: ['Allumer les phares', 'Allumer le moteur quantique', 'Sortir le train d’atterrissage'],
    answer: 1,
    why: 'Le moteur quantique allumé fait à peu près doubler l’EM d’un Gladius (22 000 → 40 500).',
  },
  {
    q: 'Depuis la 4.7, comment un ennemi peut-il voir ta section radar (CS) ?',
    options: ['En permanence, au radar passif', 'Seulement s’il pingue', 'Jamais'],
    answer: 1,
    why: 'Le radar passif ne capte plus que l’EM et l’IR. La CS n’apparaît qu’au ping actif.',
  },
  {
    q: 'Tu coupes tout juste après un combat. Quelle signature reste haute le plus longtemps ?',
    options: ['EM', 'IR', 'CS'],
    answer: 1,
    why: 'La chaleur doit être évacuée par les refroidisseurs : l’IR retombe lentement, l’EM presque tout de suite. La CS, elle, ne bouge jamais.',
  },
  {
    q: 'Un radar moyen (0,9) écoute un vaisseau dont la plus forte signature vaut 20 000. Vers quelle distance le voit-il ?',
    options: ['~2 km', '~18 km', '~180 km'],
    answer: 1,
    why: '20 000 × 0,9 = 18 000 m, soit ~18 km (hors bruit ambiant), selon la règle des joueurs.',
  },
  {
    q: 'Pour traquer un Hull C chargé et moteurs froids, quel guidage est le plus sûr ?',
    options: ['Infrarouge', 'Électromagnétique', 'Section radar'],
    answer: 2,
    why: 'Sa coque est énorme et ne se réduit pas, même froide : un missile CS (Arrester, Stalker…) l’accroche.',
  },
  {
    q: 'Pourquoi éviter le ping (Tab) en embuscade ?',
    options: ['Il vide le carburant', 'Il trahit ta position à ceux qui écoutent', 'Il coupe les boucliers'],
    answer: 1,
    why: 'Le ping est une émission active : ta signature monte et les autres savent qu’il y a quelqu’un.',
  },
  {
    q: 'Un Eclipse et un Gladius ont l’IR suivant : 1 474 et 8 711. Que fait en plus la coque de l’Eclipse ?',
    options: ['Rien', 'Elle multiplie ses signatures par 0,6', 'Elle les double'],
    answer: 1,
    why: 'Certaines coques appliquent un multiplicateur fixe : ×0,6 pour l’Eclipse et le Sabre, ×1,13 pour le Gladius.',
  },
]

export const SOURCES: { label: string; href?: string; note: string }[] = [
  { label: 'Raccourcis', href: '/guides/shortcuts', note: 'commandes par défaut clavier et souris.' },
  {
    label: 'Limites',
    note: 'la formule exacte du jeu n’est pas publique. Les kilomètres du labo et les parts de chaque système viennent d’un modèle : fie-toi aux écarts entre états plus qu’aux chiffres exacts.',
  },
]
