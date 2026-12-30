// shields, armor and deflection guide text, from patch notes 4.3.1 to 5.0 and the game files (5.0).
// Every number on the page not quoted here comes from the snapshots

import type { QuizItem } from '@/components/emission-scan'

// layers one hit goes through, per damage type
export const LAYERS = [
  {
    key: 'shield',
    name: 'Bouclier',
    what: 'La bulle d’énergie autour du vaisseau, en une ou plusieurs faces.',
    energy: 'Absorbé en entier tant que la face tient, et le bouclier en encaisse 35 à 45 % de moins. C’est le travail des lasers.',
    physical: 'Absorbé jusqu’à 80 %, et le bouclier en encaisse 40 à 50 % de moins. Le reste traverse et frappe le blindage.',
    distortion: 'Absorbé, et le bouclier en encaisse 75 à 95 % de moins.',
  },
  {
    key: 'armor',
    name: 'Blindage',
    what: 'Une réserve de points qui protège la coque et les composants. Elle a un seuil de déflexion.',
    energy: 'Use le blindage plus vite (×1,1 à ×1,35) mais en laisse moins passer vers la coque : 60 % le plus souvent.',
    physical: 'Use moins le blindage (×0,7 à ×0,9) mais en laisse plus passer vers la coque : 75 % le plus souvent.',
    distortion: 'Traverse le blindage sans être arrêtée.',
  },
  {
    key: 'hull',
    name: 'Coque',
    what: 'Les points de structure : à zéro, le vaisseau est détruit.',
    energy: 'Reçoit la part qui a traversé le blindage.',
    physical: 'Reçoit la part qui a traversé le blindage.',
    distortion: 'Intacte : la distorsion ne fait aucun dégât de structure.',
  },
  {
    key: 'parts',
    name: 'Composants',
    what: 'Générateur, refroidisseurs, bouclier, moteur quantique… chacun a ses points de vie.',
    energy: 'Un tir laser pénètre de 10 à 15 cm : il atteint rarement ce qui est derrière.',
    physical: 'Un obus pénètre de 1,5 à 2,5 m : il atteint bien plus souvent les composants proches de l’impact.',
    distortion: 'Surcharge les composants et l’électronique, jusqu’à les couper.',
  },
] as const

// from the official notes
export const TIMELINE = [
  {
    v: '4.3.1',
    title: 'Balistique contre blindage',
    text: 'Le blindage ne retient plus que 38 % des dégâts balistiques (50 % avant). Les boucliers absorbent désormais 45 % des tirs balistiques (30 % avant).',
  },
  {
    v: '4.5',
    title: 'L’ingénierie et la réserve de blindage',
    text: 'Chaque vaisseau reçoit une réserve de blindage qui réduit les dégâts et la pénétration. L’énergie use mieux le blindage, le balistique fait passer plus de dégâts au travers. La pénétration se calcule en cône autour du point d’impact et touche les composants proches.',
  },
  {
    v: '4.6',
    title: 'Plusieurs boucliers, enfin utiles',
    text: 'Correction : monter plusieurs générateurs augmentait les dégâts reçus au lieu de protéger.',
  },
  {
    v: '4.7',
    title: 'Le seuil de déflexion',
    text: 'Un blindage intact arrête les projectiles trop faibles : ni dégâts au blindage, ni à la coque, ni aux composants. Une fois entamé, il laisse passer des projectiles plus petits. Tourelles, propulseurs et autres sous-parties ont un seuil réduit : ce sont des points faibles. Boucliers plus solides, et l’énergie les entame mieux.',
  },
  {
    v: '4.8',
    title: 'Les gros encaissent plus',
    text: 'Seuils relevés sur les grands vaisseaux et les capitaux, palier propre aux vaisseaux moyens-lourds (Redeemer, Constellation). Boucliers : environ 20 % de points en moins, régénération plus rapide. Correction : certains chasseurs lourds étaient immunisés aux armes S1 à S3.',
  },
  {
    v: '4.9',
    title: 'Les marqueurs d’impact',
    text: 'Le réticule dit enfin ce que fait chaque tir : dévié, bouclier, blindage, coque, composant, composant détruit, avec un son par cas. Gros rééquilibrage des répéteurs balistiques, à la baisse.',
  },
  {
    v: '4.10',
    title: 'Un blindage détruit ne protège plus',
    text: 'À zéro, le blindage n’atténue plus rien (il retenait encore un quart des dégâts sur un Gladius). Les gatlings balistiques S4 frappent 68 % plus fort par projectile et percent enfin ce qu’une arme S4 doit percer.',
  },
  {
    v: '5.0',
    title: 'Des petits plus fragiles, des gros bien plus solides',
    text: 'Dégâts des armes à énergie en hausse d’environ 145 %, balistiques de 116 %, missiles et torpilles de 145 %. Le blindage baisse de 8 % sur les chasseurs légers et monte partout ailleurs, jusqu’à 34,5 fois plus sur les plus grands. Les boucliers absorbent jusqu’à 80 % des obus et résistent à l’énergie comme au balistique, mais attendent 1,4 à 1,5 fois plus longtemps avant de se recharger.',
  },
]

