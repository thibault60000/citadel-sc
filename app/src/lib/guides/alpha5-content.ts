import { msg } from '@/i18n/runtime'

// alpha 5.0 text, kept apart from the page so it can be checked line by line. State: 5.0 LIVE since 18/12/2026
// (LIVE notes, PTU RC1 build 13459838), research of 19/12/2026, sources at the bottom. Each point names its source
// (studio notes, what PTU testers saw, the files, or a rumour)

export type Proof = 'official' | 'ptu' | 'datamine' | 'rumor'

export const PROOF: Record<Proof, { label: string; tone: 'green' | 'cyan' | 'violet' | 'amber'; hint: string }> = {
  official: { label: msg('Officiel'), tone: 'green', hint: 'Annoncé par le studio : notes de patch, Patch Watch, feuille de route, rapports mensuels.' },
  ptu: { label: msg('Testé au PTU'), tone: 'cyan', hint: 'Présent dans les builds de test : peut encore changer avant la sortie.' },
  datamine: { label: msg('Datamine'), tone: 'violet', hint: 'Trouvé dans les fichiers du jeu par la communauté : rien ne garantit que ça sortira tel quel.' },
  rumor: { label: msg('Rumeur'), tone: 'amber', hint: 'Bruit de couloir ou interprétation, parfois démenti : à prendre avec des pincettes.' },
}

export interface A5Point {
  text: string
  proof: Proof
}

interface A5Section {
  id: string
  // short label for the table of contents
  toc: string
  kicker: string
  title: string
  intro: string
  points: A5Point[]
  // a few big numbers drawn above the points
  figures?: { value: string; label: string }[]
}

export const TIMELINE: { date: string; label: string; proof: Proof }[] = [
  { date: '2026-10-30', label: 'Tech Preview Genesis n°4 chez les Evocati : poids de l’équipement, tourelles, Nyx I', proof: 'datamine' },
  { date: '2026-11-04', label: 'La feuille de route renomme la 4.11 en Alpha 5.0', proof: 'official' },
  { date: '2026-11-05', label: 'Premier build 5.0 chez les Evocati (test de 24 h)', proof: 'official' },
  { date: '2026-11-06', label: 'PTU vague 1 : Genesis, server meshing, Starchitect, tableaux de contrats', proof: 'official' },
  { date: '2026-11-18', label: 'PTU vague 3', proof: 'official' },
  { date: '2026-11-25', label: 'PTU ouvert à tous les backers, Patch Watch « New Horizons, New Opportunities »', proof: 'official' },
  { date: '2026-12-16', label: 'L’Origin M60 arrive sur le PTU', proof: 'official' },
  { date: '2026-12-17', label: 'Release Candidate sur le PTU (build 13459838)', proof: 'official' },
  { date: '2026-12-18', label: 'L’Alpha 5.0 passe en LIVE, persistance gardée', proof: 'official' },
  { date: '2026-12-22', label: 'Célébration officielle du lancement : bandes-annonces et annonces', proof: 'official' },
  { date: '2027-01-27', label: 'Alpha 5.1 avec Nyx II et Nyx III, même source', proof: 'datamine' },
]

