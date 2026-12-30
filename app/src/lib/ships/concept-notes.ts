import { msg } from '@/i18n/runtime'
import { RELEASED_NOTES } from './concept-notes-released'

export interface ConceptNote {
  // the game's name when FleetYards spells it otherwise (RAPTOR), never translated
  name?: string
  // game career (Combat, Ground…) when FleetYards gives no classification
  career?: string
  // a few words
  role: string
  // one sentence
  summary: string
  canDo: string[]
  // year it went on sale
  since: number
  // sources disagree on its cargo, so none is shown
  noCargo?: boolean
  // game systems it needs that are not in the game yet
  waitsFor?: string
  // latest sourced news on its development; date is a month (2026-11)
  news?: { date: string; text: string }
  sources: string[]
  // flown in the game but not yet in the site's game data; its page shows the announced
  // figures until the game's own arrive
  released?: { patch: string; date: string }
}

export const NOTES: Record<string, ConceptNote> = {
  ...RELEASED_NOTES,
  rsi_arrastra: {
    role: msg('Plateforme de minage'),
    summary: msg('Plateforme de minage de RSI qui extrait, raffine et transporte le minerai à bord, avec 2 à 5 membres d’équipage.'),
    since: 2023,
    canDo: [
      msg('Miner à distance : les opérateurs commandent les têtes laser depuis le cockpit, et une tourelle de minage passe du dessus au dessous de la coque.'),
      msg('Raffiner sur place avec 2 réacteurs, donc 2 ordres en parallèle, chacun plus gros que sur l’Expanse.'),
      msg('Raffiner du quantanium, sans pouvoir le renvoyer dans ses propres réservoirs.'),
      msg('Embarquer 2 ROC-DS ou 2 véhicules du gabarit de l’Ursa dans son garage.'),
      msg('Se défendre avec 7 tourelles de taille 3 (4 quadruples, 3 à distance).'),
    ],
    sources: ['https://starcitizen.tools/Arrastra', 'https://robertsspaceindustries.com/ship-matrix/index'],
  },
  anvl_crucible: {
    role: msg('Réparation'),
    summary: msg('Vaisseau de réparation d’Anvil, atelier mobile doté d’une passerelle rotative et d’une baie de réparation détachable.'),
    since: 2015,
    canDo: [
      msg('Remettre en état un Hornet lourdement endommagé en 3 à 4 minutes.'),
      msg(
        'Enfermer un petit vaisseau dans sa baie pressurisée, le verrouiller et lui faire passer un point de saut, avec réparation possible pendant le trajet.',
      ),
      msg('Réparer les plus gros vaisseaux à l’arrêt, avec 6 bras de réparation (2 de taille 4, 4 de taille 2) et des drones.'),
      msg('Décrocher la baie pour gagner en vitesse et en manœuvrabilité, puis la récupérer.'),
      msg('Être piloté et opéré par une seule personne en faisant pivoter la passerelle.'),
    ],
    news: {
      date: '2026-05',
      text: msg('Selon StarShipDealers (non officiel), le concept est en refonte pour l’aligner sur les services de hangar, avec une sortie plutôt en 2027.'),
    },
    sources: [
      'https://starcitizen.tools/Crucible',
      'https://robertsspaceindustries.com/comm-link/transmission/15066-Wandering-Workshop-The-Anvil-Crucible',
      'https://www.starshipdealers.com/blog/star-citizen-ships-coming-2026/',
    ],
  },
  crus_e1_spirit: {
    role: msg('Transport de passagers'),
    summary: msg('Transport de passagers VIP de taille moyenne de Crusader, variante de la gamme Spirit.'),
    since: 2022,
    // the ship matrix says 64 SCU, the wiki none
    noCargo: true,
    canDo: [
      msg('Accueillir jusqu’à 6 VIP dans des compartiments privés à vue panoramique, avec sanitaires.'),
      msg('Évacuer passagers et équipage grâce à un radeau de secours.'),
      msg('Loger l’équipage juste derrière le cockpit : kitchenette, 2 lits, râtelier d’armes et 2 casiers de combinaison.'),
      msg('Stocker les bagages dans un compartiment dédié, séparé d’une seconde zone de rangement.'),
      msg('Se défendre avec 4 canons de taille 3, une tourelle arrière à distance à 2 canons de taille 2 et 4 missiles de taille 3.'),
    ],
    news: { date: '2022-12', text: msg('Passage en production confirmé dans le rapport mensuel de fin 2022, d’après le wiki. Rien de plus récent.') },
    sources: ['https://starcitizen.tools/E1_Spirit', 'https://robertsspaceindustries.com/ship-matrix/index'],
  },
  misc_endeavor: {
    role: msg('Recherche scientifique'),
    summary: msg('Plateforme de recherche modulaire de MISC, adaptable à la science, à la médecine ou à l’agriculture.'),
    since: 2015,
    canDo: [
      msg('Recevoir jusqu’à 6 modules sur une grille de 3 × 2 emplacements.'),
      msg(
        'Servir d’hôpital (configuration Hope) : baie médicale 2 × 2 avec blocs opératoires et salles de réveil, plus baie d’atterrissage pour plusieurs Cutlass Red.',
      ),
      msg('Embarquer un télescope (2 × 1, un seul par vaisseau) utile à la navigation et à la découverte de points de saut.'),
      msg('Cultiver avec des biodômes (4 au maximum) ou pousser des composants avec le module Supercollider.'),
      msg('Détacher la cabine avant, qui vole seule sans moteur de saut, pendant que l’atelier reste en orbite comme laboratoire.'),
    ],
    news: { date: '2024-05', text: msg('Dans Inside SC, le directeur des véhicules le cite parmi les vaisseaux les plus demandés, sans donner de date.') },
    sources: ['https://starcitizen.tools/Endeavor', 'https://robertsspaceindustries.com/comm-link/transmission/14972-Research-Unbound-The-MISC-Endeavor'],
  },
  misc_expanse: {
    role: msg('Raffinerie volante'),
    summary: msg('Raffinerie volante de MISC pour un seul pilote, conçue pour travailler avec les vaisseaux de minage et de fret.'),
    since: 2022,
    canDo: [
      msg('Lancer plusieurs raffinages en parallèle sur 6 réacteurs, avec des procédés ou des matériaux différents.'),
      msg('Récupérer les modules de minerai largués par d’autres vaisseaux sur 8 emplacements, plus 8 compressés au-dessus (64 SCU).'),
      msg('Charger le brut et distribuer le raffiné avec des rayons tracteurs intégrés.'),
      msg('Se défendre avec 2 armes de taille 1 commandées par le pilote.'),
    ],
    waitsFor: msg('Le raffinage à bord des vaisseaux, qui n’existe qu’en station aujourd’hui (selon StarShipDealers, non officiel).'),
    news: { date: '2026-05', text: msg('Selon StarShipDealers (non officiel), une sortie en 2026 est peu probable.') },
    sources: ['https://starcitizen.tools/Expanse', 'https://www.starshipdealers.com/blog/star-citizen-ships-coming-2026/'],
  },
  orig_g12: {
    role: msg('Rover de tourisme'),
    summary: msg('Rover de tourisme d’Origin, à quatre roues motrices et léger, version polyvalente de la gamme G12.'),
    since: 2020,
    canDo: [
      msg('Transporter 2 SCU sous l’arrière et ranger des armes dans le cockpit.'),
      msg('Couvrir 360° avec une tourelle de toit à 2 répéteurs de taille 1, en plus de répéteurs laser frontaux de taille 1.'),
      msg('Rouler plus vite qu’un Ursa, plus près du Cyclone (50 m/s selon le wiki), mais avec moins de résistance.'),
      msg('Changer de pneus selon le terrain, sur un système à quatre roues motrices.'),
      msg('Aller partout où passe un Ursa à bord des vaisseaux ; il est fourni avec le 600i Explorer.'),
    ],
    news: {
      date: '2025-08',
      text: msg('Dans SC Live : la gamme a souvent été planifiée puis repoussée, un créneau 2026 a été retiré, mais l’équipe veut la terminer.'),
    },
    sources: ['https://starcitizen.tools/G12', 'https://robertsspaceindustries.com/comm-link/transmission/17604-Origin-G12'],
  },
  orig_g12a: {
    role: msg('Rover de combat'),
    summary: msg('Variante de combat du rover G12 d’Origin, blindée et armée de missiles.'),
    since: 2020,
    canDo: [
      msg('Tirer 8 missiles de taille 2 depuis un lanceur intégré, qui ne peut pas être remplacé par une tourelle.'),
      msg('Viser tout ce qui se sélectionne, véhicules au sol compris.'),
      msg('Se protéger avec un châssis renforcé et des contre-mesures.'),
      msg('Rouler sur terrain difficile avec des roues Altimari XH01 conçues pour le combat (45 m/s selon le wiki).'),
    ],
    news: {
      date: '2025-08',
      text: msg('Dans SC Live : la gamme a souvent été planifiée puis repoussée, un créneau 2026 a été retiré, mais l’équipe veut la terminer.'),
    },
    sources: ['https://starcitizen.tools/G12a', 'https://robertsspaceindustries.com/comm-link/transmission/17604-Origin-G12'],
  },
  orig_g12r: {
    role: msg('Rover de course'),
    summary: msg('Variante de course du rover G12 d’Origin, allégée et sans blindage.'),
    since: 2020,
    canDo: [
      msg('Couper temporairement les véhicules adverses avec une impulsion EMP intégrée, en course comme pour fuir.'),
      msg('Gagner en vitesse grâce à un châssis très léger et un blindage réduit.'),
      msg('Tenir la route avec des roues Altimari Supra légères.'),
    ],
    news: {
      date: '2025-08',
      text: msg('Dans SC Live : la gamme a souvent été planifiée puis repoussée, un créneau 2026 a été retiré, mais l’équipe veut la terminer.'),
    },
    sources: ['https://starcitizen.tools/G12r', 'https://robertsspaceindustries.com/comm-link/transmission/17604-Origin-G12'],
  },
  crus_genesis: {
    role: msg('Transport de passagers'),
    summary: msg('Long-courrier de passagers de Crusader à intérieur modulaire, aussi appelé Genesis Starliner.'),
    since: 2015,
    canDo: [
      msg('Transporter 40 passagers et 8 membres d’équipage dans sa configuration la plus courante.'),
      msg('Adapter ses compartiments : luxe, milieu de gamme ou version essentielle pour plus de passagers, aménagement privé en cabines.'),
      msg('Recevoir des aménagements pour le fret, ou pour stocker et réparer de petits vaisseaux de course comme le M50.'),
      msg('Se défendre avec une paire de tourelles à distance (annonce de 2015).'),
    ],
    news: { date: '2026-11', text: msg('Le ship matrix officiel le dit en attente de ressources pour commencer la modélisation.') },
    sources: [
      'https://starcitizen.tools/Genesis_Starliner',
      'https://robertsspaceindustries.com/comm-link/transmission/14801-Introducing-The-Genesis-Starliner',
      'https://robertsspaceindustries.com/ship-matrix/index',
    ],
  },
  misc_hull_d: {
    role: msg('Cargo lourd'),
    summary: msg('Cargo lourd de MISC de taille capitale, bâti autour d’une épine centrale pour conteneurs.'),
    since: 2015,
    canDo: [
      msg('Emporter 216 conteneurs de 32 SCU, le plus petit format accepté (6 912 SCU).'),
      msg('Charger et décharger avec plusieurs rayons tracteurs télécommandés.'),
      msg('Enchaîner plusieurs sauts avant de refaire le plein, et se ravitailler en vol auprès d’un Starfarer.'),
      msg('Voler en solo depuis le siège du capitaine, ou loger 5 personnes avec lits, sanitaires et réfectoire.'),
      msg('Se défendre avec 4 tourelles à distance à 2 armes (1 de taille 4, 3 de taille 3) et des missiles.'),
    ],
    news: { date: '2025-11', text: msg('Dans SC Live : capacité revue à la baisse, de 20 736 à 6 912 SCU, pour que le chargement reste jouable.') },
    sources: ['https://starcitizen.tools/Hull_D', 'https://robertsspaceindustries.com/comm-link/transmission/14661-A-Hull-For-Every-Job-The-MISC-Hull-Series'],
  },
  misc_hull_e: {
    role: msg('Cargo lourd'),
    summary: msg('Plus grand cargo spécialisé de MISC, de taille capitale, destiné au transport de masse.'),
    since: 2015,
    canDo: [
      msg('Emporter 384 conteneurs de 32 SCU, le plus petit format accepté (12 288 SCU).'),
      msg('Charger et décharger avec plusieurs rayons tracteurs télécommandés.'),
      msg('Voler en solo depuis le siège du capitaine, ou loger 5 personnes avec lits, sanitaires et réfectoire.'),
      msg('Se défendre avec 4 tourelles à distance à 2 armes (3 de taille 3, 1 de taille 5) et des missiles.'),
    ],
    news: { date: '2025-11', text: msg('Dans SC Live : capacité revue à la baisse, de 98 304 à 12 288 SCU, pour que le chargement reste jouable.') },
    sources: ['https://starcitizen.tools/Hull_E', 'https://robertsspaceindustries.com/comm-link/transmission/14661-A-Hull-For-Every-Job-The-MISC-Hull-Series'],
  },
  aegs_javelin: {
    role: msg('Destroyer'),
    summary: msg('Destroyer modulaire d’Aegis utilisé par la marine de l’UEE, vendu aux civils en surplus militaire, sur 5 ponts.'),
    since: 2014,
    canDo: [
      msg('Changer de rôle avec 6 salles modulaires interchangeables, de combat ou civiles (science, cartographie).'),
      msg('Déployer depuis son hangar principal un Redeemer et une équipe de marines pour l’abordage ; d’autres vaisseaux peuvent y être rangés.'),
      msg('Soigner et détenir à bord grâce à une baie médicale et une prison ; capsules de secours de 5 places.'),
    ],
    waitsFor: msg('La sortie de Squadron 42 : la livraison aux propriétaires est annoncée après celle-ci.'),
    news: {
      date: '2023-10',
      text: msg(
        'À la CitizenCon : livraison aux propriétaires après la sortie de Squadron 42. Le ship matrix officiel le laisse en concept, et ses chiffres dans les fichiers du jeu restent provisoires.',
      ),
    },
    sources: [
      'https://starcitizen.tools/Javelin',
      'https://robertsspaceindustries.com/comm-link/transmission/14335-Introducing-The-Javelin-Destroyer',
      'https://robertsspaceindustries.com/ship-matrix/index',
    ],
  },
  drak_kraken: {
    role: msg('Porte-vaisseaux léger'),
    summary: msg('Porte-vaisseaux léger de Drake, de taille capitale, conçu comme base mobile pour une flotte.'),
    since: 2018,
    canDo: [
      msg('Accueillir des vaisseaux sur 6 plateformes : 4 pour petits chasseurs et 2 supérieures pour vaisseaux moyens.'),
      msg('Ranger vaisseaux, cargaison ou fournitures dans 2 hangars internes, plus une baie arrière pour Dragonfly et petits véhicules.'),
      msg('Ravitailler, réarmer et réparer les appareils posés, en puisant dans ses propres réserves.'),
      msg('Se défendre avec 5 tourelles habitées et 4 à distance : 1 de taille 8, 4 de taille 6, 4 de taille 5.'),
      msg('Soigner l’équipage dans une petite installation médicale.'),
    ],
    news: {
      date: '2026-12',
      text: msg('Dans la lettre de fin d’année du studio : le Kraken doit devenir pilotable à la DefenseCon 2027.'),
    },
    sources: [
      'https://starcitizen.tools/Kraken',
      'https://robertsspaceindustries.com/comm-link/transmission/16772-Release-The-Kraken',
      'https://robertsspaceindustries.com/comm-link/transmission/21505-Letter-From-The-Chairman',
      'https://robertsspaceindustries.com/comm-link/transmission/21373-Star-Citizen-Monthly-Report-September-2026',
    ],
  },
  drak_kraken_privateer: {
    role: msg('Marché volant'),
    summary: msg('Conversion marchande du Kraken de Drake, à la fois marché volant et avant-poste de taille capitale.'),
    since: 2019,
    canDo: [
      msg('Tenir 10 boutiques de 189 SCU chacune : 8 sur le marché public et 2 sur le marché privé, pour joueurs et PNJ.'),
      msg('Accueillir 4 petits vaisseaux et 2 moyens sur ses plateformes, plus un hangar à plateformes XS pour un Buccaneer ou un Herald.'),
      msg('Héberger des visiteurs dans ses unités d’habitation.'),
      msg('Se défendre avec 5 tourelles habitées et 4 à distance, comme le Kraken.'),
      msg('Revenir au Kraken d’origine seulement en chantier naval, contre un coût élevé et un délai.'),
    ],
    waitsFor: msg('Les boutiques tenues par les joueurs, décrites à grands traits en 2019.'),
    sources: ['https://starcitizen.tools/Kraken_Privateer', 'https://robertsspaceindustries.com/comm-link/transmission/16890-Kraken-Privateer'],
  },
  anvl_legionnaire: {
    role: msg('Abordage'),
    summary: msg('Petit vaisseau d’abordage d’Anvil, qui force l’amarrage sur un sas ennemi et y envoie une équipe.'),
    since: 2022,
    canDo: [
      msg('Transporter 8 soldats sur sièges rabattables, plus un pilote et un opérateur de piratage.'),
      msg('Forcer l’autorisation d’amarrage de la cible, à quelques kilomètres au plus ; ce piratage ne touche aucun autre système.'),
      msg('S’amarrer en vol à n’importe quelle vitesse, sur des sas petits ou grands uniquement ; le tunnel intègre des abris déployables.'),
      msg('Ranger armes lourdes et armures lourdes à bord, sans aucune installation de vie.'),
      msg('Se défendre avec 2 tourelles à distance de taille 2 ; il se pose sur une plateforme XS.'),
    ],
    waitsFor: msg('Le gameplay de piratage : la livraison est annoncée après sa sortie.'),
    news: { date: '2024-10', text: msg('À la CitizenCon : livraison aux propriétaires après la sortie du gameplay de piratage.') },
    sources: ['https://starcitizen.tools/Legionnaire', 'https://robertsspaceindustries.com/comm-link/transmission/18632-Anvil-Legionnaire'],
  },
  banu_merchantman: {
    role: msg('Navire marchand'),
    summary: msg('Navire marchand banu, bazar itinérant capable de se poser ou de s’amarrer pour recevoir des clients.'),
    since: 2013,
    canDo: [
      msg('Ouvrir un marché fermé à bord pour exposer et vendre des marchandises.'),
      msg('Négocier dans une salle dédiée qui donne sur la soute, pour montrer la cargaison.'),
      msg('Embarquer un petit vaisseau.'),
      msg(
        'Sortir des armes dissimulées : 2 de taille 8, une tourelle habitée à 2 armes de taille 5, 2 tourelles d’aile à 4 armes de taille 4 et 4 de défense rapprochée.',
      ),
      msg('Fuir une attaque grâce à une coque résistante et des moteurs rapides.'),
    ],
    news: {
      date: '2026-12',
      text: msg('Dans la lettre de fin d’année du studio : le Merchantman doit devenir pilotable à l’IAE 2027.'),
    },
    sources: [
      'https://starcitizen.tools/Merchantman',
      'https://robertsspaceindustries.com/comm-link/transmission/14332-Clipper-Ship-Banu-Merchantman',
      'https://robertsspaceindustries.com/comm-link/transmission/21505-Letter-From-The-Chairman',
    ],
  },
  aegs_nautilus: {
    role: msg('Mouilleur de mines'),
    summary: msg('Mouilleur de mines tactique d’Aegis, qui pose, désarme et récupère des mines.'),
    since: 2019,
    canDo: [
      msg('Emporter 24 mines d’environ 4 × 4 × 4 m et les gérer depuis une salle de contrôle dédiée.'),
      msg('Poser des mines à tête chercheuse, de la puissance d’une torpille de taille 5, ou des mines sentinelles armées de 2 canons de taille 2.'),
      msg('Repérer, désactiver et récupérer les mines avec des drones NEMO.'),
      msg('Régler les mines selon la faction, ami ou ennemi ; leurs propulseurs ne fonctionnent qu’en apesanteur.'),
      msg('Se défendre avec une tourelle avant à 2 canons de taille 7 et 3 tourelles à 2 canons de taille 3.'),
    ],
    sources: ['https://starcitizen.tools/Nautilus', 'https://robertsspaceindustries.com/comm-link/transmission/17203-Aegis-Nautilus'],
  },
  anvl_odin: {
    role: msg('Croiseur de bataille'),
    summary: msg('Croiseur de bataille d’Anvil de 752 m, première classe du genre, fait pour détruire les vaisseaux capitaux.'),
    since: 2026,
    canDo: [
      msg('Tirer un faisceau fixe de taille 12 à 12 émetteurs, placé sur toute la proue.'),
      msg(
        'Armer 23 tourelles habitées ou à distance : 6 canons de taille 12, 11 de taille 10, le reste en lasers de taille 8, plus 42 tourelles de défense rapprochée.',
      ),
      msg('Lancer des torpilles de taille 12 depuis 20 tubes verticaux, avec 40 prêtes à tirer et des réserves en soute.'),
      msg('Déployer un vaisseau moyen (Asgard, Valkyrie) depuis le hangar central et réparer, ravitailler et réarmer dans 6 petits hangars latéraux.'),
      msg('Soigner sur des lits médicaux de niveau 2 et 3 ; un tram axial relie l’avant à l’arrière.'),
    ],
    news: { date: '2026-06', text: msg('Les volumes de ses hangars sont détaillés dans Jump Point (vol. 14 n° 3), d’après le wiki.') },
    sources: ['https://starcitizen.tools/Odin', 'https://robertsspaceindustries.com/comm-link/transmission/21133-Anvil-Odin'],
  },
  misc_odyssey: {
    role: msg('Exploration longue durée'),
    summary: msg('Vaisseau d’exploration longue durée de MISC, autonome grâce à sa raffinerie et ses moyens de minage.'),
    since: 2021,
    canDo: [
      msg('Embarquer un petit vaisseau de reconnaissance ou de défense dans son hangar.'),
      msg('Transporter des véhicules du gabarit de l’Ursa, et en loger davantage en sacrifiant de la soute.'),
      msg('Soigner dans une baie médicale de niveau 2.'),
      msg('Miner avec un bras intégré et un rayon tracteur, puis transformer le quantanium en carburant quantique et le gaz capté en hydrogène.'),
      msg('Se défendre avec 3 tourelles à 2 canons de taille 5 et 4 lance-missiles de taille 3.'),
    ],
    news: { date: '2026-05', text: msg('Selon StarShipDealers (non officiel), aucune sortie proche n’est attendue.') },
    sources: ['https://starcitizen.tools/Odyssey', 'https://www.starshipdealers.com/blog/star-citizen-ships-coming-2026/'],
  },
  rsi_orion: {
    role: msg('Plateforme de minage'),
    summary: msg('Plateforme de minage de RSI de taille capitale, capable d’opérer seule sur de grands chantiers.'),
    since: 2015,
    canDo: [
      msg('Extraire avec 2 lasers de minage de taille 4 et des drones commandés depuis le bord.'),
      msg('Saisir le minerai avec 2 rayons tracteurs de taille 3 montés en tourelle.'),
      msg('Raffiner à bord et stocker le minerai dans des modules séparés de la soute de 384 SCU.'),
      msg('Se défendre avec 2 tourelles à distance à 2 armes de taille 5.'),
    ],
    news: { date: '2026-05', text: msg('Selon StarShipDealers (non officiel), pas de sortie en 2026, le gameplay de minage étant jugé insuffisant.') },
    sources: [
      'https://starcitizen.tools/Orion',
      'https://robertsspaceindustries.com/comm-link/transmission/14518-Rugged-Colossus-Orion-Mining-Platform',
      'https://www.starshipdealers.com/blog/star-citizen-ships-coming-2026/',
    ],
  },
  cnou_pioneer: {
    role: msg('Chantier de construction'),
    summary: msg('Chantier de construction mobile de Consolidated Outland, qui fabrique et pose des avant-postes sur les planètes.'),
    since: 2017,
    canDo: [
      msg('Assembler à bord des modules d’avant-poste à partir de ses matériaux, sur une empreinte d’environ 48 × 48 × 5 m (annonce de 2017).'),
      msg('Démonter un avant-poste pour le reconstruire ailleurs, seulement des structures au sol et pas de station spatiale.'),
      msg('Construire des plateformes d’atterrissage simples, et poser un MPUV ou des chasseurs d’escorte sur sa plateforme externe.'),
      msg('Se stabiliser sur des terrains variés et commander la colonie depuis sa passerelle surélevée.'),
      msg('Disposer d’espaces médicaux, d’artisanat, de raffinage et d’extraction.'),
    ],
    waitsFor: msg('La construction de bases : c’est le vaisseau capital de cette fonction (selon StarShipDealers, non officiel).'),
    news: { date: '2025-05', text: msg('Rapport mensuel : longue phase de whitebox en cours, d’après citizen-starter-guide.') },
    sources: [
      'https://starcitizen.tools/Pioneer',
      'https://robertsspaceindustries.com/comm-link/transmission/16200-Consolidated-Outland-Pioneer',
      'https://citizen-starter-guide.com/ship-development-pipeline/',
      'https://www.starshipdealers.com/blog/star-citizen-ships-coming-2026/',
    ],
  },
  tmbl_ranger_cv: {
    role: msg('Moto de tourisme'),
    summary: msg('Moto de tourisme de Tumbril, à roues, faite pour les longs trajets et les petites livraisons.'),
    since: 2019,
    canDo: [
      msg('Porter 0,375 SCU dans une sacoche, soit 3 boîtes de mission de 0,125 SCU.'),
      msg('Doubler son autonomie avec un réservoir auxiliaire.'),
      msg('S’adapter aux sols meubles ou durs avec des pneus à crampons articulés et un équilibrage assisté.'),
      msg('Émettre une signature plus faible qu’une moto antigravité, car elle n’a pas de composants de vol.'),
    ],
    waitsFor: msg('La conduite des deux-roues, jugée bien plus complexe à coder et équilibrer que celle des quatre-roues (2019).'),
    sources: ['https://starcitizen.tools/Ranger_CV', 'https://robertsspaceindustries.com/comm-link/transmission/17067-Tumbril-Ranger'],
  },
  tmbl_ranger_rc: {
    role: msg('Moto de course'),
    summary: msg('Moto de course de Tumbril, à roues, réglée pour la vitesse.'),
    since: 2019,
    canDo: [
      msg('Gagner en vitesse avec un nez profilé et une centrale d’énergie auxiliaire.'),
      msg('Freiner plus longtemps grâce à des ventilateurs de roue qui limitent l’échauffement.'),
      msg('S’adapter aux sols meubles ou durs avec des pneus à crampons articulés et un équilibrage assisté.'),
      msg('Émettre une signature plus faible qu’une moto antigravité, car elle n’a pas de composants de vol.'),
    ],
    waitsFor: msg('La conduite des deux-roues, jugée bien plus complexe à coder et équilibrer que celle des quatre-roues (2019).'),
    sources: ['https://starcitizen.tools/Ranger_RC', 'https://robertsspaceindustries.com/comm-link/transmission/17067-Tumbril-Ranger'],
  },
  tmbl_ranger_tr: {
    role: msg('Moto armée'),
    summary: msg('Moto armée de Tumbril, à roues, avec deux points d’arme pour se défendre.'),
    since: 2019,
    canDo: [
      msg('Tirer avec 2 armes de taille 1, une sur chaque point d’emport.'),
      msg('Résister aux environnements durs avec un châssis renforcé.'),
      msg('S’adapter aux sols meubles ou durs avec des pneus à crampons articulés et un équilibrage assisté.'),
      msg('Émettre une signature plus faible qu’une moto antigravité, car elle n’a pas de composants de vol.'),
    ],
    waitsFor: msg('La conduite des deux-roues, jugée bien plus complexe à coder et équilibrer que celle des quatre-roues (2019).'),
    sources: ['https://starcitizen.tools/Ranger_TR', 'https://robertsspaceindustries.com/comm-link/transmission/17067-Tumbril-Ranger'],
  },
  aegs_vulcan: {
    role: msg('Ravitaillement et réparation'),
    summary: msg('Vaisseau de soutien d’Aegis qui ravitaille, répare et réarme d’autres vaisseaux grâce à des drones.'),
    since: 2018,
    canDo: [
      msg('Emporter 4 drones BARD, dont 2 actifs en même temps depuis 2 postes dédiés, les autres en réserve.'),
      msg('Transférer hydrogène et carburant quantique depuis 2 réservoirs externes distincts de ceux du vaisseau.'),
      msg('Faire le plein complet d’un vaisseau jusqu’au gabarit Retaliator ou Constellation (objectif de 2018).'),
      msg('Réparer avec les outils des drones et leur faire livrer munitions ou carburant, dans une portée de contrôle limitée.'),
      msg('Se défendre avec 2 tourelles à distance.'),
    ],
    waitsFor: msg('Le gameplay de réparation et de ravitaillement par drones (selon StarShipDealers, non officiel).'),
    news: {
      date: '2026-05',
      text: msg('Selon StarShipDealers (non officiel) : ravitaillement déjà fonctionnel, réparation en cours de travail, drones encore manquants.'),
    },
    sources: [
      'https://starcitizen.tools/Vulcan',
      'https://robertsspaceindustries.com/comm-link/transmission/16420-Vulcan-Refuel-Repair-Rearm',
      'https://www.starshipdealers.com/blog/star-citizen-ships-coming-2026/',
    ],
  },
  rsi_zeus_mk_ii_mr: {
    role: msg('Chasse à la prime'),
    summary: msg('Variante de sécurité et de chasse à la prime du Zeus Mk II de RSI, pour 3 personnes.'),
    since: 2023,
    canDo: [
      msg('Neutraliser une cible avec une impulsion EMP et un amortisseur quantique, de portée proche de celui du Cutlass Blue.'),
      msg('Tirer avec 2 lasers de taille 4, 2 tourelles à distance à 2 répéteurs de taille 3 et 8 missiles de taille 2.'),
      msg('Ranger 2 capsules de prisonnier dans une zone dédiée, à côté d’une armurerie.'),
      msg('Encaisser mieux grâce à un blindage renforcé, pour compenser des boucliers plus faibles que sur l’ES.'),
      msg('Emporter 16 SCU, avec lits-capsules éjectables et prises de carburant générant de l’hydrogène.'),
    ],
    news: {
      date: '2024-05',
      text: msg('Rapport mensuel : LOD0 terminé pour le Zeus Mk II en général. Les variantes ES et CL sont pilotables, le MR reste en concept au ship matrix.'),
    },
    sources: [
      'https://starcitizen.tools/Zeus_Mk_II_MR',
      'https://robertsspaceindustries.com/comm-link/engineering/19587-Q-A-RSI-Zeus-Mk-II',
      'https://robertsspaceindustries.com/ship-matrix/index',
    ],
  },
}
