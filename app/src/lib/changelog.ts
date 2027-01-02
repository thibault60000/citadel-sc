import { REPOS } from '@/components/repo-link'
import { msg } from '@/i18n/runtime'

// newest first; keep each line short and about what a player sees, one block per release
export type ChangeKind = 'new' | 'better' | 'fix'

// optional link to the page a line talks about
interface ChangeLink {
  href: string
  label: string
}
type Change = [ChangeKind, string] | [ChangeKind, string, ChangeLink]

interface Release {
  id: string
  date: string
  title: string
  changes: Change[]
}

export const KIND_LABEL: Record<ChangeKind, string> = { new: msg('Nouveau'), better: msg('Amélioré'), fix: msg('Corrigé') }

export const CHANGELOG: Release[] = [
  {
    id: '2027-01-02-citadel-mfd-1-6-0',
    date: '2027-01-02',
    title: msg('Citadel MFD 1.6.0 : ton vrai équipement en 3D, Nyx corrigé et statistiques de session'),
    changes: [
      [
        'new',
        msg('Ton personnage en 3D porte ce que tu portes en jeu : armure, vêtements, sac, armes et leurs accessoires, lus dans le Game.log.'),
        { href: '/companion', label: msg('Voir l’app') },
      ],
      ['new', msg('Statistiques de session et portefeuille, heure affichée dans les menus, et une page pour OBS.')],
      ['better', msg('Le bloc Zone dit clairement si tu es en armistice ou en zone hostile, et les onglets suivent si tu es à pied ou à bord.')],
      ['better', msg('Carte de Nyx refaite : 25 colonies de Nyx I, stations et portes à leur vraie place, et le saut direct entre Stanton et Nyx.')],
      ['fix', msg('Le contrat suivi, l’équipement et le groupe s’affichent de nouveau quand le dossier de jeu enregistré n’existe plus.')],
      ['fix', msg('En quantum, le vaisseau est toujours vu de dos. Les alertes vocales sont retirées, les bips restent.')],
    ],
  },
  {
    id: '2026-12-31-accueil',
    date: '2026-12-31',
    title: msg('Accueil et bandeau du haut refaits'),
    changes: [
      ['better', msg('La recherche prend toute la place en haut de chaque page, sur ordinateur comme sur téléphone.')],
      ['better', msg('Citadle, Fragment et Écho sont réunis sous un seul bouton, « Jeux du jour ».')],
      ['better', msg('L’accueil va droit au but : l’événement du moment et l’app Citadel MFD côte à côte, puis les prochains événements.')],
      ['better', msg('Le bouton « Bug ou avis ? » ne flotte plus sur la page : il est en bas du menu de gauche, et dans « À moi » sur téléphone.')],
    ],
  },
  {
    id: '2026-12-30-mfd-open-source',
    date: '2026-12-30',
    title: msg('Citadel passe en open source'),
    changes: [
      [
        'new',
        msg('L’app Citadel MFD est open source, sous licence MIT : son code est sur GitHub, tu peux le lire, le modifier et construire ta propre version.'),
        { href: REPOS.app, label: msg('Le code de l’app') },
      ],
      [
        'new',
        msg('Le code du site est public lui aussi : tu peux le lire et le lancer chez toi, avec des données d’exemple.'),
        { href: REPOS.site, label: msg('Le code du site') },
      ],
      ['better', msg('Un seul nom partout : La Citadelle devient Citadel. Ton compte, ta flotte et tes réglages ne changent pas.')],
    ],
  },
  {
    id: '2026-12-30-tableau-de-bord',
    date: '2026-12-30',
    title: msg('Tableau de bord redessiné'),
    changes: [
      [
        'better',
        msg(
          'Chaque bloc de ton tableau de bord est redessiné : grandes images, chiffres lisibles d’un coup d’œil, jauges, et une mise en page qui suit la taille du bloc. Tes blocs gardent leur place et leur taille.',
        ),
        { href: '/dashboard', label: msg('Mon tableau de bord') },
      ],
      ['better', msg('Dans le menu, choisir une page referme le panneau des pages. La catégorie, dans le rail de gauche, le rouvre.')],
    ],
  },
  {
    id: '2026-12-30-navigation',
    date: '2026-12-30',
    title: msg('Navigation réorganisée en neuf catégories, version mobile refaite'),
    changes: [
      [
        'better',
        msg(
          'Le menu change de place : neuf catégories restent visibles à gauche, chacune avec sa couleur, et leurs pages s’ouvrent juste à côté. Le bouton de repli ou la touche M rend la place à la page.',
        ),
      ],
      [
        'better',
        msg(
          'Tes favoris passent dans « À moi », avec ta flotte, ton panier, ton inventaire Wikelo et tes plans. Leur ordre se change toujours avec « Ordre ».',
        ),
      ],
      [
        'better',
        msg(
          'Sur téléphone, la barre du bas devient Accueil, Menu, Chercher et À moi. En haut de chaque page, les autres pages de la même catégorie sont à une touche.',
        ),
      ],
    ],
  },
  {
    id: '2026-12-30-armures-et-menu',
    date: '2026-12-30',
    title: msg('Armures possédées, barre de menu réorganisable et Patch notes MFD'),
    changes: [
      [
        'new',
        msg(
          'Suivi manuel de ta collection d’armures : coche une pièce, un coloris ou tout un set comme possédé sur les fiches et cartes d’armures, et retrouve ta progression dans l’onglet « Mes armures » (synchronisé avec ton compte).',
        ),
        { href: '/gear?owned=mine', label: msg('Voir mes armures') },
      ],
      [
        'new',
        msg(
          'La barre de menu du haut se réorganise désormais à ta main : glisse-dépose directement tes favoris ou utilise le bouton « Ordre » (flèches monter/descendre et réinitialisation).',
        ),
      ],
      [
        'new',
        msg(
          'Onglet Patch notes dédié sur mfd.citadelsc.com pour suivre toutes les dernières modifications de Citadel MFD, et guide Raspberry Pi (mode kiosque réseau) ajouté dans la FAQ.',
        ),
        { href: '/companion/telemetry#faq', label: msg('Lire la FAQ') },
      ],
    ],
  },
  {
    id: '2026-12-29-citadelle-mfd-1-5-3',
    date: '2026-12-29',
    title: msg('Citadel MFD 1.5.3 : raccourcis SC 4.x corrigés, commandes télémétrie prioritaires et Salvage/Minage adaptatifs'),
    changes: [
      [
        'fix',
        msg(
          'Alignement complet des raccourcis et noms actionmaps.xml sur Star Citizen 4.10 (Flight Ready, Hail, Amarrage, Portes, Ping radar, Gimbals, Vision nuit, Emotes et ordre des modificateurs), avec passage prioritaire par l’API officielle TriggerGameAction.',
        ),
        { href: '/companion', label: msg('Voir l’app') },
      ],
      [
        'better',
        msg('Les onglets Salvage et Minage basculent désormais sur place entre vaisseau, véhicule terrestre et à pied/EVA sans quitter l’onglet métier.'),
      ],
    ],
  },
  {
    id: '2026-12-29-citadelle-mfd-1-5-2',
    date: '2026-12-29',
    title: msg('Citadel MFD 1.5.2 : 7 onglets par défaut, swipe plein écran et tailles prédéfinies'),
    changes: [
      [
        'new',
        msg(
          'Nouveau cockpit par défaut à 7 onglets prêts à l’emploi : Vaisseau, À pied, Véhicule, Carte & Contrats, Salvage, Minage et Social — tous renommables, personnalisables (jusqu’à 12) et commutables en glissant au doigt ou à la souris sur tout l’écran.',
        ),
        { href: '/companion', label: msg('Voir l’app') },
      ],
      [
        'new',
        msg(
          '18 formats d’écrans prédéfinis (Xeneon Edge, Trofeo Vision, tablettes, mini-écrans, portrait…) et fenêtres personnalisées redimensionnables hors plein écran pour configurer tes dispositions facilement.',
        ),
      ],
    ],
  },
  {
    id: '2026-12-29-citadelle-mfd-1-5-1',
    date: '2026-12-29',
    title: msg('Citadel MFD 1.5.1 : mode véhicule terrestre et carte 3D accélérée'),
    changes: [
      [
        'new',
        msg(
          'Mode véhicule terrestre dédié (Cyclone, Ursa, Nova, ROC, ATLS, motos gravlev) séparé de En vaisseau et À pied, avec 5 widgets dédiés (compteur km/h, bandeau sol, blindage, commandes et console minage ROC) et son modèle prêt à l’emploi.',
        ),
        { href: '/companion', label: msg('Voir l’app') },
      ],
      [
        'better',
        msg(
          'Carte stellaire 3D accélérée par textures de relief pré-calculées : rendu net des planètes sous WebView2 et boutons instantanés sans reconstruction de scène.',
        ),
      ],
      [
        'fix',
        msg(
          'Levski sur Delamar s’affiche désormais directement comme position active sur la carte et les fausses alertes de vol sont désactivées en véhicule terrestre.',
        ),
      ],
    ],
  },
  {
    id: '2026-12-29-citadelle-mfd-1-5',
    date: '2026-12-29',
    title: msg('Citadel MFD 1.5 : carte stellaire 3D, routes Quantum et stations 3D'),
    changes: [
      [
        'new',
        msg(
          'Carte stellaire 3D fluide dans l’app de bureau : planètes en relief multi-biomes, 24 stations 3D interactives, routes Quantum avec déviation anti-pirates et panneau latéral masquable.',
        ),
        { href: '/companion', label: msg('Voir l’app') },
      ],
      [
        'new',
        msg(
          'Nouveaux widgets cockpit : pilote 3D équipé, Com-Links, alertes tactiques, minage RS, raffinerie, santé serveur, amis et balises, avec options sans bordure et masquage des titres ou boutons.',
        ),
      ],
      [
        'better',
        msg(
          'Barre d’édition en direct clarifiée (Thème, Sauvegarder / Charger) et panneau Ajouter réorganisé par catégories et sous-catégories avec recherche instantanée.',
        ),
      ],
    ],
  },
  {
    id: '2026-12-26-noms-minerais',
    date: '2026-12-26',
    title: msg('Des noms de minerais en entier'),
    changes: [
      [
        'fix',
        msg('En français, l’Hephaestanite, l’aluminium brut et le tungstène brut s’affichent avec leur nom complet, sans abréviation.'),
        { href: '/trade', label: msg('Voir le commerce') },
      ],
    ],
  },
  {
    id: '2026-12-25-kraken-merchantman',
    date: '2026-12-25',
    title: msg('Kraken et Merchantman : rendez-vous en 2027'),
    changes: [
      [
        'better',
        msg('Les fiches du Kraken et du Merchantman donnent la date annoncée pour leur arrivée en vol.'),
        { href: '/ships/drak-kraken', label: msg('Voir le Kraken') },
      ],
      ['better', msg('Le HM6 Auxilia et le MFC affichent leur prix en boutique.'), { href: '/ships/anvl-auxilia', label: msg('Voir l’Auxilia') }],
    ],
  },
  {
    id: '2026-12-25-case-panel',
    date: '2026-12-25',
    title: msg('Un écran dans ton boîtier'),
    changes: [
      [
        'new',
        msg(
          'Dans l’app de bureau (Windows), les écrans Trofeo Vision 9.16 et 11.3 de Thermalright affichent tes instruments, et l’heure quand le jeu est fermé.',
        ),
        { href: '/companion', label: msg('Voir l’app') },
      ],
    ],
  },
  {
    id: '2026-12-23-funding-jump-point',
    date: '2026-12-23',
    title: msg('Financement et Jump Point'),
    changes: [
      [
        'new',
        msg('Le financement de SC mois par mois depuis 2012 : montants, nouveaux citoyens, et deux années côte à côte.'),
        { href: '/funding', label: msg('Voir le financement') },
      ],
      [
        'new',
        msg('Les 143 numéros du magazine Jump Point : retrouve celui qui parle de ton vaisseau.'),
        { href: '/jump-point', label: msg('Chercher un numéro') },
      ],
    ],
  },
  {
    id: '2026-12-23-guide-pelican',
    date: '2026-12-23',
    title: msg('Guide : débloquer le MISC Pelican'),
    changes: [
      [
        'new',
        msg('Les trois rangs à atteindre, les contrats qui y mènent et le contrat final, étape par étape.'),
        { href: '/guides/misc-pelican', label: msg('Lire le guide') },
      ],
    ],
  },
  {
    id: '2026-12-23-mfd-gear',
    date: '2026-12-23',
    title: msg('Citadel MFD 1.4.0 : ton équipement sous les yeux'),
    changes: [
      [
        'new',
        msg('Widget Équipement : ton arme en main, les chargeurs qui lui vont, tes medpens, ton oxygène et ton armure, pièce par pièce.'),
        { href: '/companion#widgets', label: msg('Voir les widgets') },
      ],
      ['new', msg('Sur le téléphone, la bonne page s’ouvre toute seule selon ce que tu fais : vol, combat, métiers ou à pied.')],
      ['new', msg('Une page Métiers sur le téléphone, avec les touches de minage, de recyclage et de scan.')],
    ],
  },
  {
    id: '2026-12-23-hangar-executif',
    date: '2026-12-23',
    title: msg('Le plan du hangar exécutif est de retour'),
    changes: [
      [
        'fix',
        msg('La page du hangar exécutif s’affiche à nouveau, avec son plan et ses minuteurs.'),
        { href: '/contested-zones/executive-hangar', label: msg('Voir le plan') },
      ],
    ],
  },
  {
    id: '2026-12-23-nyx-i-globe',
    date: '2026-12-23',
    title: msg('Nyx I en globe interactif'),
    changes: [
      [
        'new',
        msg('Les biomes de Nyx I sur un globe, avec les endroits où trouver les plantes des missions scientifiques et chaque minerai.'),
        { href: '/map/nyx-i/biomes', label: msg('Ouvrir le globe') },
      ],
      ['new', msg('Pour chaque ressource, les bases et les zones les mieux placées. Un clic sur la planète dit ce qu’on trouve à cet endroit.')],
    ],
  },
  {
    id: '2026-12-23-mfd-passphrase',
    date: '2026-12-23',
    title: msg('Citadel MFD 1.3.1 : la passphrase retenue'),
    changes: [
      ['fix', msg('L’app de bureau ne redemande plus à son ouverture une passphrase déjà enregistrée.'), { href: '/companion', label: msg('Voir l’app') }],
    ],
  },
  {
    id: '2026-12-23-citadel-mfd',
    date: '2026-12-23',
    title: msg('L’app de bureau devient Citadel MFD'),
    changes: [
      [
        'new',
        msg('Six thèmes pour tous les widgets : Escadrille, Phosphore, Laiton, Néon, Arcade et Épure. Un par écran, ou le même partout.'),
        { href: '/companion#themes', label: msg('Essayer les thèmes') },
      ],
      [
        'new',
        msg(
          'Dix nouveaux widgets : compas, altimètre à aiguilles, compteurs à rouleaux, enregistreur de vol, alarme principale, boucliers vus de dessus, constantes en anneaux, moniteur cardiaque, contrat suivi et lieu.',
        ),
        { href: '/companion#widgets', label: msg('Voir les widgets') },
      ],
      [
        'new',
        msg(
          'Onze widgets de plus, façon vrai poste de pilotage : écran à pages avec ses boutons, interrupteurs, levier du train, moteur quantique sous capot, guide de cap, jauges de carburant, panneau de voyants et d’autres.',
        ),
      ],
      [
        'new',
        msg(
          'L’annonce d’arrivée s’habille comme tes widgets : plaque de tôle, enseigne au néon, terminal, bannière en pixels… ou un autre thème de ton choix.',
        ),
        { href: '/companion#arrival', label: msg('Voir l’annonce') },
      ],
      ['better', msg('Le vaisseau et le personnage en 3D apparaissent en douceur, une fois leur modèle chargé.')],
      ['new', msg('Deux dispositions de départ, « Tableau à cadrans » et « Pupitre de commandes », et un thème commun à toutes les pages du téléphone.')],
      [
        'better',
        msg('Citadel Compagnon s’appelle désormais Citadel MFD, et sa page montre l’app sur un moniteur, une tablette, un bandeau tactile et un téléphone.'),
      ],
    ],
  },
  {
    id: '2026-12-23-nyx-1-complete',
    date: '2026-12-23',
    title: msg('Nyx I et contrats : la suite'),
    changes: [
      [
        'new',
        msg('La paie estimée s’affiche sur presque tous les contrats, Guild Contracts et Personal Contracts compris.'),
        { href: '/contracts', label: msg('Voir les contrats') },
      ],
      ['new', msg('Les plantes à récolter sur Nyx I, et où les chercher.'), { href: '/map/nyx-i', label: msg('Voir Nyx I') }],
      ['better', msg('Les services des 25 grandes colonies de Nyx I sont confirmés, avec leur Guild Hall.')],
    ],
  },
  {
    id: '2026-12-22-contract-boards',
    date: '2026-12-22',
    title: msg('Contrats et réputations de la 5.0'),
    changes: [
      [
        'new',
        msg('Les contrats de Nyx I sont là : Guild Contracts et Personal Contracts, avec le rang demandé et la réputation gagnée.'),
        { href: '/contracts?board=guild', label: msg('Voir les contrats') },
      ],
      ['better', msg('Les rangs de réputation suivent les nouveaux seuils de la 5.0, guildes comprises.')],
      ['fix', msg('Sur la carte, les services portent leurs noms du jeu : Freight Elevator, Commodity Trading, Habs, Armistice Zone…')],
    ],
  },
  {
    id: '2026-12-22-companion-arrival-terms',
    date: '2026-12-22',
    title: msg('App de bureau : l’arrivée parle comme le jeu'),
    changes: [
      [
        'fix',
        msg('L’annonce d’arrivée reprend les termes du jeu : Freight Elevator, Commodity Trading, Habs, Armistice Zone…'),
        { href: '/companion#arrival', label: msg('Voir l’arrivée à Everus Harbor') },
      ],
    ],
  },
  {
    id: '2026-12-22-data-5-0',
    date: '2026-12-22',
    title: msg('Alpha 5.0 : les données à jour'),
    changes: [['better', msg('Les données du site sont mises à jour avec l’équilibrage de l’Alpha 5.0.')]],
  },
  {
    id: '2026-12-21-companion-arrival-silent',
    date: '2026-12-21',
    title: msg('App de bureau : une arrivée sans bruit'),
    changes: [['better', msg('L’annonce d’arrivée ne joue plus de son : le titre et les services suffisent.')]],
  },
  {
    id: '2026-12-21-companion-arrival',
    date: '2026-12-21',
    title: msg('App de bureau : ton arrivée, en grand'),
    changes: [
      [
        'new',
        msg(
          'Le nom du lieu où tu arrives s’affiche en grand par-dessus le jeu, avec ses services juste en dessous : planètes, lunes, stations, villes et avant-postes.',
        ),
        { href: '/companion#arrival', label: msg('Voir l’arrivée à Everus Harbor') },
      ],
      ['new', msg('Couleur, taille, position, durée : règle l’annonce à ton goût dans l’app, page Écrans.')],
    ],
  },
  {
    id: '2026-12-21-companion-wounds',
    date: '2026-12-21',
    title: msg('App de bureau : tes blessures, membre par membre'),
    changes: [
      [
        'new',
        msg(
          'Le widget Personnage colore en rouge seulement les parties blessées (tête, torse, bras, jambes), plus vif quand c’est grave, et dit le lit qu’il te faut : T1, T2 ou T3.',
        ),
        { href: '/companion', label: msg('Voir l’app') },
      ],
      ['better', msg('Les blessures s’effacent une fois soignées dans un lit médical, ou dans ton nouveau corps.')],
    ],
  },
  {
    id: '2026-12-21-companion-phone',
    date: '2026-12-21',
    title: msg('App de bureau : tes widgets sur ton téléphone'),
    changes: [
      [
        'new',
        msg('Scanne un QR code et tes widgets s’ouvrent sur ton téléphone ou ta tablette : rien à installer, tout reste sur ton réseau.'),
        { href: '/companion', label: msg('Voir l’app') },
      ],
      [
        'new',
        msg(
          'Des pages à balayer (Vol, Combat, À pied, Groupe), différentes sur chaque appareil : compose-les à la souris sur ton PC, le téléphone suit en direct, ou au doigt sur le téléphone.',
        ),
      ],
      [
        'new',
        msg(
          'Chaque écran s’arrange en vue Cockpit, À pied ou les deux : un widget de vaisseau et un widget à pied peuvent partager la même place, chacun son moment.',
        ),
      ],
      ['new', msg('Widget Groupe : qui t’invite, depuis quand tu es en groupe et le pseudo de ceux dont tu prends le vaisseau.')],
    ],
  },
  {
    id: '2026-12-19-alpha-5-live',
    date: '2026-12-19',
    title: msg('L’Alpha 5.0 est en LIVE'),
    changes: [
      [
        'new',
        msg('Origin M60, MISC Raptor et Pelican, Greycat MFC et Anvil HM6 Auxilia ont leur fiche, marquée « en jeu depuis la 5.0 ».'),
        { href: '/ships/orig-m60', label: msg('Voir le M60') },
      ],
      [
        'better',
        msg(
          'Ces 5 fiches sont maintenant complètes avec les chiffres de la 5.0 : armement, missiles, composants, bouclier, coque, blindage, vitesses et ravitaillement.',
        ),
        { href: '/ships/anvl-auxilia', label: msg('Voir l’Auxilia') },
      ],
      [
        'better',
        msg('Le guide de l’Alpha 5.0 passe de « ce qui arrive » à « ce qui change » : calendrier de la sortie, nouveaux vaisseaux, Wikelo.'),
        { href: '/guides/alpha-5', label: msg('Voir le guide') },
      ],
      ['better', msg('Patch notes : la 5.0 « New Horizons » datée du 18 décembre ; les encarts des autres pages présentent ce qui est arrivé.')],
      [
        'better',
        msg('Télémétrie : guide, page Compagnon et app de bureau parlent de la 5.0 officielle, sans les étapes de la 4.10 et du PTU.'),
        { href: '/companion/telemetry', label: msg('Voir le guide') },
      ],
    ],
  },
  {
    id: '2026-12-18-telemetry-passphrase',
    date: '2026-12-18',
    title: msg('App de bureau : la nouvelle télémétrie du PTU 5.0'),
    changes: [
      [
        'new',
        msg('La passphrase du jeu : colle-la une fois dans les réglages, l’app te prévient si le jeu la refuse ou si tu l’as régénérée.'),
        { href: '/companion/telemetry#setup', label: msg('Guide de la télémétrie') },
      ],
      ['new', msg('Nouveaux instruments : minage, recyclage, scan, aides au vol, réglages de tir, casque et VR, et un modèle de tableau « Métiers ».')],
      [
        'better',
        msg('Le Diagnostic suit les nouvelles options du jeu, prévient si l’accès réseau est ouvert, et l’app peut lire un jeu lancé sur un autre PC.'),
      ],
    ],
  },
  {
    id: '2026-12-16-desktop-screens',
    date: '2026-12-16',
    title: msg('App de bureau : tes écrans en plus et tes configurations'),
    changes: [
      [
        'new',
        msg(
          'Écrans en plus : un bandeau tactile comme le Xeneon Edge, un deuxième moniteur ou un petit écran reçoit sa propre disposition, affichée en même temps que l’overlay.',
        ),
        { href: '/companion#ecrans', label: msg('Citadel Compagnon') },
      ],
      ['new', msg('Configurations : garde une disposition sous un nom et recharge-la sur l’overlay ou sur n’importe quel écran, adaptée à sa forme.')],
      ['better', msg('Une échelle pour tout l’écran, et une taille par élément qui va maintenant de 50 à 200 %.')],
      [
        'better',
        msg('La page Citadel Compagnon montre l’app selon ta façon de jouer : en vol, en combat, en stream, sur un bandeau tactile ou un deuxième écran.'),
        { href: '/companion', label: msg('Voir la page') },
      ],
    ],
  },
  {
    id: '2026-12-16-desktop-full-screen',
    date: '2026-12-16',
    title: msg('App de bureau : l’overlay sur tout l’écran'),
    changes: [
      [
        'new',
        msg(
          'Overlay « Écran entier » : une grille couvre tout ton écran, et chaque instrument se pose où tu veux, à la taille que tu veux. Par-dessus le jeu, les clics le traversent.',
        ),
        { href: '/companion', label: msg('Citadel Compagnon') },
      ],
      ['new', msg('Il s’arrange dans l’app sur une copie fidèle de ton écran, ou directement par-dessus le jeu avec « Modifier sur l’écran ».')],
      [
        'new',
        msg(
          'Chaque instrument prend la couleur, le fond et la couleur de texte de ton choix, et le nom que tu lui donnes, dans l’overlay comme dans tes tableaux.',
        ),
      ],
      ['fix', msg('Journal de bord : le lien « plans reçus » mène de nouveau à tes plans sur le site.')],
    ],
  },
  {
    id: '2026-12-16-games-fixes',
    date: '2026-12-16',
    title: msg('Des indices de jeux plus fiables'),
    changes: [
      [
        'fix',
        msg('Citadle, Fragment et Écho : la réponse du jour ne change plus en cours de journée quand le site se met à jour.'),
        { href: '/citadle', label: msg('Jouer à Citadle') },
      ],
      ['fix', msg('Un constructeur ou une carrière écrits de deux façons comptent pour un seul : fini les « Faux » sous deux valeurs identiques.')],
      ['fix', msg('Le rôle n’est plus « Proche » pour un simple « léger » ou « lourd » en commun : un chasseur léger n’est pas un fret léger.')],
      ['fix', msg('Citadle affiche la soute à la décimale près, comme elle est comparée.')],
      ['fix', msg('Citadle, Fragment et Écho : le bouton « Bug ou avis ? » est de nouveau visible pendant le jeu.')],
    ],
  },
  {
    id: '2026-12-16-dashboard-grid',
    date: '2026-12-16',
    title: msg('Ton tableau de bord sur une grille'),
    changes: [
      [
        'new',
        msg('Mon tableau de bord : glisse tes blocs où tu veux et tire leur bord ou leur coin pour les redimensionner, sur une grille de 12 colonnes.'),
        { href: '/dashboard', label: msg('Mon tableau de bord') },
      ],
      ['better', msg('Un bloc prend la hauteur de ce qu’il montre, et s’empile proprement sur tablette et téléphone.')],
      ['better', msg('La page de démarrage se choisit clairement : l’accueil du site ou ton tableau de bord.')],
      ['better', msg('L’accueil présente le tableau de bord perso, pour le créer en un clic.')],
    ],
  },
  {
    id: '2026-12-13-data-fixes',
    date: '2026-12-13',
    title: msg('Des données vérifiées et corrigées'),
    changes: [
      [
        'better',
        msg('Fragment : la liste de propositions n’affiche plus d’image, et un essai raté sur un vaisseau dit aussi si son rôle est le bon.'),
        { href: '/fragment', label: msg('Jouer à Fragment') },
      ],
      ['fix', msg('Les ATLS IKTI sont bien des Argo, et ces éditions faites main par Wikelo ne sortent plus en double dans Citadle et Fragment.')],
      ['fix', msg('Les Blade, Glaive et Stinger portent leur nom Esperia, et le M50, le Mauler et le Command Module leur vrai nom.')],
      ['fix', msg('Les fusils à pompe et les fusils de précision affichent leur vraie cadence et leur vrai DPS (le Scalpel tirait 20 fois trop vite).')],
      ['fix', msg('Les dimensions du M80, des Sabre, des Pisces, du Mule, du STV, du Cyclone et d’autres sont celles du vaisseau, plus un gabarit commun.')],
      ['fix', msg('Le Retaliator est au bon prix, le Scythe chez Vanduul, et les anciennes Constellation Phoenix et Taurus ne doublent plus les Mk IV.')],
      ['fix', msg('Levski est bien une ville de Delamar et les Gateways de Nyx et de Pyro sont reconnues comme telles dans les routes commerciales.')],
      ['fix', msg('Le grade et la classe de quelques composants sont corrigés, et les courbes de prix ne plongent plus sur un relevé erroné.')],
    ],
  },
  {
    id: '2026-12-05-fragment-mode',
    date: '2026-12-05',
    title: msg('Fragment se souvient de ton mode'),
    changes: [
      [
        'fix',
        msg('Fragment rouvre le mode Lieux quand c’est le dernier que tu as joué, comme les vaisseaux et les armes.'),
        { href: '/fragment', label: msg('Jouer à Fragment') },
      ],
    ],
  },
  {
    id: '2026-12-04-share-previews',
    date: '2026-12-04',
    title: msg('Des aperçus de liens à jour'),
    changes: [
      ['fix', msg('Un lien du site partagé sur Discord, WhatsApp, X ou ailleurs affiche enfin l’aperçu actuel, dans ta langue.')],
      ['new', msg('Citadle, Écho et Fragment ont chacun leur propre aperçu quand tu partages leur lien.'), { href: '/echo', label: msg('Jouer à Écho') }],
    ],
  },
  {
    id: '2026-12-04-orgs-space',
    date: '2026-12-04',
    title: msg('Organisations : un espace à part, des formulaires plus clairs'),
    changes: [
      [
        'better',
        msg(
          'Chaque organisation s’ouvre en plein écran, avec ses sections sur le côté, des raccourcis et le passage d’une orga à l’autre ; le site reste à un clic.',
        ),
        { href: '/orgs', label: msg('Voir les organisations') },
      ],
      [
        'better',
        msg(
          'Formulaires repensés : aides sous chaque champ, compteurs de caractères, erreurs signalées au bon endroit, liens complétés tout seuls et tag proposé d’après le nom.',
        ),
      ],
      [
        'better',
        msg(
          'Événements : dates et durées en un clic, postes suggérés selon le type, modèle de briefing, résumé avant l’envoi et inscription par poste en un geste.',
        ),
      ],
      [
        'better',
        msg(
          'Recherche d’éléments du jeu au clavier, avec le texte trouvé en surbrillance ; demandes avec quantités rapides et échéances, invitations copiées dès leur création.',
        ),
      ],
      ['new', msg('Rejoindre une organisation en collant son lien ou son code d’invitation.')],
    ],
  },
  {
    id: '2026-12-03-orgs',
    date: '2026-12-03',
    title: msg('Les organisations arrivent'),
    changes: [
      [
        'new',
        msg('Crée ton organisation avec son logo, sa bannière, sa description, son site et son Discord, puis invite tes joueurs par un lien.'),
        { href: '/orgs', label: msg('Voir les organisations') },
      ],
      [
        'new',
        msg(
          'Rangs sur mesure : chacun avec ses droits (gérer les rangs, inviter, exclure, modifier l’orga, organiser les sorties, gérer et valider les demandes).',
        ),
      ],
      ['new', msg('La flotte et les plans que les membres partagent, avec filtres par membre, métier, taille et constructeur.')],
      [
        'new',
        msg('Événements d’orga : date, compte à rebours, lieu de rendez-vous, prérequis reliés aux vaisseaux, objets et lieux du jeu, postes et inscriptions.'),
      ],
      ['new', msg('Demandes de l’orga (minerais, composants, marchandises…) : chacun s’engage sur une part, avec où trouver la ressource et qui peut aider.')],
      ['new', msg('Tes organisations dans Mon compte et en bloc du tableau de bord personnalisé.'), { href: '/account', label: msg('Mon compte') }],
    ],
  },
  {
    id: '2026-12-03-home-order',
    date: '2026-12-03',
    title: msg('Accueil réorganisé'),
    changes: [['better', msg('Accueil : « Ce que tu peux faire ici » passe au-dessus de l’événement du moment.')]],
  },
  {
    id: '2026-12-04-desktop-boards',
    date: '2026-12-04',
    title: msg('App de bureau 0.8 : des tableaux que tu dessines toi-même'),
    changes: [
      [
        'new',
        msg(
          '« Mes tableaux » dans le Cockpit : plusieurs tableaux à toi, chacun sur une grille que tu règles (colonnes, hauteur des rangées, espacement). Pose chaque instrument où tu veux, agrandis-le par ses bords et ses coins, les autres se poussent ; annuler et rétablir, et tout se fait aussi au clavier.',
        ),
      ],
      ['new', msg('Chaque instrument a son style : titre, couleur, fond, cadre et taille du contenu. Le même peut être là plusieurs fois.')],
      [
        'new',
        msg(
          'Nouveaux instruments : vaisseau avec son image, armement, contre-mesures, lieu, journal de bord, bande d’état des systèmes, horloges, note, et « Valeur » : une donnée du jeu au choix (plus de 30) en chiffre, barre, anneau ou courbe, avec ses seuils orange et rouge.',
        ),
      ],
      ['new', msg('Une apparence « Cockpit » pour les tableaux : écrans éclairés, coins de visée, balayage à l’affichage ; ou panneaux, verre, sans fond.')],
      ['new', msg('Le bon tableau s’affiche tout seul selon ce que tu fais : à pied, en vol, en véhicule, en combat ou en saut quantique.')],
      [
        'new',
        msg(
          'Des modèles pour démarrer (pilote, combat, à pied, bandeau ultra-large pour écran tactile, tablette, stream) et un code pour partager un tableau avec tes amis.',
        ),
      ],
      [
        'new',
        msg(
          'Un tableau peut passer en plein écran, seul, sans que l’écran se mette en veille : idéal sur un deuxième moniteur ou une tablette posée à côté. Un verrou empêche un doigt de déclencher une touche par erreur, et un balayage passe au tableau suivant.',
        ),
      ],
      ['new', msg('Sur téléphone, les petits instruments se rangent deux par deux.')],
      ['new', msg('L’overlay (panneau et colonne) peut montrer un de tes tableaux, ou celui de la situation du moment, au lieu de sa liste d’instruments.')],
      [
        'better',
        msg(
          'La page Citadel Compagnon refaite : l’app sur tes trois écrans en un coup d’œil, un tableau de démonstration qui se recompose sous tes yeux, et des captures de la version 0.8.',
        ),
      ],
    ],
  },
  {
    id: '2026-12-01-telemetry-everywhere',
    date: '2026-12-01',
    title: msg('La télémétrie mise en avant'),
    changes: [
      ['better', msg('La page de l’app de bureau présente la télémétrie avec ses instruments en direct et mène à son guide.')],
      ['new', msg('Le guide de la télémétrie s’ouvre depuis l’accueil, le menu Applis, les guides, Ma flotte, Ma session et la fiche de chaque vaisseau.')],
    ],
  },
  {
    id: '2026-12-01-desktop-dashboard',
    date: '2026-12-01',
    title: msg('App de bureau 0.7 : ton propre tableau de bord'),
    changes: [
      [
        'new',
        msg(
          'Le Cockpit s’ouvre sur « Mon tableau » : choisis tes instruments (cadran de vitesse, manette des gaz, cap, altimètre, réservoirs, boucliers, voyants, alimentation, constantes…), glisse-les à leur place et règle leur taille. Le deuxième écran et le téléphone affichent le même.',
        ),
      ],
      [
        'new',
        msg(
          'L’overlay se compose avec les mêmes instruments, dans l’ordre que tu veux : dessinés en colonne ou en panneau, en quelques chiffres dans la barre.',
        ),
      ],
      ['better', msg('L’onglet Vol prend les instruments du guide de la télémétrie, calés sur la vitesse SCM ou NAV de ton vaisseau.')],
    ],
  },
  {
    id: '2026-12-01-telemetry-guide',
    date: '2026-12-01',
    title: msg('App de bureau : le guide de la télémétrie'),
    changes: [
      [
        'new',
        msg(
          'Une page explique la télémétrie du jeu dans Citadel : ce qu’elle donne en LIVE 4.10 et en 5.0, une feuille de réglage qui écrit les étapes pour ton PC, chaque donnée et le dépannage.',
        ),
      ],
      [
        'new',
        msg(
          'Les instruments y sont dessinés en direct sur un vol inventé : cadran de vitesse, manette des gaz, cap, altimètre, réservoirs, boucliers, voyants et constantes.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-30-split-mounts',
    date: '2026-11-30',
    title: msg('Configurateur : une arme différente sur chaque monture'),
    changes: [
      [
        'new',
        msg(
          'Sur la fiche d’un vaisseau, « Dissocier » sépare un groupe de pièces identiques (les 4 canons S5 d’une Constellation, deux refroidisseurs) : chaque monture a sa carte, son bouton « Changer » et son interrupteur, et « Regrouper » remet la même pièce partout.',
        ),
      ],
      ['better', msg('Le DPS, l’énergie, le lien de partage et « Ma flotte » suivent le choix de chaque monture.')],
    ],
  },
  {
    id: '2026-11-30-optional-turrets',
    date: '2026-11-30',
    title: msg('Configurateur : ajoute la tourelle de nez ou la tourelle boule d’un Hornet'),
    changes: [
      [
        'new',
        msg(
          'Sur la fiche d’un vaisseau, les emplacements où le jeu accepte une tourelle absente à la sortie d’usine (nez du Hornet Ghost Mk II, cache central, soute ou radar des autres Hornet) proposent les tourelles compatibles, puis leurs canons.',
        ),
      ],
      ['better', msg('Le DPS, l’énergie, le lien de partage et « Ma flotte » tiennent compte des tourelles ajoutées, avec les boutiques qui les vendent.')],
    ],
  },
  {
    id: '2026-11-30-wikelo-game-trades',
    date: '2026-11-30',
    title: msg('Wikelo : le Nox et quatre échanges de plus'),
    changes: [
      [
        'new',
        msg(
          'Les échanges Wikelo présents dans le jeu mais pas encore sur le wiki arrivent sur le site : le Nox, le Starlancer TAC, les armures Ana Endro et Monolith Shadowflux, et la LMG F55 Shadowflux.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-30-player-feedback',
    date: '2026-11-30',
    title: msg('Vos retours : concepts dans « Ma flotte », gros vaisseaux des contrats, boutique de l’IAE'),
    changes: [
      [
        'new',
        msg(
          '« Ma flotte » accepte les vaisseaux en concept : recherche, import de hangar, flotte partagée et bouton « Ajouter à ma flotte » sur leurs cartes.',
        ),
      ],
      [
        'fix',
        msg(
          'Un contrat liste tous les vaisseaux qu’il peut faire apparaître, les plus gros d’abord : le vaisseau capital d’une prime n’est plus coupé après douze chasseurs.',
        ),
      ],
      [
        'better',
        msg(
          'La boutique de l’IAE 2956 se lit jour par jour : les offres, les upgrades et la gamme de chaque constructeur, avec un raccourci vers le jour de chacun.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-30-swap-all-parts',
    date: '2026-11-30',
    title: msg('Changer une pièce : toutes les pièces compatibles, même celles qu’on ne vend pas'),
    changes: [
      [
        'fix',
        msg(
          'La fenêtre « Changer » d’un vaisseau propose toutes les pièces que son emplacement accepte, plus seulement celles vendues en boutique : 26 générateurs sur le Centaurus au lieu de 11.',
        ),
      ],
      [
        'new',
        msg('Un picto dit comment obtenir chaque pièce : en boutique, à fabriquer (plan gagné en contrat), montée sur un autre vaisseau, ou non vendue.'),
      ],
    ],
  },
  {
    id: '2026-11-27-alpha-5',
    date: '2026-11-27',
    title: msg('Nouvelle page : tout ce qui arrive avec l’Alpha 5.0'),
    changes: [
      [
        'new',
        msg(
          'Un guide de l’Alpha 5.0 : Nyx I et Genesis, les lieux Starchitect, les halls de guilde et tableaux de missions, le server meshing, le combat, Wikelo et les rumeurs, chaque info marquée officielle, testée au PTU, datamine ou rumeur.',
        ),
      ],
      [
        'better',
        msg(
          'Un encart « Arrive en 5.0 » sur les pages concernées (contrats, réputations, Wikelo, armes, minerais, carte, patch notes) résume ce qui y change, avec sa source.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-27-desktop-flash',
    date: '2026-11-27',
    title: msg('App de bureau 0.6.1 : le raccourci marche en jeu, plus de fenêtre qui clignote'),
    changes: [
      ['fix', msg('Le raccourci de l’overlay (Alt+Shift+C par défaut) marche aussi quand le jeu est au premier plan, sous Windows comme sous Linux.')],
      [
        'fix',
        msg('L’app de bureau n’ouvre plus une fenêtre noire toutes les quelques secondes quand le jeu ne répond pas encore : ta souris reste dans le jeu.'),
      ],
    ],
  },
  {
    id: '2026-11-26-cockpit-tabs',
    date: '2026-11-26',
    title: msg('Le Cockpit refait : sept onglets, ingénierie et bord'),
    changes: [
      [
        'better',
        msg(
          'Le Cockpit de l’app de bureau tient en sept onglets (personnage, vol, ingénierie, bord, assistances, combat, session) avec des cadrans, une boussole, des réservoirs et un pouls en direct, et un plein écran.',
        ),
      ],
      [
        'new',
        msg(
          'Chaque état du vaisseau est une tuile : celles marquées en jaune se pilotent d’un clic (train, modes NAV et SCM, alimentation, aides au vol, HUD, portes, ping, ATC, mode du siège) et s’allument quand le jeu confirme.',
        ),
      ],
      [
        'new',
        msg(
          'Onglet ingénierie : le schéma d’alimentation du vaisseau (centrale, fil vert quand le courant passe, chaque système avec son voyant), les boucliers face par face autour du vaisseau et les réserves.',
        ),
      ],
      [
        'new',
        msg(
          'Onglet bord, pour le pilote ou le capitaine : ton poste, les tourelles à distance, les portes et sas, les communications, les contre-mesures et les commandes d’urgence.',
        ),
      ],
      ['new', msg('L’onglet personnage signale ce qui demande ton attention : soif, faim, oxygène, froid, radiations, CrimeStat.')],
      ['better', msg('Le même Cockpit s’ouvre sur ton téléphone, ta tablette ou un second écran.')],
      ['better', msg('La page de l’app montre le nouveau Cockpit : captures du vol, de l’ingénierie, du bord et du téléphone, dans les cinq langues.')],
      ['better', msg('Une bannière en haut de l’accueil, au-dessus de l’événement, mène à l’app de bureau.')],
    ],
  },
  {
    id: '2026-11-26-desktop-cockpit',
    date: '2026-11-26',
    title: msg('Le Cockpit dans l’app de bureau'),
    changes: [
      [
        'new',
        msg(
          'Nouvel écran Cockpit dans l’app de bureau : ton personnage et ton vaisseau en direct grâce à la télémétrie locale du PTU 5.0 (santé, vol, systèmes, voyants, voyage quantique, armement, contrat suivi), des commandes à un clic et un diagnostic pas à pas pour l’allumer.',
        ),
      ],
      [
        'new',
        msg(
          'L’overlay en jeu au choix : barre fine en haut ou en bas, colonne sur un bord, panneau flottant ou second écran, avec des touches pour le train, les phares, les modes et l’énergie.',
        ),
      ],
      [
        'new',
        msg(
          'Le Cockpit sur ton téléphone, ta tablette ou un autre PC : active-le dans l’app, scanne le QR code, et l’écran s’ouvre dans le navigateur, par ton réseau local.',
        ),
      ],
      ['new', msg('Pas encore en 5.0 ? L’app te dit quoi faire selon ta version, et une démo montre tout avec un vaisseau inventé.')],
      [
        'better',
        msg(
          'L’app de bureau est plus lisible : menus rangés en « En jeu » et « Hors jeu », accès rapide, contrats en liste, titres plus petits, pictogrammes et un code couleur commun.',
        ),
      ],
      [
        'better',
        msg(
          'Les contrats de l’app de bureau se lisent d’un coup d’œil : une ligne par contrat, et une fiche claire pour celui que tu choisis (récompense, réputation, difficulté, ennemis, lieux, plans, objectif suivi en jeu).',
        ),
      ],
      [
        'better',
        msg(
          'La page de l’app de bureau présente le Cockpit, l’overlay au choix et le second écran sur téléphone, avec de nouvelles captures dans chaque langue.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-26-part-pictures',
    date: '2026-11-26',
    title: msg('Les bonnes images des composants'),
    changes: [
      [
        'fix',
        msg(
          'Des composants (Nova, Vulcan, Eclipse, Centurion, Guardian, Citadel…) montraient le vaisseau, le véhicule ou l’armure du même nom : ils montrent désormais la pièce elle-même. Le menu d’un composant dit « Voir la fiche » dans chaque langue.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-26-desktop-app',
    date: '2026-11-26',
    title: msg('L’app de bureau pour tous'),
    changes: [
      [
        'new',
        msg(
          'Citadel Compagnon, l’app de bureau pour Windows et Linux, est ouverte à tous : aide aux contrats dans le jeu, contrats en direct, journal de bord, plans et overlay. Sa page présente l’app en images, avec ses téléchargements et son guide d’installation.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-26-english-links',
    date: '2026-11-26',
    title: msg('Des liens à partager vers chaque bloc'),
    changes: [
      [
        'new',
        msg(
          'Un lien peut viser un bloc d’une fiche (la soute ou les composants d’un vaisseau, une étape d’un guide…) : la page s’ouvre et glisse jusqu’à lui, qui s’illumine à l’arrivée. Survole un bloc pour copier son lien.',
        ),
      ],
      [
        'better',
        msg('Les adresses du site sont entièrement en anglais, filtres et affichages compris, quelle que soit ta langue. Les anciens liens marchent toujours.'),
      ],
    ],
  },
  {
    id: '2026-11-24-iae-day-12',
    date: '2026-11-24',
    title: msg('IAE jour 12 : l’Asgard en Warbond'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : l’upgrade Warbond vers l’Asgard (315 $), le retour du 890 Jump et du Pioneer en Warbond, et le kit Heartseeker des Hornet Mk II. L’upgrade Warbond vers le Nova est terminé.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-23-iae-day-11',
    date: '2026-11-23',
    title: msg('IAE jour 11 : la finale'),
    changes: [['new', msg('Page de l’IAE : l’upgrade Warbond vers le Nova (110 $) et onze lots d’équipement en Warbond pour la finale du salon.')]],
  },
  {
    id: '2026-11-22-iae-day-10',
    date: '2026-11-22',
    title: msg('IAE jour 10 : Best in Show'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : les éditions Best in Show 2956 du Perseus, de l’Ironclad Assault, du M80 et du Corsair en upgrades Warbond, et leur pack à 1 700 $. Les Warbond du Talon, du 890 Jump et du Pioneer sont terminés.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-21-iae-day-9',
    date: '2026-11-21',
    title: msg('IAE jour 9 : le Hyūn et les vaisseaux extraterrestres'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : le Hyūn en vente (200 $ en Warbond avec LTI), le Merchantman en concept (650 $), les gammes Aopoa, Banu, Esperia et Gatac, et l’upgrade Warbond vers le Talon (105 $). L’upgrade Warbond vers le Tiburon est terminé.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-20-iae-day-8',
    date: '2026-11-20',
    title: msg('IAE jour 8 : Aegis'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : la gamme Aegis en vente, l’upgrade Warbond vers le Tiburon (710 $) et les concepts Vulcan et Nautilus. L’upgrade Warbond vers le Guardian est terminé.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-19-iae-day-7',
    date: '2026-11-19',
    title: msg('IAE jour 7 : Kruger, Mirai et MISC'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : les gammes Kruger, Mirai et MISC en vente, l’upgrade Warbond vers le Guardian (235 $), le Kruger Complete Pack en Warbond (390 $) et les concepts de MISC, de l’Expanse à l’Odyssey. L’upgrade Warbond vers le MOLE est terminé.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-19-item-and-plan',
    date: '2026-11-19',
    title: msg('Un objet et son plan, reliés'),
    changes: [
      ['better', msg('Recherche : un composant ou une armure qui a un plan n’apparaît plus deux fois, sa ligne porte un lien direct vers le plan.')],
      ['better', msg('Fiche d’un plan de composant : les boutiques qui le vendent tout fait.')],
      ['new', msg('Fiche d’un composant : son plan de fabrication et le même modèle dans les autres tailles.')],
    ],
  },
  {
    id: '2026-11-19-board-check',
    date: '2026-11-19',
    title: msg('Classements des jeux du jour : la coche Discord expliquée'),
    changes: [['better', msg('La coche des comptes Discord devient un rond et dit ce qu’elle veut dire au survol ou d’un appui.')]],
  },
  {
    id: '2026-11-18-promos-words',
    date: '2026-11-18',
    title: msg('Page des promos traduite en entier'),
    changes: [['fix', msg('Les tris (meilleures remises, prix croissant) et les noms des groupes de la page des promos s’affichent dans ta langue.')]],
  },
  {
    id: '2026-11-18-iae-days-5-6',
    date: '2026-11-18',
    title: msg('IAE jours 5 et 6 : Drake, Argo, Consolidated Outland et Greycat'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : le prix du Marauder (135 $ en Warbond avec LTI), les gammes Drake, Argo, Consolidated Outland, Greycat et Grey’s Market en vente, le Pioneer à 825 $ en Warbond et l’upgrade Warbond vers le MOLE (295 $). Les upgrades Warbond vers le C2 Hercules et le Cutlass Steel sont terminés.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-17-sharp-pictures',
    date: '2026-11-17',
    title: msg('Des grandes images nettes'),
    changes: [
      [
        'fix',
        msg(
          'Les vaisseaux dont l’image principale était trop petite (Starlancer TAC, Guardian, Freelancer, Mustang…) prennent une photo en haute définition : plus d’image pixelisée en haut de leur fiche.',
        ),
      ],
      ['fix', msg('Les composants et le matériel de minage affichent leur image en pleine résolution au lieu d’une vignette agrandie.')],
    ],
  },
  {
    id: '2026-11-16-iae-day-4',
    date: '2026-11-16',
    title: msg('IAE jour 4 : Crusader et Tumbril'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : les gammes Crusader et Tumbril en vente, l’upgrade Warbond vers le C2 Hercules (360 $) et le Tumbril Complete Pack en Warbond (700 $). L’upgrade Warbond vers le Super Hornet Mk II est terminé.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-16-liberator-galaxy',
    date: '2026-11-16',
    title: msg('Liberator et Galaxy : fiches complètes'),
    changes: [
      [
        'better',
        msg('Liberator : sa fiche n’est plus celle d’un vaisseau annoncé. Elle montre tous ses chiffres du jeu, ravitaillement et réarmement compris.'),
      ],
      ['new', msg('Galaxy : la soute en 3D avec ou sans module, cargo (720 SCU) ou médical, et la partie Modules sur sa fiche, avec le module de base.')],
    ],
  },
  {
    id: '2026-11-16-one-sheet',
    date: '2026-11-16',
    title: msg('Un objet Wikelo, une seule fiche'),
    changes: [
      [
        'fix',
        msg(
          'Un vaisseau, une arme, une armure, un composant ou un minerai que Wikelo demande ou donne n’a plus de fiche « objet » en double : son lien mène à sa vraie fiche, qui montre ses échanges Wikelo.',
        ),
      ],
      ['fix', msg('Le Zeus Mk II CL et les autres vaisseaux spéciaux de Wikelo retrouvent l’échange qui les donne sur leur fiche.')],
    ],
  },
  {
    id: '2026-11-16-swap-dialog',
    date: '2026-11-16',
    title: msg('Changer une pièce : la comparaison saute aux yeux'),
    changes: [
      [
        'better',
        msg(
          'Fenêtre « Changer la pièce » d’un vaisseau : la pièce montée reste affichée en haut pendant que tu fais défiler, et chaque proposition est comparée à elle (et non plus à celle de série).',
        ),
      ],
      [
        'better',
        msg(
          'Chaque carte résume ses bonus et malus (« 3 mieux · 1 moins bien »), chaque chiffre a sa flèche et sa barre montre l’écart en vert ou en rouge ; nouveau tri « Meilleur bilan ».',
        ),
      ],
    ],
  },
  {
    id: '2026-11-16-names',
    date: '2026-11-16',
    title: msg('Noms des objets vérifiés avec ceux du jeu'),
    changes: [
      [
        'fix',
        msg(
          'Les armes de vaisseau portent leur nom complet du jeu, avec leur type quand le nom seul ne le dit pas : « Liberator Rocket Pod », « Singe Cannon (S1) », « SW16BR1 “Buzzsaw” Repeater ».',
        ),
      ],
      [
        'fix',
        msg(
          'Quelques armes de vaisseau n’empruntent plus les chiffres et l’image d’une autre arme, et des pièces vides sans aucune donnée disparaissent des listes.',
        ),
      ],
      ['fix', msg('Les casques, bras et jambes que le jeu nomme comme un torse (« ADP-mk4 Core Justified ») portent le nom de la pièce qu’ils sont.')],
      [
        'fix',
        msg(
          'Chaque vaisseau a le nom de son constructeur devant (« Drake Cutlass Black PYAM Exec »), et le Polaris de Wikelo ne porte plus le même nom que le Polaris.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-16-lighter-heads',
    date: '2026-11-16',
    title: msg('Des en-têtes de page plus courts'),
    changes: [
      [
        'better',
        msg('Vaisseaux, location, guides, minerais, raccourcis, Armada et recherche : les phrases d’introduction ont disparu, la liste arrive tout de suite.'),
      ],
    ],
  },
  {
    id: '2026-11-16-doubles',
    date: '2026-11-16',
    title: msg('Moins de doublons dans le comparateur et la recherche'),
    changes: [
      [
        'fix',
        msg(
          'Les armures et armes présentes en plusieurs exemplaires identiques dans les fichiers du jeu n’ont plus qu’une fiche, qui réunit leurs boutiques et leur butin ; les anciennes adresses y mènent.',
        ),
      ],
      ['fix', msg('Recherche : taper le nom d’un vaisseau sans son constructeur (« Liberator ») le met en tête, devant les armes du même nom.')],
      ['fix', msg('Les armes Liberator et quelques composants n’affichent plus la photo d’un vaisseau à la place de la leur.')],
      [
        'better',
        msg(
          'Comparateur : les vaisseaux « Spécial Wikelo » et les pièces montées d’origine sur un vaisseau sont signalés, pour ne plus les prendre pour des doublons.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-15-item-sheets',
    date: '2026-11-15',
    title: msg('Fiches armes, armures et composants revues'),
    changes: [
      [
        'better',
        msg(
          'Les fiches des armes, armures, composants, matériel de minage et objets Wikelo prennent le style des vaisseaux : grande image en fond, nom en gros par-dessus, prix et actions juste en dessous.',
        ),
      ],
      ['better', msg('Leurs chiffres clés passent dans un bloc « En un coup d’œil », lisible d’un regard sur téléphone comme sur ordinateur.')],
    ],
  },
  {
    id: '2026-11-15-image-stand-ins',
    date: '2026-11-15',
    title: msg('Images manquantes : un même picto en couleur partout'),
    changes: [
      [
        'better',
        msg(
          'Sans image, une vignette montre partout la même tuile : un picto dans la couleur de la rubrique ou de la rareté. Dans les lignes des minerais, des marchandises et des routes, l’icône du jeu s’affiche en entier au lieu d’être coupée.',
        ),
      ],
      ['better', msg('Cartes des vaisseaux : plus de coche sur ceux déjà dans ta flotte, seul le bouton pour les ajouter reste.')],
    ],
  },
  {
    id: '2026-11-15-armada-phone',
    date: '2026-11-15',
    title: msg('Armada plus simple sur téléphone'),
    changes: [
      ['better', msg('Sur téléphone, chaque menu du bas propose Citadle et Fragment, avec un point vert tant que le jeu du jour n’est pas joué.')],
      [
        'better',
        msg(
          'Armada sur téléphone : une seule ligne de boutons au-dessus de la scène, les réglages essentiels (angle, légendes, format, fond, titre) et, pour un vaisseau touché, seulement retourner, agrandir ou réduire et masquer.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-15-mobile-3d',
    date: '2026-11-15',
    title: msg('Vue 3D et listes plus simples sur téléphone'),
    changes: [
      [
        'better',
        msg('Sur téléphone, la vue 3D d’un vaisseau s’ouvre en plein écran avec sa livrée d’origine, sans menus ni repères, et charge un seul fichier.'),
      ],
      ['better', msg('Sur téléphone, les boutons « Vue 3D » et « Photos » d’un vaisseau affichent leur nom, et les listes restent toujours en cartes.')],
      ['better', msg('La page Fabrication va droit aux plans : les étapes pour débuter restent dans le guide de fabrication.')],
    ],
  },
  {
    id: '2026-11-15-iae-day-3',
    date: '2026-11-15',
    title: msg('IAE jour 3 : le Liberator et la gamme Anvil'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : le Liberator à 525 $ en Warbond, toute la gamme Anvil en vente, et l’upgrade Warbond vers le F7C-M Super Hornet Mk II. Les upgrades vers le Meteor et le 600i Touring sont terminés.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-15-armada-frames',
    date: '2026-11-15',
    title: msg('Armada : des cadres pour regrouper les vaisseaux'),
    changes: [
      [
        'new',
        msg(
          'Armada : sélectionne des vaisseaux puis « Encadrer » pour tracer autour d’eux un rectangle ou un rond, avec ou sans légende, en couleur ou en pointillés. Le cadre emporte ses vaisseaux quand tu le déplaces et se redimensionne par ses coins.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-15-fragment',
    date: '2026-11-15',
    title: msg('Nouveau jeu du jour : Fragment'),
    changes: [
      [
        'new',
        msg(
          'Fragment, mode Lieux : retrouve la ville, la station ou l’avant-poste à partir d’un morceau d’image. Chaque essai raté te dit si tu es dans le bon système, sur la bonne planète, la bonne lune, avec son propre classement du jour.',
        ),
      ],
      [
        'new',
        msg(
          'Fragment : reconnais le vaisseau du jour sur un gros plan qui dézoome à chaque essai raté, avec son classement du jour, ta série et une grille à partager.',
        ),
      ],
      [
        'new',
        msg(
          'Fragment, mode armes et armures : le même jeu sur les armes FPS et les torses d’armure, avec son propre classement. Toujours les modèles de base, jamais une peinture ni une édition spéciale.',
        ),
      ],
      [
        'better',
        msg(
          'Citadle et Fragment : le panneau du classement est repensé, ta partie et ta place d’abord, le podium, puis la suite qui défile sans pousser tes statistiques.',
        ),
      ],
      ['better', msg('Le menu Applis présente les deux jeux du jour côte à côte, et l’en-tête y donne un raccourci quand il a la place.')],
    ],
  },
  {
    id: '2026-11-15-hangar',
    date: '2026-11-15',
    title: msg('Nouveau look : le Hangar'),
    changes: [
      [
        'new',
        msg(
          'Le site change d’allure : noir chaud, jaune pour ce qui se clique, une couleur par rubrique (A Jouer, B Vaisseaux, C Équipement, D Économie), angles droits et nouveau logo.',
        ),
      ],
      ['better', msg('Fiches vaisseau : en-tête plus compact, l’image se fond dans la page et les stats arrivent dès le premier écran.')],
      [
        'better',
        msg('Fiches vaisseau : armes et composants repérés par une couleur selon leur type, version du jeu en bref et bouton « Personnaliser » plus visible.'),
      ],
      [
        'better',
        msg(
          'Plans de fabrication repensés : l’objet en grand sur sa grille, ses stats situées parmi les plans comparables, la recette en trois étapes (plan, matériaux, fabricateur) et une carte qui montre en direct l’effet de la qualité de chaque matériau.',
        ),
      ],
      [
        'better',
        msg(
          'Lanceur d’applis, recherche et barre du bas sur téléphone repensés : chaque rubrique avec sa lettre et sa couleur, une rubrique s’ouvre en tiroir.',
        ),
      ],
      [
        'better',
        msg(
          'Routes commerciales : la meilleure route en tête, des cartes plus lisibles (quatre chiffres, le trajet d’un coup d’œil, des étiquettes seulement quand il y a quelque chose à savoir), le tri au-dessus de la liste et des réglages qui s’ouvrent sur toute la largeur.',
        ),
      ],
      [
        'better',
        msg('Marchandises et minerais, vue compacte : des tuiles sobres, une couleur par famille ou par rareté, et une légende qui sert aussi de filtre.'),
      ],
      [
        'better',
        msg(
          'Comparateur : le choix des catégories est plus clair (des tuiles rangées par rubrique) et ce que tu sélectionnes ressort en jaune, comme partout sur le site.',
        ),
      ],
      [
        'better',
        msg(
          'Ma session : tes quatre choix tiennent dans une barre, une seule question à la fois, et le plan va à l’essentiel (déroulé et vaisseau d’abord, le reste replié).',
        ),
      ],
      ['better', msg('Cartes et listes : un élément déjà dans le comparateur garde son bouton « Comparer », enfoncé en jaune ; un clic le retire.')],
      ['better', msg('Le site va à l’essentiel : plus de mode Guidé ni de visites des pages, les explications vivent dans les guides.')],
      [
        'better',
        msg(
          '« Applis » devient « Menu » : plus grand, son pied (langue, guide, tableau de bord, compte) reste toujours visible et seule la liste des pages défile.',
        ),
      ],
      ['fix', msg('Fiches vaisseau : les miniatures ouvrent les photos et, sur téléphone, les stats se voient dès l’ouverture.')],
      ['fix', msg('Thème clair : l’accueil et les événements sont de nouveau lisibles, et le texte posé sur une couleur reste net.')],
      ['fix', msg('Ma session : la meilleure boucle ne disparaît plus, et les lieux de départ indiquent de nouveau leurs boutiques, vaisseaux et raffinerie.')],
    ],
  },
  {
    id: '2026-11-15-holo-paints',
    date: '2026-11-15',
    title: msg('Vue 3D : les peintures des vaisseaux'),
    changes: [
      [
        'new',
        msg(
          'Vue 3D des fiches vaisseau : un rendu « Peinture » montre le vaisseau avec sa livrée d’origine, et chaque peinture officielle s’essaie d’un clic, comme dans l’Armada.',
        ),
      ],
      [
        'fix',
        msg(
          'Vue 3D, rendu « Peinture » : changement de peinture plus fluide, couleurs fidèles à celles du jeu, chargement plus tôt, et le vaisseau ne se retourne plus en passant à ce rendu.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-15-resupply-prices',
    date: '2026-11-15',
    title: msg('Ravitailler et réarmer : d’où vient chaque prix'),
    changes: [
      [
        'better',
        msg(
          'Fiches vaisseau : dans « Ravitailler et réarmer », chaque montant ouvre au survol ou d’un tap le détail de son prix : combien de lieux le vendent, à quels prix, celui retenu et pourquoi, et le calcul.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-14-service-bays',
    date: '2026-11-14',
    title: msg('Ravitailler et réarmer : ce que demande chaque vaisseau'),
    changes: [
      [
        'new',
        msg(
          'Fiches vaisseau : un bloc « Ravitailler et réarmer » donne ce qu’un plein complet prélève dans la soute d’un vaisseau porteur (hydrogène, carburant quantique, munitions par taille, leurres, paillettes, missiles) et ce que ça coûte au prix des terminaux.',
        ),
      ],
      ['new', msg('Guide des services de hangar : comment réparer, ravitailler et réarmer à bord d’un porteur, et quoi charger en soute.')],
    ],
  },
  {
    id: '2026-11-14-scan-guided',
    date: '2026-11-14',
    title: msg('Minerais plus directs en mode Essentiel'),
    changes: [['better', msg('Minerais : le bloc « Décoder un scan » ne s’affiche plus qu’en mode Guidé ; le mode Essentiel va droit à la liste.')]],
  },
  {
    id: '2026-11-14-upgrades-prices',
    date: '2026-11-14',
    title: msg('Mes upgrades : le prix de chaque vaisseau'),
    changes: [
      [
        'new',
        msg(
          'Mes upgrades : le prix du vaisseau de départ et du vaisseau d’arrivée s’affiche sous leur nom, en cartes comme en lignes. En euros (montant indicatif, hors taxes) en français, allemand, espagnol et italien, en dollars en anglais.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-14-iae-day-2',
    date: '2026-11-14',
    title: msg('IAE 2956, jour 2 : Origin'),
    changes: [
      [
        'better',
        msg(
          'Page de l’IAE : les offres du jour d’Origin (890 Jump en Warbond, toute la gamme et les concepts G12), et la fin de l’upgrade Warbond vers le Meteor.',
        ),
      ],
      ['fix', msg('Chaînes CCU : les upgrades Warbond vers le Galaxy (360 $) et le 600i Touring (410 $) sont pris en compte dans le calcul.')],
      ['better', msg('Promotions : l’upgrade Warbond vers le 600i Touring affiche son prix habituel et ce qu’il fait économiser.')],
    ],
  },
  {
    id: '2026-11-14-ship-pictures',
    date: '2026-11-14',
    title: msg('Des images et des maquettes 3D pour les vaisseaux qui en manquaient'),
    changes: [
      [
        'fix',
        msg('Vaisseaux : le Carrack Expedition, le F7 Hornet de Wikelo, l’ATLS IKTI et le Fury LX affichent une vraie image au lieu d’un visuel d’attente.'),
      ],
      ['new', msg('Vaisseaux : l’Idris-M, le F8A Lightning et le F7 Hornet de Wikelo ont leur maquette 3D, leur plan et leurs rendus dans l’Armada.')],
      ['better', msg('Promotions : chaque offre a son image, y compris les éditions du Galaxy, les packs, les peintures et l’équipement.')],
    ],
  },
  {
    id: '2026-11-13-iae-open',
    date: '2026-11-13',
    title: msg('L’IAE 2956 est ouverte'),
    changes: [
      [
        'new',
        msg(
          'Page de l’IAE : ce qui est en vente pendant le salon (Galaxy et ses éditions, modules, Skylark avec assurance à vie en Warbond, upgrades), et les Twitch Drops du salon.',
        ),
      ],
      [
        'better',
        msg(
          'Promotions : les offres Warbond du Galaxy, du Skylark et du Meteor sont relevées, et le Skylark à 40 $ avec assurance à vie devient le départ LTI le moins cher des chaînes CCU.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-13-selects',
    date: '2026-11-13',
    title: msg('Des listes de choix plus lisibles'),
    changes: [
      [
        'better',
        msg(
          'Toutes les listes de choix du site (origine d’un vaisseau, configuration recommandée, tri, raffinerie, minerai, laser…) s’ouvrent sur un menu soigné avec pictos et couleurs, et une recherche quand la liste est longue.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-13-home-apps',
    date: '2026-11-13',
    title: msg('L’accueil présente tout le site'),
    changes: [
      [
        'new',
        msg(
          'Accueil : sous l’événement du moment, « Ce que tu peux faire ici » présente les applis du site par thème (jouer, vaisseaux, équipement, économie), sans avoir à ouvrir le menu Applis.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-13-item-menu',
    date: '2026-11-13',
    title: msg('Un menu sur le nom des pièces'),
    changes: [
      [
        'new',
        msg(
          'Fiche vaisseau : clique le nom d’une arme, d’un composant ou d’une tête de minage pour ouvrir sa fiche, son plan de fabrication, l’ajouter au comparateur ou au panier. Ctrl-clic ouvre toujours la fiche dans un nouvel onglet.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-13-gs-renames',
    date: '2026-11-13',
    title: msg('Hammerhead et Constellation Mk IV'),
    changes: [
      [
        'fix',
        msg(
          'Hammerhead, Constellation Andromeda, Aquila, Phoenix Emerald et Taurus Wikelo : renommés par le jeu en 4.10.3, leurs anciennes adresses mènent à la nouvelle fiche et ta flotte les garde.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-13-gear-prices',
    date: '2026-11-13',
    title: msg('Prix des armures, armes et du matériel de minage'),
    changes: [['fix', msg('Armures, armes et matériel de minage : les prix et les boutiques restent à jour.')]],
  },
  {
    id: '2026-11-13-ship-swaps',
    date: '2026-11-13',
    title: msg('Fiche vaisseau : change tes armes et composants sur place'),
    changes: [
      [
        'better',
        msg(
          'Fiche vaisseau : dans la fenêtre « Changer », clique une pièce pour la monter. La carte, l’énergie et le lien de la page suivent, et son nom ouvre toujours sa fiche.',
        ),
      ],
      [
        'new',
        msg(
          'Fiche vaisseau : un petit menu propose les configurations recommandées (combat, furtif, transport, exploration, soutien), et un bandeau résume ce que tes changements apportent face à la série, à partager ou à garder dans ta flotte.',
        ),
      ],
      [
        'better',
        msg('Le configurateur rejoint la fiche vaisseau : ses anciens liens, et les configurations de ta flotte, ouvrent directement la fiche équipée.'),
      ],
    ],
  },
  {
    id: '2026-11-13-wide-everywhere',
    date: '2026-11-13',
    title: msg('Grand écran : tout le site en affichage étendu'),
    changes: [
      [
        'new',
        msg(
          'Grand écran : listes de vaisseaux, composants, armes, armures, contrats, plans, minerais, marchandises, routes et Wikelo avec leurs filtres ouverts dans une colonne à gauche, en vue pendant que tu parcours les résultats.',
        ),
      ],
      [
        'new',
        msg(
          'Grand écran : l’accueil met l’événement du moment et les suivants côte à côte, les pistes d’un événement se comparent côte à côte, et les guides gardent leurs étapes à côté de ce qu’il faut emporter.',
        ),
      ],
      [
        'better',
        msg(
          'Grand écran : toutes les autres pages (fiches, outils, flotte, tableau de bord, carte, recherche) prennent toute la largeur, avec des lignes de texte qui restent lisibles.',
        ),
      ],
      [
        'fix',
        msg(
          'Grand écran : l’en-tête et sa barre de raccourcis gardent la même largeur d’une page à l’autre, au lieu de rétrécir et de s’élargir à chaque changement de page.',
        ),
      ],
      [
        'better',
        msg(
          'Promotions en cours : sur grand écran, les petites catégories (un vaisseau, un upgrade CCU) se rangent côte à côte au lieu de prendre chacune une ligne pour elle seule.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-12-patch-4103',
    date: '2026-11-12',
    title: msg('La 4.10.3 est en ligne'),
    changes: [
      [
        'better',
        msg(
          'IAE 2956 : la 4.10.3 est en ligne, avec ses notes officielles. Le Galaxy et le Liberator sont en jeu, le Marauder (17 novembre) et le Hyun (21 novembre) seront lancés pendant le salon.',
        ),
      ],
      ['better', msg('Modules du Galaxy : en jeu, module cargo à 656 SCU (720 avec le hangar) et module médical à huit lits.')],
      ['better', msg('Patch notes : la 4.10.3 rejoint les sous-versions de la 4.10.')],
      [
        'new',
        msg(
          'Galaxy, Liberator, Marauder et Hyun : fiches complètes (armement, bouclier, vitesses, composants, soute) tirées des fichiers du jeu 4.10.3, sans attendre la base du wiki.',
        ),
      ],
      ['fix', msg('Fiches de vaisseaux : les cartes « Autres vaisseaux en concept » ne sont plus écrasées en bas de page.')],
      ['fix', msg('Guide des QV Breaker Stations : le danger « Zones froides » est traduit dans toutes les langues.')],
    ],
  },
  {
    id: '2026-11-12-citadle',
    date: '2026-11-12',
    title: msg('Citadle : le vaisseau du jour à deviner'),
    changes: [
      [
        'new',
        msg(
          'Citadle : chaque jour un vaisseau ou un véhicule à deviner, case par case (constructeur, rôle, taille, équipage, soute…), avec classement du jour et grille à partager.',
        ),
      ],
      ['better', msg('Citadle : un lien partagé affiche sa propre vignette avec le logo du jeu, et l’onglet prend son icône.')],
    ],
  },
  {
    id: '2026-11-12-wide-display',
    date: '2026-11-12',
    title: msg('Grand écran : fiches vaisseau, configurateur et fabrication sur trois colonnes'),
    changes: [
      [
        'new',
        msg(
          'Grand écran : la fiche vaisseau passe sur trois colonnes, avec l’alimentation juste à côté des armes et des composants, qui reste en vue pendant que tu les éteins.',
        ),
      ],
      ['new', msg('Grand écran : le configurateur met l’alimentation et le bilan côte à côte, et la fabrication place la liste de courses à côté de l’arbre.')],
      ['new', msg('Pied de page : « Largeur des pages » pour revenir à la largeur habituelle (Standard) ou garder l’affichage étendu.')],
      [
        'better',
        msg(
          'Fiche vaisseau sur grand écran : la photo s’affiche en large et le bloc d’actions se resserre au-dessus de la troisième colonne. Nouvelle image pour le Drake Corsair.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-12-ship-fit',
    date: '2026-11-12',
    title: msg('Fiche vaisseau : armement, composants et énergie côte à côte'),
    changes: [
      [
        'better',
        msg(
          'Fiche vaisseau : l’armement et les composants à gauche, l’alimentation à droite. Éteins une arme ou un composant et l’énergie suit, comme dans le configurateur.',
        ),
      ],
      ['better', msg('Fiche vaisseau : sous l’alimentation, la colonne de droite garde voyage, discrétion, assurance et fiche technique.')],
      ['better', msg('Fiche vaisseau : les composants prennent le même visuel que les armes, taille en gros, chiffres clés et bouton « Changer ».')],
      ['fix', msg('Fiche vaisseau : le halo des vignettes ne déborde plus sur tout le bloc d’armement.')],
      ['fix', msg('Changer une pièce, vue tableau : les lignes sont de nouveau alignées d’un bout à l’autre, nom, chiffres et boutons.')],
      [
        'better',
        msg('Configurateur : les mêmes cartes que la fiche vaisseau, armement puis composants, taille en gros, monture, bouton « Changer » et interrupteur.'),
      ],
      ['better', msg('Alimentation : des pips plus nets, et sous chaque colonne son icône et son nom pour la couper, sans cercle autour.')],
      [
        'better',
        msg(
          'Fiche vaisseau : l’ancien bloc « Modes de vol » disparaît. Vitesse, boost, accélération, freinage et signature EM de chaque mode passent dans l’alimentation, placée sous voyage et discrétion.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-11-ship-modules-hangar',
    date: '2026-11-11',
    title: msg('Modules de vaisseau : une page refaite, avec les vrais vaisseaux'),
    changes: [
      [
        'better',
        msg(
          'Modules de vaisseau : un hangar pour choisir le vaisseau, ses baies montrées sur sa vraie vue de dessus, un module à choisir par baie et un tableau clair de ce que fait et coûte chaque module.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-12-configurator-power',
    date: '2026-11-11',
    title: msg('Configurateur : socles, interrupteurs et énergie en colonnes'),
    changes: [
      ['new', msg('Configurateur : chaque arme montre son socle (cardan, tourelle, rack), chaque pièce ses pips, ses signatures et ses chiffres clés.')],
      ['new', msg('Configurateur : éteins une arme ou un composant pour voir le bilan et l’énergie du vaisseau sans lui.')],
      ['better', msg('Alimentation : une colonne par système comme sur l’écran d’énergie du jeu, qui suit les pièces choisies, le moteur quantique en NAV.')],
      ['new', msg('Configurateur : les pièces verrouillées par le jeu, le contrôleur de vol, le support de vie et le module de saut sont affichés.')],
      ['better', msg('Fiche vaisseau : socles des canons et des missiles, pips de chaque composant, et les pips par défaut en colonnes.')],
      [
        'new',
        msg(
          'Fiche vaisseau : un bloc « Armement et outils », une carte par emplacement avec sa taille en gros, sa monture (cardan, tourelle, rack, bras) et un bouton « Changer », une couleur pour les canons, les missiles, le minage et le salvage.',
        ),
      ],
      [
        'better',
        msg('Fiche vaisseau : la vue compacte devient la vue normale, plus aérée, avec un panneau d’actions plus clair. L’option « Ultra compact » disparaît.'),
      ],
    ],
  },
  {
    id: '2026-11-12-ship-compact-cards',
    date: '2026-11-11',
    title: msg('Fiches vaisseau : un mode compact mieux rangé'),
    changes: [
      [
        'better',
        msg(
          'Fiches vaisseau en « Ultra compact » : la photo et le nom tiennent sur une petite carte, les actions (configurer, flotte, comparer, vue 3D, photos, personnaliser) sur une carte à part, et les titres des blocs ont un peu plus d’air.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-12-armada-studio',
    date: '2026-11-11',
    title: msg('Amélioration de l’Armada'),
    changes: [
      [
        'better',
        msg(
          'Armada : atelier en plein écran, vaisseaux au choix (ta flotte ou n’importe lequel, concepts compris), huit angles de vue, peintures officielles, fonds au choix, halo réglable, export et partage.',
        ),
      ],
      ['fix', msg('Armada : posés, les vaisseaux à ailes repliables (Corsair, Clipper…) ont leur vraie taille au sol au lieu de leur envergure en vol.')],
    ],
  },
  {
    id: '2026-11-11-my-blueprints-tab',
    date: '2026-11-11',
    title: msg('Mes plans, directement dans la fabrication'),
    changes: [
      [
        'better',
        msg(
          'Fabrication : deux onglets, « Tous les plans » et « Mes plans ». Coche « Je l’ai ? » sur une carte et le plan passe dans « Mes plans », avec les mêmes filtres.',
        ),
      ],
      [
        'better',
        msg('Fabrication : l’import depuis le jeu s’ouvre d’un bouton, avec les étapes expliquées pas à pas et pourquoi certains plans peuvent manquer.'),
      ],
      ['fix', msg('Import des plans : choisir le dossier LIVE entier ne lit plus que les journaux du jeu, rien d’autre.')],
      [
        'fix',
        msg(
          'Import des plans : lit aussi d’autres traductions du jeu et les noms du mod StarStrings, et montre ce qu’il a vu dans tes journaux quand il ne trouve aucun plan.',
        ),
      ],
      [
        'better',
        msg('Import des plans : il dit quelle période tes journaux couvrent, pour savoir quels plans il ne peut plus retrouver et lesquels cocher à la main.'),
      ],
    ],
  },
  {
    id: '2026-11-10-my-blueprints',
    date: '2026-11-10',
    title: msg('Mes plans de fabrication'),
    changes: [
      [
        'new',
        msg(
          'Nouvelle page « Mes plans » : importe tes plans de fabrication depuis le journal du jeu (Game.log et dossier logbackups, lus dans ton navigateur) ou coche-les à la main, et vois ceux que tu as et ceux qui te manquent.',
        ),
      ],
      [
        'new',
        msg('Fabrication : les plans que tu possèdes sont marqués sur la liste, et un bouton « Je l’ai déjà » sur chaque fiche de plan les ajoute à ta liste.'),
      ],
      ['better', msg('Accueil : pendant un salon comme l’IAE, un seul bouton mène directement à la page de l’événement.')],
      [
        'fix',
        msg(
          'Mes plans : l’import lit aussi le jeu traduit en français, allemand ou italien, le fichier « Game » que Windows montre sans extension et le dossier logbackups déposé entier, et dit pourquoi quand il ne trouve rien (jeu ouvert, fichier sans plan).',
        ),
      ],
    ],
  },
  {
    id: '2026-11-10-ccu-table',
    date: '2026-11-10',
    title: msg('Tes upgrades CCU en tableau'),
    changes: [
      [
        'new',
        msg(
          'CCU : « Mes upgrades » s’affiche aussi en lignes, comme les autres listes : un tableau triable avec la valeur, le prix payé, le gain et le total, où tu changes l’état, le Warbond et le prix sans quitter la ligne.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-09-ccu-concepts',
    date: '2026-11-09',
    title: msg('Les concepts dans les CCU'),
    changes: [
      [
        'new',
        msg(
          'CCU : les vaisseaux en concept, comme l’Odyssey ou le Merchantman, se choisissent maintenant dans tes chaînes et tes upgrades, avec leur prix du store.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-09-iae-lineup',
    date: '2026-11-09',
    title: msg('IAE 2956 : la liste officielle des vaisseaux'),
    changes: [
      [
        'new',
        msg('Page de l’IAE 2956 : chaque jour du programme déplie la liste des vaisseaux et véhicules à essayer, d’après le calendrier officiel de RSI.'),
      ],
      [
        'better',
        msg(
          'IAE 2956 : le Galaxy est jouable dès le jour de RSI (13 et 14 novembre), et l’Aurora Mk II est offert à tous pour rejoindre New Babbage. Le Liberator, le Marauder et le Hyun ne sont pas dans la liste officielle.',
        ),
      ],
      ['better', msg('Fiche et modules du Galaxy : premier vol à l’IAE et sources RSI à jour.')],
    ],
  },
  {
    id: '2026-11-08-concept-sizes',
    date: '2026-11-08',
    title: msg('Tailles des vaisseaux en concept'),
    changes: [
      [
        'fix',
        msg(
          'Vaisseaux en concept : les dimensions du Galaxy (110 m), du Liberator, de l’Odyssey, du Nautilus, du Crucible, de l’Arrastra, des Hull D et E et de quelques autres suivent maintenant les chiffres annoncés, et non plus le modèle 3D.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-08-patch-notes-detail',
    date: '2026-11-08',
    title: msg('Le détail des patch notes'),
    changes: [
      ['better', msg('Patch notes : chaque version ouvre une fenêtre avec plus de détails et ses sous-versions (4.10.1, 4.10.2…), avec leur date de sortie.')],
    ],
  },
  {
    id: '2026-11-08-patch-notes',
    date: '2026-11-08',
    title: msg('Les patch notes du jeu'),
    changes: [
      [
        'new',
        msg(
          'Patch notes : une frise des grandes mises à jour du jeu, de l’alpha 2 à aujourd’hui, avec l’idée principale et la date de sortie en LIVE de chaque version.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-07-iae-2956',
    date: '2026-11-07',
    title: msg('Page de l’IAE 2956'),
    changes: [
      [
        'new',
        msg(
          'Événements : l’IAE 2956 a sa page, avec le programme des constructeurs jour par jour, les vaisseaux attendus, le Free Fly, l’histoire du salon et le contenu de la 4.10.3.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-07-wikelo-images',
    date: '2026-11-07',
    title: msg('Les images de Wikelo'),
    changes: [
      ['better', msg('Wikelo et ton inventaire Wikelo : les images s’éclairent comme sur les fiches des vaisseaux, à la couleur du métier du vaisseau gagné.')],
    ],
  },
  {
    id: '2026-11-03-concepts',
    date: '2026-11-03',
    title: msg('Les vaisseaux en concept'),
    changes: [
      [
        'new',
        msg(
          'Vaisseaux : 27 concepts pas encore jouables, comme le Merchantman ou l’Odyssey, ont leur fiche avec maquette 3D, images, prix et ce qu’ils pourront faire.',
        ),
      ],
      ['fix', msg('Fiches des vaisseaux en concept : les blocs ne sont plus collés les uns aux autres.')],
      ['fix', msg('Le haut des pages ne saute plus au chargement quand la bannière des nouveautés apparaît.')],
      ['fix', msg('Tableau de bord : l’interrupteur de page de démarrage garde ton choix, même avec un compte synchronisé.')],
      [
        'better',
        msg(
          'Plus rien ne s’ouvre tout seul par-dessus les pages : la visite guidée reste sur le bouton « ? », et l’installation de l’application passe en bas de page.',
        ),
      ],
    ],
  },
  {
    id: '2026-11-02-serveur',
    date: '2026-11-02',
    title: msg('Notre propre serveur'),
    changes: [['better', msg('Le site tourne désormais sur son propre serveur en Europe, avec tes données de compte. Il faudra te reconnecter une fois.')]],
  },
  {
    id: '2026-11-02-comparateur-salvage',
    date: '2026-11-02',
    title: msg('Comparateur de salvage'),
    changes: [
      [
        'better',
        msg(
          'Comparateur : les vaisseaux de salvage ont leur section « Salvage » (débit de grattage estimé, têtes, modules, matière récupérée) et leur usage « Salvage » pour le verdict, choisi d’office quand tu compares des Vulture, Fortune ou Salvation.',
        ),
      ],
      ['fix', msg('Ma flotte : le bouton « Voir mon Armada » reste affiché en mode Essentiel.')],
    ],
  },
  {
    id: '2026-10-28-plans-3d',
    date: '2026-10-28',
    title: msg('Plans 3D des lieux'),
    changes: [
      [
        'new',
        msg(
          'Armada : ta flotte à l’échelle, tous tes vaisseaux dessinés côte à côte, à la même échelle, sur un fond spatial, avec un bouton pour télécharger l’image.',
        ),
      ],
      [
        'new',
        msg(
          'Configurateur : un panneau « Alimentation » pour répartir les pips entre les systèmes (SCM ou NAV), éteindre un système et voir ce qu’il reste de libre.',
        ),
      ],
      [
        'better',
        msg(
          'Guide du blindage : ton arme est comparée à tous les vaisseaux d’un coup, classés du plus résistant au plus fragile, avec la marge au-dessus du seuil de déviation.',
        ),
      ],
      ['better', msg('Routes : « Ma flotte » apparaît en tête du choix du vaisseau, avec ses images, pour prendre la soute d’un de tes vaisseaux d’un clic.')],
      [
        'fix',
        msg(
          'Guide des émissions : le nombre de missiles armables dépend du vaisseau, la molette change de type de missile, et les missiles à signature demandent un ping avant de tirer (merci aux joueurs pour leurs retours).',
        ),
      ],
      ['new', msg('Tableau de bord : une carte « Mes upgrades CCU » avec ce qu’il te reste en réserve, ce que tu as payé et ce que tu gagnes.')],
      [
        'new',
        msg(
          'CCU : « Mes upgrades » liste tes upgrades un par un, sans objectif : départ et arrivée facultatifs, prix payé, ce que chacun te fait gagner et ce qu’il te reste en réserve. Les chaînes et les promos Warbond ont leurs propres onglets.',
        ),
      ],
      ['better', msg('Promotions et chaînes CCU : « Mon hangar RSI » copie le nom du vaisseau pour le coller dans la recherche de RSI (coche « All ships »).')],
      [
        'new',
        msg(
          'Fiches Area 18, Lorville et Orison : les plans en jeu en 3D, comme les zones contestées. Centre d’Area 18 et spatioport Riker Memorial, quartier L19 à Lorville, plateformes Brushwood, Hartmoore et Solanki à Orison : pièces, arrêts de métro et de tram, boutiques, lits médicaux.',
        ),
      ],
    ],
  },
  {
    id: '2026-10-28-minerais-vues',
    date: '2026-10-28',
    title: msg('Minerais : une vue « 3D » en plus du Compact'),
    changes: [['fix', msg('Minerais : la vue « Compact » retrouve ses toutes petites tuiles. Le tableau de colonnes en 3D a sa propre vue, « 3D ».')]],
  },
  {
    id: '2026-10-28-modules-vaisseaux',
    date: '2026-10-28',
    title: msg('Modules de vaisseau'),
    changes: [
      [
        'new',
        msg(
          'Nouvelle page « Modules de vaisseau » (menu Équipement) : Retaliator, Apollo et Aurora Mk II, avec un schéma du vaisseau vu de dessus, un choix de module par baie et ce que le vaisseau transporte au final.',
        ),
      ],
      ['new', msg('Les fiches du Retaliator, de l’Apollo et de l’Aurora Mk II ont une section « Modules » : ce que fait chaque module, et comment le monter.')],
      [
        'new',
        msg(
          'La page liste aussi les vaisseaux modulaires en boutique ou annoncés (Galaxy, Endeavor, Carrack, Caterpillar, Vanguard Warden, 600i, Redeemer), avec leur statut, leurs modules et leurs prix.',
        ),
      ],
      [
        'better',
        msg(
          'Chaque module indique son prix quand il est connu : inclus, payant en aUEC dans les boutiques du jeu ou en dollars dans la boutique RSI, ou prix inconnu.',
        ),
      ],
      [
        'better',
        msg('4.10.3 : les modules du Retaliator passent à 200 SCU de volume et ceux de l’Apollo à 180 SCU (d’après les notes de l’Evocati, à confirmer).'),
      ],
    ],
  },
  {
    id: '2026-10-28-tableau-promos-ccu',
    date: '2026-10-28',
    title: msg('Promos et chaînes CCU dans le tableau de bord'),
    changes: [
      [
        'new',
        msg(
          'Tableau de bord : deux nouveaux modules, « Promotions » (meilleures remises, nouveautés) et « Chaînes CCU » (tes chaînes avec la prochaine étape, les upgrades Warbond en vente).',
        ),
      ],
      [
        'better',
        msg(
          'Le message de bienvenue le dit clairement : tes données sont gardées sur cet appareil, et il faut un compte (Discord pour le moment) pour les retrouver partout.',
        ),
      ],
    ],
  },
  {
    id: '2026-10-28-minerais-3d',
    date: '2026-10-28',
    title: msg('Minerais en tableau 3D'),
    changes: [
      [
        'new',
        msg(
          'Minerais, vue « Compact » : un tableau de colonnes en 3D, une rangée par rareté, dont la hauteur suit le prix de vente, la résistance ou l’instabilité. Un clic sur une colonne ouvre le minerai.',
        ),
      ],
    ],
  },
  {
    id: '2026-10-27-chaines-ccu',
    date: '2026-10-27',
    title: msg('Chaînes CCU, Wikelo et promos refaits'),
    changes: [
      [
        'better',
        msg(
          'Chaînes CCU : une page à part, avec une frise de visuels, l’écart de valeur entre deux étapes, un « + » pour insérer un vaisseau et un mode « Pas à pas ».',
        ),
      ],
      ['new', msg('Inventaire Wikelo : une page à part dans le menu. « Ma flotte » ne garde que tes vaisseaux.')],
      ['better', msg('Favoris : la barre garde la page en cours visible et range le reste dans un bouton « +N ».')],
      ['better', msg('Promotions : des cartes avec la photo du vaisseau, la remise et le Warbond bien en évidence, des filtres et des tris.')],
    ],
  },
  {
    id: '2026-10-27-editions-teach',
    date: '2026-10-27',
    title: msg('Éditions spéciales du jeu'),
    changes: [
      [
        'new',
        msg('Les Teach’s Special (Vulture, MOLE, Starfarer, Nomad, Golem, Fortune) et le Gladius Dunlevy ont leur fiche, avec leur équipement de série.'),
      ],
    ],
  },
  {
    id: '2026-10-26-cargaison-choix',
    date: '2026-10-26',
    title: msg('Cargaison plus claire'),
    changes: [
      ['better', msg('Cargaison : ta flotte s’affiche en tête avec les images, un clic suffit pour changer de vaisseau.')],
      ['fix', msg('Cargaison : retirer une livraison ne déborde plus de la carte, et les boutons sont mieux rangés.')],
    ],
  },
  {
    id: '2026-10-26-ports',
    date: '2026-10-26',
    title: msg('Configurateur : les ports du jeu'),
    changes: [
      [
        'fix',
        msg(
          'Chaque emplacement propose ce que le jeu y accepte : plus de nacelle à roquettes dans un port à canons, et les tailles voisines que le port accepte sont proposées.',
        ),
      ],
      ['fix', msg('Les pièces verrouillées par le jeu (les boucliers de l’Idris…) ne sont plus échangeables, mais restent comptées dans le bilan.')],
      ['new', msg('Les pièces qu’aucune boutique ne vend sont proposées aussi, grisées en bas de la liste.')],
      ['better', msg('Le sélecteur de pièces est plus compact : plus de pièces à l’écran, et des chiffres alignés en colonnes pour comparer.')],
    ],
  },
  {
    id: '2026-10-26-testeurs',
    date: '2026-10-26',
    title: msg('Retours des premiers testeurs'),
    changes: [
      [
        'better',
        msg('Fiches composant, objet, plan de fabrication, minerai et marchandise : les liens vers les autres sites passent en discret, en bas de l’en-tête.'),
      ],
      ['better', msg('Fiche vaisseau : l’en-tête est réorganisé (qui il est, quoi faire, les prix), les sources et la version du jeu passent en discret.')],
      ['better', msg('Fiche vaisseau : la version du jeu et les liens vers les sources sont plus lisibles sur la photo.')],
      ['new', msg('Nouveautés : un bouton dans l’en-tête et une pastille tant que tu n’as pas lu la dernière version.')],
      ['new', msg('La version du jeu d’où viennent les chiffres est indiquée sur les fiches vaisseau et le comparateur.')],
      ['new', msg('Événements à venir : touche une tuile pour voir le détail et l’ajouter à ton calendrier.')],
      ['fix', msg('Contre-mesures : leurres et paillettes réels de chaque vaisseau, au lieu du nombre de lanceurs.')],
      ['fix', msg('Corsair et autres vaisseaux : le bon nombre de tourelles.')],
      ['better', msg('Le comparateur indique la taille des missiles installés.')],
      ['fix', msg('Les armes réservées à un vaisseau (répéteur GVSR du Vanguard, Axiom L-22 du Wolf…) ne sont plus proposées ailleurs.')],
      ['fix', msg('Jouer : Nyx propose tous ses points de départ (Levski, gateways, stations People’s Service).')],
    ],
  },
  {
    id: '2026-10-26-cargaison',
    date: '2026-10-26',
    title: msg('Cargaison et recherche'),
    changes: [
      ['new', msg('Gestionnaire de cargaison : livraisons, caisses et plan de chargement en 3D.')],
      ['better', msg('Cargaison : les vaisseaux de ta flotte passent en tête du sélecteur.')],
      ['fix', msg('Les grilles des soutes sont à leur place, dans le bon ordre et à la bonne taille.')],
      ['better', msg('Recherche : plus rapide dès l’ouverture.')],
    ],
  },
  {
    id: '2026-10-26-comptes',
    date: '2026-10-26',
    title: msg('Comptes Discord'),
    changes: [
      ['new', msg('Connexion avec Discord, facultative : flotte, CCU, Wikelo, préférences, minuteurs et minage se synchronisent tout seuls.')],
      ['new', msg('Mon compte : voir ce qui est gardé et le supprimer par catégorie.')],
      ['better', msg('Sans compte, tout reste enregistré dans ton navigateur comme avant.')],
      ['better', msg('Mentions légales, confidentialité et conditions complétées.')],
    ],
  },
  {
    id: '2026-10-25-flotte',
    date: '2026-10-25',
    title: msg('Flotte, comparateur et équipement'),
    changes: [
      ['new', msg('Comparateur : vue en tableau, avec ton choix gardé.')],
      ['new', msg('Fiche vaisseau : bouton « Configurer » au-dessus des composants.')],
      ['new', msg('Configurateur : le combat se découpe par type d’arme, avec le passage en « Personnalisé ».')],
      ['new', msg('Matériel de salvage : page dédiée, rayons tracteurs et modules proposés dans « Améliorer ».')],
      ['new', msg('Toutes les réputations : factions, rangs et paliers.')],
      ['better', msg('Minerais et marchandises : mode « Compact » en tuiles.')],
      ['better', msg('Ma flotte : on peut dire d’où vient chaque vaisseau (pledge, achat en jeu, Wikelo…).')],
    ],
  },
]

// the « new » marks compare this to what the browser has seen
export const LATEST = CHANGELOG[0]

const MFD_RELEASE_ID = /(citadelle-mfd|citadel-mfd|mfd-|case-panel|companion-|desktop-|telemetry-passphrase|telemetry-guide)/

export function mfdChangelog(): Release[] {
  return CHANGELOG.filter((r) => MFD_RELEASE_ID.test(r.id))
}

export function releaseVersion(title: string): string | null {
  const m = title.match(/(?:Citadel MFD|App de bureau)\s+(\d+\.\d+(?:\.\d+)?)/i)
  return m ? m[1] : null
}