// reticle hit marks since 4.9, after the official chart. The crosshair always ticks; diagonal strokes are
// coloured by layer (blue shield, white armor and hull, red components)
export type MarkColor = 'shield' | 'hull' | 'part'
export interface Marker {
  key: string
  name: string
  text: string
  // no-damage sign, short inner strokes, long outer strokes, parallel strokes (one per colour, outward)
  nodmg?: boolean
  inner?: MarkColor
  outer?: MarkColor
  pairs?: MarkColor[]
}
export const MARKERS: Marker[] = [
  { key: 'aim', name: 'Réticule', text: 'Ton viseur au repos, avant tout impact.' },
  {
    key: 'nodmg',
    name: 'Aucun dégât',
    text: 'Le tir touche mais le blindage le dévie : zéro dégât. Change d’arme, de cible, ou vise un point faible.',
    nodmg: true,
  },
  { key: 'shield', name: 'Bouclier touché', text: 'Le tir frappe une face de bouclier active, qui l’encaisse.', outer: 'shield' },
  {
    key: 'shield-nodmg',
    name: 'Bouclier traversé, aucun dégât',
    text: 'La part d’un obus qui passe le bouclier est déviée par le blindage derrière.',
    nodmg: true,
    inner: 'shield',
  },
  {
    key: 'shield-armor',
    name: 'Bouclier traversé, blindage touché',
    text: 'Ce qui passe le bouclier entame le blindage et la coque.',
    inner: 'shield',
    outer: 'hull',
  },
  {
    key: 'shield-pierce',
    name: 'Bouclier traversé, blindage percé',
    text: 'Ce qui passe le bouclier perce aussi le blindage et atteint la coque.',
    pairs: ['shield', 'hull'],
  },
  {
    key: 'hull',
    name: 'Blindage et coque endommagés',
    text: 'Plus de bouclier de ce côté : le tir abîme directement blindage et coque.',
    pairs: ['hull', 'hull'],
  },
  { key: 'part', name: 'Composant touché', text: 'Un composant interne prend des dégâts : générateur, refroidisseur, arme…', pairs: ['part', 'part'] },
  {
    key: 'kill',
    name: 'Vaisseau ou composant détruit',
    text: 'Le composant visé est hors service, ou le vaisseau est détruit.',
    pairs: ['part', 'part', 'part'],
  },
]

export const TACTICS = [
  {
    title: 'D’abord le bouclier, à l’énergie',
    text: 'Les lasers sont entièrement absorbés par le bouclier : c’est exactement ce qu’il faut pour le vider. Contre une face active, le balistique est arrêté jusqu’à 80 %.',
  },
  {
    title: 'Ensuite le blindage et la coque',
    text: 'Bouclier tombé, le balistique fait passer plus de dégâts à travers le blindage et touche plus souvent les composants. L’énergie use le blindage plus vite.',
  },
  {
    title: 'Regarde le dégât par projectile, pas le DPS',
    text: 'Sous le seuil, un tir fait zéro, peu importe la cadence. Contre un gros vaisseau, un canon lent bat un répéteur rapide.',
  },
  {
    title: 'Vise les points faibles',
    text: 'Tourelles, propulseurs et sous-parties ont un seuil réduit. Contre un capital, c’est par là qu’un chasseur fait mal.',
  },
  {
    title: 'Use le blindage, il s’ouvre',
    text: 'Plus le blindage baisse, plus son seuil descend : de plus petites armes finissent par passer. À zéro, il ne retient plus rien.',
  },
  {
    title: 'Choisis ton bouclier selon ta façon de voler',
    text: 'Militaire pour encaisser, compétition ou furtif pour revenir vite après une rupture. Le délai avant régénération compte autant que les points.',
  },
]