export const SECTIONS: A5Section[] = [
  {
    id: 'genesis',
    toc: msg('Genesis'),
    kicker: msg('Planet Tech V5'),
    title: 'Genesis : la nouvelle technologie des planètes',
    intro:
      'Genesis réunit la cinquième génération de la technologie planétaire (Planet Tech V5), l’outil de lieux Starchitect, un gestionnaire de population et le découpage des planètes entre serveurs. Elle refait la façon dont le terrain, la flore, l’eau et la météo sont générés, et Nyx I est la première planète construite entièrement avec.',
    points: [
      {
        text: 'Biomes retravaillés de près comme de loin : flore plus serrée, couleurs proches et lointaines accordées, roches avec relief (parallax occlusion), couches géologiques visibles.',
        proof: 'official',
      },
      { text: 'Les arbres lointains plient au vent comme les modèles détaillés ; nouvelles herbes, roseaux, végétation basse plus haute.', proof: 'official' },
      { text: 'La lumière du ciel suit la couverture nuageuse réelle : plus clair sous un plafond épais, nuits couvertes moins noires.', proof: 'official' },
      {
        text: 'Pluie, foudre et écart de température jour-nuit dépendent aussi des nuages ; tonnerre audible jusqu’à 25 km, neige calée sur l’altitude.',
        proof: 'official',
      },
      { text: 'Simulation de l’eau mise à jour, reflets de l’océan et humidité des surfaces retravaillés.', proof: 'official' },
      {
        text: 'Plus de fissures ni de textures dépareillées entre deux morceaux de terrain : chaque cellule de sol est choisie à partir de sa position dans le monde.',
        proof: 'official',
      },
      {
        text: 'Moins de mémoire vidéo utilisée, tri des objets sur la carte graphique refait et shader de terrain allégé pour tenir la densité.',
        proof: 'official',
      },
      {
        text: 'Collisions des roues définies roche par roche : certains rochers et la végétation basse ne bloquent plus les véhicules ni les gravlev.',
        proof: 'official',
      },
    ],
  },
  {
    id: 'nyx',
    toc: msg('Nyx I'),
    kicker: msg('Système Nyx'),
    title: 'Nyx I, la première planète Genesis',
    intro:
      'Nyx I, une planète sans noyau terraformée par Genesis Terraforming, devient un monde colonisé : huit biomes, des centaines de colonies et d’avant-postes générés, des terraformeurs géants et une faune nouvelle.',
    figures: [
      { value: '8', label: msg('biomes et secteurs') },
      { value: '1 946', label: msg('lieux dans les fichiers') },
      { value: '190', label: msg('grappes de lieux') },
      { value: '300+', label: msg('contrats prévus') },
    ],
    points: [
      {
        text: 'Huit biomes : forêt, plage, prairie, désert, montagnes, alpin, marais et arctique, chacun avec son secteur nommé (Broken Divide, Keern Region, Averson Region, Fenwick Territories…). Les noms changent encore d’un build à l’autre.',
        proof: 'datamine',
      },
      { text: 'Terraformeurs gigantesques, de la taille d’une station en orbite basse, sans intérieur pour l’instant.', proof: 'datamine' },
      {
        text: 'Plantes à récolter : trois nouvelles, Gatala Fungi, Lumborb Pod et Pouchweed, plus Amioshi Plague, Bluemoon Fungus, Heart of the Woods, Pingala Seeds et Sunset Berries.',
        proof: 'official',
      },
      { text: 'Nouvelles roches à miner, créatures et ressources réparties par zone.', proof: 'official' },
      {
        text: 'Musique orchestrale propre à Nyx I, et le point de Lagrange de la planète déplacé pour qu’elle soit mieux éclairée depuis Delta Station.',
        proof: 'official',
      },
      { text: 'Cimetières de vaisseaux en orbite de Nyx I, utilisés par les missions.', proof: 'official' },
      { text: 'Un mémorial caché (gros rocher, bougies et plaques) recensé dans les lieux de la planète.', proof: 'datamine' },
      { text: 'Un cycle jour-nuit d’environ deux heures, d’après les testeurs.', proof: 'ptu' },
      { text: 'Nyx II et Nyx III suivront en Alpha 5.1.', proof: 'official' },
    ],
  },
  {
    id: 'starchitect',
    toc: msg('Starchitect'),
    kicker: msg('Lieux générés'),
    title: 'Starchitect : des colonies assemblées en tuiles',
    intro:
      'Starchitect est l’outil qui assemble les lieux de surface à partir de modules (dépôt, campement, bunker, habitation, logistique, surveillance, extraction, commandement). Il remplit Nyx I de colonies, d’avant-postes hostiles et de halls de guilde, chacun avec son butin et ses gardes.',
    points: [
      {
        text: 'Lieux recensés sur Nyx I : 430 points de mission, 207 campements, 206 sites de sondes, 167 impacts de météorites, 164 sites d’extraction, 152 grottes, 104 habitations, 84 caches de hors-la-loi…',
        proof: 'datamine',
      },
      { text: 'Défenses : plus de 1 000 tourelles, 713 miradors, 126 casemates et plus de 5 000 éléments de couverture.', proof: 'datamine' },
      {
        text: 'L’IA apparaît dans les bâtiments, sort de placards d’apparition, garde ses chargeurs dans son sac ; des civils peuplent les campements.',
        proof: 'official',
      },
      {
        text: 'Rebords escaladables sur presque tous les modules, échelles, monte-charges et points de livraison sur les plateformes de 120 m.',
        proof: 'official',
      },
      {
        text: 'Butin plus riche dans les salles verrouillées, caisses de réparation dans les halls de guilde et les locaux de maintenance, râteliers de snipers dans les miradors.',
        proof: 'official',
      },
      { text: 'Tours de surveillance alimentées : elles s’éclairent selon leur courant et peuvent être remises en marche par contrat.', proof: 'official' },
      { text: 'Nouveaux pôles d’extraction et colonies moyennes ; les lieux isolés s’affichent « Unoccupied Territory ».', proof: 'official' },
      {
        text: 'Annonces de faction dans les haut-parleurs, sons des tours et satellites, décollages et atterrissages audibles depuis l’extérieur selon la taille du vaisseau.',
        proof: 'official',
      },
      {
        text: 'Un contrôle aérien « d’arrière-plan » fera décoller et atterrir des vaisseaux PNJ (Gladius, Sabre, Avenger) sur les zones d’atterrissage.',
        proof: 'datamine',
      },
    ],
  },
  {
    id: 'guilds',
    toc: msg('Guildes et missions'),
    kicker: msg('Mission boards'),
    title: 'Halls de guilde et tableaux de contrats',
    intro:
      'C’est le grand changement de gameplay : les contrats ne tombent plus seulement dans le mobiGlas. Chaque grande colonie de Nyx I a son Guild Hall, avec les tableaux des guildes où l’on choisit son travail, autour d’une région plutôt qu’à l’autre bout du système.',
    points: [
      {
        text: 'Guild Contracts : le travail des entreprises liées aux guildes (mercenaires, transport interstellaire, chasseurs de primes…), pour choisir pour qui bâtir sa réputation. Chaque contrat affiche le rang et la guilde demandés, et reste verrouillé tant que tu ne les as pas.',
        proof: 'official',
      },
      { text: 'Personal Contracts : petits boulots des colons du coin (colis perdus, tâches proches), payés en crédits, sans réputation.', proof: 'official' },
      {
        text: 'Jeu « en étoile » : prendre plusieurs contrats au hall, les faire autour, à pied ou en véhicule comme le Dragonfly, puis revenir.',
        proof: 'official',
      },
      {
        text: 'Les 25 grandes colonies ont le même Guild Hall : les tableaux de Mercenary Guild, Interstellar Transport Guild, United Resource Workers et Academy of Science, et des lits médicaux où se soigner, sans y fixer sa résidence.',
        proof: 'datamine',
      },
      {
        text: 'L’offre dépend des lieux voisins : un contrat n’apparaît que si ce qu’il demande existe à proximité (deux lieux hostiles, un terminal, un point de dépôt…).',
        proof: 'official',
      },
      { text: 'Chaque contrat a une portée, avec icône et couleur : Local, Regional, Global ou Intra-System.', proof: 'official' },
      {
        text: 'Guildes et factions de Nyx I avec rangs et récompenses : Bounty Hunters Guild, Interstellar Transport Guild, Covalex, Hockrow, Ling, Cornerstone, Northrock, Eckhart, Rayari, Adagio, FTL, Red Wind.',
        proof: 'official',
      },
      { text: 'Pour certains contrats, la réputation de guilde s’ajoute à celle de la faction qui t’emploie.', proof: 'official' },
      {
        text: 'Guild Contracts débloqués dans l’ordre (la Transport Guild demande d’abord sa mission d’introduction) ; pages de réputation des guildes dans le mobiGlas.',
        proof: 'official',
      },
      { text: 'Réputation de guilde étendue à 50 rangs : seuls les premiers ont un nom, d’Applicant à Head Contractor.', proof: 'datamine' },
      {
        text: 'Missions FPS de maintenance : télécharger des diagnostics, remplacer des fusibles d’antenne ou d’arroseurs, poser des batteries sur des extracteurs.',
        proof: 'datamine',
      },
      {
        text: 'Certaines missions de guilde donnent des plans de fabrication (armes, chargeurs, lunettes, gadgets de minage, pièces d’armure).',
        proof: 'datamine',
      },
      {
        text: 'Carte stellaire : route vers le point de saut quantique le plus proche d’une mission, nouvelles icônes de suivi, option pour n’afficher que les contrats suivis.',
        proof: 'official',
      },
    ],
  },
  {
    id: 'meshing',
    toc: msg('Server meshing'),
    kicker: msg('Technique'),
    title: 'Server meshing à l’intérieur d’une planète',
    intro:
      'Jusqu’ici, une planète entière dépendait d’un seul serveur. La 5.0 découpe le monde plus finement : plusieurs serveurs peuvent se partager la surface d’une même planète, ce qui permet d’y mettre autant de lieux et de joueurs. Nyx I est la première planète découpée ainsi.',
    points: [
      {
        text: 'QDSM (Quasi-Dynamic Server Meshing) : les algorithmes qui répartissent les instances du Siège d’Orison depuis la 4.10, appliqués aux grappes de lieux de Nyx I.',
        proof: 'official',
      },
      {
        text: 'Partitionnement spatial refait (streaming, réplication réseau, simulation) pour l’échelle d’une planète ; planètes et lunes identifiées par leurs propres données.',
        proof: 'official',
      },
      { text: 'Jusqu’à 256 entités de lieu déclarées, chargement des territoires plus robuste, suppressions d’entités envoyées par lots.', proof: 'official' },
      { text: 'Hangars persistants passés à la nouvelle technologie d’instances.', proof: 'official' },
      { text: 'Persistance longue durée gardée au passage en LIVE : objets, vaisseaux et aUEC conservés depuis la 4.10.3.', proof: 'official' },
    ],
  },
  {
    id: 'combat',
    toc: msg('Combat'),
    kicker: msg('Équilibrage'),
    title: 'Combat de véhicules, équipement et inventaire',
    intro:
      'La 5.0 rééquilibre le temps qu’il faut pour détruire un vaisseau (TTK) et revoit le poids de ce que tu portes. Les petits combats vont plus vite, les gros vaisseaux tiennent bien plus longtemps.',
    points: [
      {
        text: 'Passe d’équilibrage du combat de véhicules : blindage de tous les vaisseaux aligné sur le nouvel équilibre, état visible sur l’écran d’ingénierie.',
        proof: 'official',
      },
      {
        text: 'Armes : environ 145 % de dégâts en plus pour l’énergie, 116 % pour le balistique, 145 % pour les missiles et torpilles, dont les points de vie doublent.',
        proof: 'official',
      },
      {
        text: 'Blindage : 8 % de moins sur les chasseurs légers, 21 à 130 % de plus sur les coques moyennes, 4 fois plus sur les lourdes, 11,5 fois sur les grandes et 34,5 fois sur les plus grandes. Tourelles de vaisseau 3,9 fois plus résistantes.',
        proof: 'official',
      },
      {
        text: 'Boucliers : tailles 1 et 2 plus rapides à se recharger, tailles 3 et 4 plus gros mais souvent plus lents. Ils absorbent jusqu’à 80 % du balistique, et l’attente avant recharge s’allonge de 40 à 50 %.',
        proof: 'official',
      },
      {
        text: 'Nouvelle interface de verrouillage des missiles : cône au centre de l’écran, quatre états (repos, acquisition, verrouillé, résolu), indicateur de portée, couleurs du constructeur.',
        proof: 'official',
      },
      {
        text: 'Poids de l’équipement : on ralentit moins par kilo (71 % de vitesse à 80 kg au lieu de 50 %), jusqu’à 25 % à 200 kg. L’armure Outback devient moyenne.',
        proof: 'datamine',
      },
      {
        text: 'Inventaire : le volume d’un objet dépend de sa catégorie. Une armure complète tient dans un sac à dos, les vêtements dans une poche, les chargeurs sont rangés par type d’arme.',
        proof: 'official',
      },
      { text: 'Tourelles de sol IA plus dangereuses : elles visent bien plus bas et frappent plus fort.', proof: 'datamine' },
      {
        text: 'Nouvelles armes Kastak Arms : le pistolet Hellion et la mitrailleuse légère Verdict, avec plusieurs variantes ; et le fusil laser ASD Model-K2. Elles se trouvent dans le monde, leurs batteries en boutique.',
        proof: 'official',
      },
      { text: 'Nouvelle armure Monolith.', proof: 'official' },
      {
        text: 'Refonte du butin (Loot Refresh) et tenues de factions mises à jour : Moraine, First Legion, Claw Salamanders, Shattered Blade, People’s Alliance, Covalex, Rayari, Shubin.',
        proof: 'official',
      },
      { text: 'Racks de bombes S3 et S10, et réparation, ravitaillement et réarmement du Liberator ouverts à tous ses pads et hangars.', proof: 'official' },
      { text: 'Puissance minimale des composants relevée à 20 %.', proof: 'official' },
    ],
  },
  {
    id: 'vehicles',
    toc: msg('Véhicules et vie à bord'),
    kicker: msg('Au quotidien'),
    title: 'Véhicules au sol, cargo, VR et chat vocal',
    intro: 'Moins spectaculaire, mais tu le sentiras dès la première session : conduite, monte-charges, interface de minage et confort.',
    points: [
      {
        text: 'Conduite revue sur presque tous les véhicules à roues (sauf le MULE) : suspension, amortissement, moins de glisse à l’accélération ; les gros à l’aise en plaine, les petits comme le Nox en forêt et dans les marais.',
        proof: 'official',
      },
      {
        text: 'Monte-charges : erreur détaillée pour chaque objet refusé (contrebande, restriction de mission…), progression objet par objet, marqueur vers la borne la plus proche à l’arrivée.',
        proof: 'official',
      },
      {
        text: 'Interface de minage : résistance et instabilité affichées avec les modules avant même d’allumer le laser, et indication des roches extractibles directement.',
        proof: 'datamine',
      },
      {
        text: 'RSI Galaxy : ascenseur du module cargo +50 % de capacité, tourelles qui convergent, terminal d’ingénierie sur la passerelle, emplacements de bornes d’arcade.',
        proof: 'datamine',
      },
      {
        text: 'Mode cinéma VR : une vraie salle virtuelle avec écran incurvé, plusieurs décors, et roues d’accès rapide en 3D sélectionnées au regard.',
        proof: 'official',
      },
      {
        text: 'Chat vocal plus fiable : la fin des phrases n’est plus coupée, la voix d’un équipier ne se répète plus des minutes plus tard.',
        proof: 'official',
      },
      { text: 'Nouvel écran de chargement façon gazette.', proof: 'ptu' },
      { text: 'Emplacements de décoration (bureau, étagère, sol) pour de futurs objets à poser.', proof: 'datamine' },
    ],
  },
  {
    id: 'fauna',
    toc: msg('Sand Apex Valakkar'),
    kicker: msg('Faune'),
    title: 'Le « Sand » Apex Valakkar',
    intro:
      'Un ver géant des sables qui chasse les vaisseaux et les véhicules. Le studio n’en a pas encore parlé : tout vient des fichiers du PTU, où ses attaques sont détaillées.',
    points: [
      {
        text: 'Rayon d’énergie tiré de la gueule : tirs simples de plus en plus chargés, rafales de 4 ou 6, ou faisceau continu qui balaie un cône.',
        proof: 'datamine',
      },
      { text: 'Obus de flak qui éclatent en vol, annoncés par un signal sonore croissant, et laissent un nuage persistant.', proof: 'datamine' },
      {
        text: 'Impulsion électromagnétique après une charge d’environ 11 s (interruptible) qui coupe les systèmes des vaisseaux et véhicules proches.',
        proof: 'datamine',
      },
      { text: 'Il s’enfouit pour devenir intouchable, replonge quand on touche un point faible et surgit en embuscade.', proof: 'datamine' },
      {
        text: 'À sa mort, il laisse des roches de Carinite pure à extraire, et ses crocs servent à fabriquer un métamatériau de Wikelo. Ce butin risque encore de changer.',
        proof: 'datamine',
      },
    ],
  },
  {
    id: 'wikelo',
    toc: msg('Wikelo'),
    kicker: msg('Échanges'),
    title: 'Wikelo, nouveaux vaisseaux spéciaux',
    intro: 'Le marchand Banu propose une nouvelle série de vaisseaux modifiés, à échanger contre des métamatériaux fabriqués avec des ressources de Nyx I.',
    points: [
      {
        text: 'Variantes spéciales avec composants dédiés : Pitbull « Sneak », Ironclad « Work », Ironclad Assault « War », Tiburon « War », Starlite « Work ».',
        proof: 'datamine',
      },
      {
        text: 'Six nouveaux métamatériaux ; leurs recettes demandent notamment du Savrilium, du Widow, de la Pouchweed, de la Carinite pure et des crocs d’Apex Valakkar.',
        proof: 'datamine',
      },
      { text: 'Recettes et quêtes remaniées à chaque build de test (la quête du M80 a été ajoutée puis retirée).', proof: 'datamine' },
      {
        text: 'Réputation gagnée revue dans la dernière version de test : 500 pour les Ironclad « Work Harder » et « Fight Better » et le Tiburon « You want? », 100 pour le Clipper « Fight Now », 30 pour le Starlite « Shine Brighter », 20 pour le Pitbull « No Bark ».',
        proof: 'datamine',
      },
      { text: 'Nouveaux contrats de vaisseaux chez Wikelo.', proof: 'official' },
    ],
  },
  {
    id: 'ships',
    toc: msg('Nouveaux vaisseaux'),
    kicker: msg('Hangar'),
    title: 'Cinq nouveaux vaisseaux et véhicules',
    intro: 'Les notes de la sortie en LIVE ajoutent un chasseur et quatre véhicules au sol, dont deux ateliers de fabrication mobiles.',
    points: [
      {
        text: 'Origin M60 : intercepteur léger venu de Squadron 42, 4 canons de taille 2, 4 missiles, boost à 550 m/s et blindage résistant à la distorsion.',
        proof: 'official',
      },
      { text: 'MISC Raptor : véhicule de nettoyage à brosses industrielles, avec un conteneur à déchets.', proof: 'official' },
      { text: 'MISC Pelican : petit camion de fret léger (environ 2 SCU), qui se gagne aussi en mission chez Teach’s Ship Shop.', proof: 'official' },
      { text: 'Greycat MFC : atelier de fabrication mobile sur le châssis des MTC et MDC, pour fabriquer et réparer sur le terrain.', proof: 'official' },
      {
        text: 'Anvil HM6 Auxilia : camion blindé avec un lit médical T2 et un poste de fabrication ; Spartan, Ballista et Centurion prennent le nom HM6.',
        proof: 'official',
      },
    ],
  },
  {
    id: 'rumors',
    toc: msg('Rumeurs'),
    kicker: msg('À vérifier'),
    title: 'Rumeurs et démentis',
    intro: 'Ce qui a fait parler pendant les tests, et ce qu’il en est réellement.',
    points: [
      {
        text: 'Avantages d’abonnement dans les fichiers (bonus de réputation de 10 à 15 %, réclamations de vaisseaux moins chères et plus rapides) : le studio dit ne pas prévoir de les introduire, et les valeurs ont été remises à zéro dans le build suivant.',
        proof: 'rumor',
      },
      {
        text: 'Dates de sortie : la balise d’écran de chargement visait le 15 décembre, la 5.0 est sortie le 18. Celle de la 5.1 (27 janvier) reste un indice, pas une annonce.',
        proof: 'datamine',
      },
      {
        text: 'L’équilibrage du TTK, d’abord « pas prévu pour la 5.0 », est finalement confirmé : la feuille de route l’a passé en « Committed » le 18 novembre.',
        proof: 'official',
      },
      { text: 'Pas de remise à zéro (wipe) : la persistance à long terme est gardée, avec 20 000 aUEC au départ.', proof: 'official' },
      {
        text: 'La récupération d’objets avec l’équipement des vaisseaux (Item Recovery), un temps annoncée, ne fait plus partie de la 5.0.',
        proof: 'official',
      },
      { text: 'Anvil Auxilia et Greycat MFC, retirés du salon IAE faute de date, sont finalement arrivés avec la 5.0.', proof: 'official' },
      {
        text: 'Dans la dernière version de test, de nombreuses missions de mercenaires (escortes, sabotages, primes vérifiées au sol) étaient coupées : à vérifier en LIVE.',
        proof: 'datamine',
      },
    ],
  },
]