export const MYTHS = [
  {
    myth: 'Plus de DPS, plus de dégâts',
    truth: 'Pas contre le blindage : chaque projectile est comparé au seuil. Sous le seuil, il fait zéro, même à 1 600 coups par minute.',
  },
  {
    myth: 'Les lasers ne font rien au blindage',
    truth: 'Faux : l’énergie use le blindage plus vite que le balistique. Elle en fait juste moins passer vers la coque.',
  },
  {
    myth: 'Le balistique ignore les boucliers',
    truth: 'Très peu depuis la 5.0 : un bouclier actif absorbe jusqu’à 80 % de chaque obus. Seul le reste frappe le blindage.',
  },
  {
    myth: 'Un chasseur peut abattre une frégate au canon',
    truth:
      'Pas à blindage plein : la plupart des armes S1 à S3 sont déviées par un vaisseau de taille 5 ou 6. Il faut viser les points faibles, ou des torpilles.',
  },
  {
    myth: 'La distorsion détruit la coque',
    truth: 'Non : elle surcharge les composants et l’électronique, sans dégât de structure.',
  },
  {
    myth: 'Un blindage à zéro protège encore un peu',
    truth: 'Plus depuis la 4.10 : à zéro, il n’atténue plus aucun dégât.',
  },
]

export const QUIZ: QuizItem[] = [
  {
    q: 'Un projectile de 30 dégâts frappe un blindage intact au seuil de 41. Que se passe-t-il ?',
    options: ['Il fait 30 dégâts', 'Il fait 30 − 41, donc rien', 'Il est dévié : zéro dégât'],
    answer: 2,
    why: 'Le seuil n’est pas soustrait : sous le seuil, le tir est entièrement dévié. Au-dessus, il compte en entier.',
  },
  {
    q: 'Le bouclier ennemi est plein. Quelle arme le vide le plus vite ?',
    options: ['Un canon balistique', 'Un répéteur laser', 'Les deux pareil'],
    answer: 1,
    why: 'L’énergie est absorbée en entier par le bouclier, qui encaisse tout. Une partie du balistique, 20 % au moins, passe au travers vers le blindage.',
  },
  {
    q: 'Pourquoi un Gladius ne fait presque rien à un Hammerhead intact ?',
    options: ['Ses armes sont trop lentes', 'Ses projectiles sont sous le seuil du Hammerhead', 'Le Hammerhead a trop de bouclier'],
    answer: 1,
    why: 'Le seuil d’un Hammerhead tourne autour de 680 en énergie et 870 en balistique. Les armes de série du Gladius tirent des projectiles de moins de 120.',
  },
  {
    q: 'Le marqueur affiche « Aucun dégât » (⊘) en boucle. Que faire ?',
    options: ['Tirer plus longtemps', 'Viser une tourelle ou un propulseur', 'Passer en mode découplé'],
    answer: 1,
    why: 'Les sous-parties ont un seuil réduit : ce sont les points faibles prévus pour ça. Tirer plus longtemps sous le seuil ne fait toujours rien.',
  },
  {
    q: 'Quelle classe de bouclier repart le plus vite après une rupture ?',
    options: ['Militaire', 'Industriel', 'Furtif'],
    answer: 2,
    why: 'Les boucliers furtifs attendent environ 10 s après une rupture, contre 17 s pour un militaire, qui a en échange bien plus de points.',
  },
]

export const LIMITS: { label: string; note: string }[] = [
  {
    label: 'Ce qui est sûr',
    note: 'le fonctionnement suit les notes de version officielles 4.3.1 à 5.0 ; les chiffres (seuils, multiplicateurs, dégâts par projectile, délais des boucliers) sont ceux d’usine de la version 5.0.',
  },
  {
    label: 'Ce qui ne l’est pas',
    note: 'la vitesse à laquelle le seuil baisse quand le blindage s’use n’est pas publiée, ni la part exacte du seuil gardée par chaque point faible. Le labo compare donc au seuil d’un blindage intact.',
  },
  {
    label: 'Tir à égalité',
    note: 'un projectile pile au niveau du seuil est compté comme passant : les notes parlent de projectiles sous le seuil.',
  },
]