// counts of Nyx I locations in the files of build 13248297 (21/11), drawn as bars
export const NYX_SITES: [string, number][] = [
  [msg('Points de mission'), 430],
  [msg('Campements'), 207],
  [msg('Sites de sondes'), 206],
  [msg('Impacts de météorites'), 167],
  [msg('Sites d’extraction'), 164],
  [msg('Grottes'), 152],
  [msg('Habitations'), 104],
  [msg('Caches de hors-la-loi'), 84],
  [msg('Postes de sécurité'), 77],
  [msg('Sites de surveillance'), 76],
  [msg('Sites scientifiques'), 64],
  [msg('Sites agricoles'), 57],
  [msg('Chantiers'), 54],
  [msg('Complexes'), 35],
  [msg('Communications'), 29],
  [msg('Sites logistiques'), 29],
  [msg('Fermes hydroponiques'), 10],
  [msg('Mémorial'), 1],
]

export const SOURCES: { label: string; href?: string; note: string }[] = [
  {
    label: 'Notes de patch de la 5.0',
    href: 'https://robertsspaceindustries.com/spectrum/community/SC/forum/190048',
    note: 'du build Evocati 13119881 aux notes de la sortie en LIVE du 18 décembre',
  },
  { label: 'Patch Watch Alpha 5.0', href: 'https://robertsspaceindustries.com/comm-link', note: 'New Horizons, New Opportunities, 25 novembre 2026' },
  {
    label: 'Feuille de route',
    href: 'https://robertsspaceindustries.com/roadmap/release-view',
    note: 'Roadmap Roundup des 4 et 18 novembre, rapport mensuel d’octobre',
  },
  { label: 'Cavalera', href: 'https://cavalera.news', note: 'résumés quotidiens des datamines, en français' },
  { label: 'SCF', note: 'communauté francophone, relais des datamines du PTU' },
  { label: 'Wiki communautaire', href: 'https://starcitizen.tools', note: 'pages Nyx et Update 5.0' },
]
