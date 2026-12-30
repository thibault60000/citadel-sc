import { msg } from '@/i18n/runtime'

// extra points for each release's dialog on /patch-notes, plus the minor releases (hotfixes, content drops) with
// their LIVE date and, from 3.18 on, what they brought. Same sources as lib/patches.ts
type PatchSub = [version: string, date: string, note?: string]

interface PatchDetail {
  more: string[]
  subs?: PatchSub[]
}

// comm-link id and slug, when known
export const OFFICIAL: Record<string, [number, string]> = {
  '4.10': [21293, '410'],
  '4.9': [21245, '49'],
  '4.8': [21168, '48'],
  '4.7': [21070, '47'],
  '4.6': [20969, '46'],
  '4.5': [20934, '45'],
  '4.4': [20899, '44'],
  '4.3': [20728, '43'],
  '4.2': [20638, '42'],
  '4.1': [20522, '41'],
  '4.0': [20360, '40'],
}

export const PATCH_DETAILS: Record<string, PatchDetail> = {
  '5.0': {
    more: [
      msg('Genesis (Planet Tech V5) refait terrain, flore, eau et météo : la pluie, la foudre et la lumière du ciel suivent les nuages.'),
      msg('Les colonies, avant-postes et grottes de Nyx I sont assemblés par Starchitect, avec gardes, civils, tourelles et butin.'),
      msg(
        'Guild Contracts pour la réputation des entreprises et des guildes, Personal Contracts pour des crédits ; chaque contrat est Local, Regional, Global ou Intra-System.',
      ),
      msg('Réputation de guilde en plus de celle de la faction pour certains contrats, avec rangs et récompenses pour les guildes de Nyx I.'),
      msg('Blindage de tous les vaisseaux revu, nouvelle interface de verrouillage des missiles, puissance minimale des composants à 20 %.'),
      msg('Inventaire au volume par catégorie : une armure complète tient dans un sac à dos, les chargeurs sont rangés par type d’arme.'),
      msg('Armes Kastak Arms Hellion et Verdict, armure Monolith, butin et tenues de factions refaits.'),
      msg('Conduite des véhicules à roues refaite, monte-charges plus clairs, cinéma VR et chat vocal plus fiable.'),
    ],
  },
  '4.10': {
    more: [
      msg('Carburants hydrogène et quantique, armes et blindages de véhicules rééquilibrés.'),
      msg('Nouveautés d’équipement : fusil HDGW Arlington, armure très lourde BUL-H4 et mitrailleuse Vendetta.'),
      msg('L’Aurora Mk II remplace la Mk I en boutique, la Hull B s’achète en jeu.'),
    ],
    subs: [
      ['4.10.3', '2026-11-12', msg('IAE 2956 et incursions vanduul ; RSI Galaxy et Anvil Liberator en jeu, réserves de récupération agrandies.')],
      ['4.10.2', '2026-10-09', msg('RSI Discovery Month, Constellation Mk IV et refonte du réseau physique.')],
      ['4.10.1', '2026-09-16', msg('Orison Relief Support : contrats limités pour reconstruire Orison, avec la collection SecondWind.')],
    ],
  },
  '4.9': {
    more: [
      msg('La puissance des lasers de minage de vaisseau grimpe d’environ 20 %.'),
      msg('Nouveau fusil Behring CQ7, nouvelles coiffures, valakkars au comportement revu.'),
      msg('Rayons tracteurs autorisés en zone d’armistice aux centres de distribution.'),
    ],
  },
  '4.8': {
    more: [
      msg('Tolérance aux forces G et combinaisons de vol.'),
      msg('Nouveaux vaisseaux : Drake Ironclad (et Assault) et module de commandement Drake.'),
      msg('Missions de ravitaillement et stations d’extraction QV.'),
    ],
    subs: [
      ['4.8.3', '2026-07-01', msg('Retour de XenoThreat : défendre des vaisseaux aliens attaqués.')],
      ['4.8.2', '2026-06-17', msg('Corrections des routes de navigation et des missions d’escorte.')],
      ['4.8.1', '2026-06-03', msg('Ship Battles V3 : bases de minage d’astéroïdes à Stanton et Pyro, six niveaux de difficulté.')],
    ],
  },
  '4.7': {
    more: [
      msg('Qualité et répartition des minerais refaites en même temps que le crafting.'),
      msg('Aurora Mk II ; boucliers et armures avec un seuil de dégâts minimum.'),
      msg('Radars physiques et aide à la visée fondée sur le radar.'),
    ],
    subs: [
      ['4.7.2', '2026-04-22', msg('Nyx Mission Pack 2 : livraisons, vagues d’attaque, bombardement.')],
      ['4.7.1', '2026-04-08', msg('Hull B et UTV Greycat, Breaker Stations mises à jour.')],
    ],
  },
  '4.6': {
    more: [
      msg('Missions Alliance Aid pour assainir l’air à Levski ; poser un objet depuis l’inventaire redevient possible.'),
      msg('Nouvelle série Aurora, missiles des véhicules terrestres modifiés.'),
      msg('Réalité virtuelle expérimentale et nouveaux débris à récupérer.'),
    ],
  },
  '4.5': {
    more: [
      msg('Armure et boucliers de vaisseau revus en même temps que l’ingénierie.'),
      msg('Butin refait, récompenses de collectionneur, raffinage rééquilibré.'),
      msg('Grottes scannables et objets à récolter ; chasseurs légers et intercepteurs rééquilibrés.'),
    ],
  },
  '4.4': {
    more: [
      msg('Opération Sworn Enemies, transport interstellaire et pack de missions Nyx.'),
      msg('Ascenseurs de fret extérieurs aux stations ; retour à Levski et Delamar.'),
      msg('Nouveau canon à neutrons MaxOx et pistolet à pompe TripleDown.'),
    ],
  },
  '4.3': {
    more: [
      msg('Installations d’Onyx : accès, niveau profond, laboratoires de recherche, ingénierie.'),
      msg('Persistance longue durée activée, serveurs 7:3:600 et stockage de cargo jusqu’à 5 000 SCU.'),
      msg('Réglage des chasseurs légers (vitesses, accélérations, points de vie), dont le Gladius.'),
    ],
    subs: [
      ['4.3.2', '2025-10-16', msg('Fractured Frontiers : rencontre avec le Yormandi, salvage structurel, nouveaux vaisseaux.')],
      ['4.3.1', '2025-09-18', msg('Virtue’s Descent : installations d’Onyx étendues, MedGel pour réapparaître, dégâts rééquilibrés.')],
    ],
  },
  '4.2': {
    more: [
      msg('Persistance longue durée activée, serveurs 5:5:600 joueurs.'),
      msg('Raffinage plus rapide, récompenses des missions Rayari rééquilibrées.'),
      msg('Séries Prowler, Idris et Starlancer mises à jour ; missiles et torpilles rééquilibrés.'),
    ],
    subs: [['4.2.1', '2025-07-17', msg('Race for Stanton : événement Resource Drive, missions d’escorte de vaisseau.')]],
  },
  '4.1': {
    more: [
      msg('Conversations dynamiques et population de PNJ mises à jour.'),
      msg('Activité persistante Align & Mine ; premier valakkar juvénile.'),
      msg('Plusieurs lunes passent à la dernière technologie de nuages.'),
    ],
    subs: [['4.1.1', '2025-05-13', msg('Defending the Future : batailles navales, patrouilles et embuscades, second étage de Wikelo.')]],
  },
  '4.0': {
    more: [
      msg('Économie refondue : minerais de base et rares (le Riccite, plus rare que le Quantainium), distribution propre à chaque ressource.'),
      msg('Zones contestées en station, bases d’astéroïdes, nouvelle faune (Quasi Grazer).'),
      msg('Persistance longue durée coupée, effacement complet, serveurs 5:5:500.'),
    ],
    subs: [
      ['4.0.2', '2025-02-28', msg('Stabilité, performances et corrections après la 4.0.')],
      ['4.0.1', '2025-01-29', msg('Série de correctifs pour stabiliser la 4.0 : zones contestées, avant-postes, New Babbage.')],
    ],
  },
  '3.24': {
    more: [msg('Porter l’arme baissée (Alt + R), réglages de l’amortissement ESP.'), msg('Application Contrats du mobiGlas retouchée.')],
    subs: [
      ['3.24.3', '2024-11-20', msg('Starlancer Max et Terrapin Medic, panneau d’objectifs de la carte stellaire.')],
      ['3.24.2a', '2024-11-06', msg('Correctifs de la 3.24.2.')],
      ['3.24.2', '2024-10-18', msg('Nouvelles coiffures et barbes, plus de 20 visages ADN.')],
      ['3.24.1', '2024-09-13', msg('Combinaison ATLS d’Argo et corrections.')],
    ],
  },
  '3.23': {
    more: [
      msg('Nouveau lanceur 2.0 et IA de combat de vaisseau plus intelligente.'),
      msg('Nouvelle faune (kopion, marok) avec missions de chasse.'),
      msg('Interaction personnelle (PIS, PIT), HUD de visière refait, accueil des nouveaux joueurs repensé.'),
    ],
    subs: [
      ['3.23.1a', '2024-06-13', msg('Missiles et performances corrigés, Sabre Firebird mis à jour.')],
      ['3.23.1', '2024-05-16', msg('Semaine de l’Invictus ; les lits médicaux permettent de réapparaître plus loin.')],
    ],
  },
  '3.22': {
    more: [
      msg('Nouvelles épaves à Hurston et microTech (Zephyr, Frostbite…).'),
      msg('Récapitulatif de mort, succès et modes expérimentaux d’Arena Commander dont Master Modes.'),
    ],
    subs: [
      ['3.22.1', '2024-02-23', msg('Mode Grav Race, Master Modes à l’essai et nouveaux vaisseaux.')],
      ['3.22.0a', '2024-01-25', msg('Test du Siège d’Orison et corrections de cargaison.')],
    ],
  },
  '3.21': {
    more: [msg('Nouvelles stations de repos aux points de Lagrange.'), msg('Arena Commander : nouvelles cartes, modes et scores rééquilibrés, lobby revu.')],
    subs: [['3.21.1', '2023-11-17', msg('Réactivation du Siège d’Orison et Crusader C1 Spirit.')]],
  },
  '3.20': {
    more: [
      msg('Transfert de cargaison automatique et nouveau système d’empaquetage.'),
      msg('Mission de dissimulation de salvage illégal, installations souterraines Rastar.'),
      msg('Conduite des véhicules à roues améliorée ; lobby et menus d’Arena Commander unifiés.'),
    ],
    subs: [
      ['3.20.0b', '2023-10-11', msg('Le F8C Lightning devient pilotable ; localisation par la communauté.')],
      ['3.20.0a', '2023-09-24', msg('Inventaires corrompus corrigés.')],
    ],
  },
  '3.19': {
    more: [
      msg('Missions de salvage légales et illégales (T0).'),
      msg('Mission PVP du Reclaimer à Ghost Hollow.'),
      msg('Atmosphère et nuages volumétriques sur ArcCorp et Hurston.'),
    ],
    subs: [['3.19.1', '2023-06-15', msg('Refonte technique des ASOP et rayon tracteur plus confortable.')]],
  },
  '3.18': {
    more: [
      msg('Grande colonie en épave sur Daymar, circuit de course dans l’Orison Vision Center.'),
      msg('Réactivation du Security Post Kareah ; premières courses contre la montre.'),
      msg('Location de vaisseaux dans Arena Commander et inventaire modifié.'),
    ],
    subs: [
      ['3.18.2', '2023-04-21', msg('Retour de l’événement Xenothreat et correctifs de performance.')],
      ['3.18.1', '2023-04-12', msg('Stabilité et performances, avec effacement complet de la base.')],
    ],
  },
  '3.17': {
    more: [
      msg('Inventaires des stations et zones d’atterrissage uniformisés.'),
      msg('Signatures des véhicules terrestres revues, tir décalé étendu jusqu’à 750 coups par minute.'),
    ],
    subs: [
      ['3.17.5', '2023-01-18'],
      ['3.17.4', '2022-11-17'],
      ['3.17.3', '2022-10-06'],
      ['3.17.2', '2022-07-28'],
      ['3.17.1', '2022-05-19'],
    ],
  },
  '3.16': {
    more: [
      msg('Hôpital d’Area18 pour se soigner et réapparaître ; Drake Cutlass Steel.'),
      msg('Gardes à la place de la police dans les UGF, nombreux ajustements de la loi.'),
    ],
    subs: [['3.16.1', '2022-01-27']],
  },
  '3.15': {
    more: [
      msg('Tourelles anti-missiles automatiques aux stations et installations souterraines.'),
      msg('Inventaire personnel T0 et application Asset Manager ; missions Infiltrer et Défendre.'),
    ],
    subs: [['3.15.1', '2021-11-18']],
  },
  '3.14': {
    more: [
      msg('Loi v2 avec reddition ; guidage des missiles refait avec l’IFCS.'),
      msg('Radar, scan et ping T0 ; hôpital de New Babbage ; RSI Constellation Taurus.'),
    ],
    subs: [['3.14.1', '2021-08-19']],
  },
  '3.13': {
    more: [msg('Noms et numéros de série des véhicules.'), msg('Grottes avec entrée en véhicule ou en puits ; astéroïdes de Stanton remplacés.')],
    subs: [
      ['3.13.1', '2021-05-20'],
      ['3.13.0a', '2021-04-27'],
    ],
  },
  '3.12': {
    more: [msg('Plus de trajectoires d’atterrissage imposées à Area18 et Lorville.'), msg('Écrans interactifs à la place des boutons d’ascenseur.')],
    subs: [
      ['3.12.1', '2021-02-04'],
      ['3.12.0b', '2021-01-11'],
      ['3.12.0a', '2020-12-23'],
    ],
  },
  '3.11': {
    more: [msg('Nouveaux vaisseaux : Origin 100i Touring, 125a et 135c.'), msg('Les ponts cargo des stations de repos gèrent tout le fret.')],
    subs: [
      ['3.11.1a', '2020-11-19'],
      ['3.11.1', '2020-11-19'],
      ['3.11.0c', '2020-10-22'],
      ['3.11.0b', '2020-10-08'],
      ['3.11.0a', '2020-10-08'],
    ],
  },
  '3.10': {
    more: [msg('Nouveau kiosque et vitrine microTech au spatioport de New Babbage.'), msg('GrimHEX : hangars de marque et course de scramble.')],
    subs: [
      ['3.10.2', '2020-08-25'],
      ['3.10.1', '2020-08-17'],
    ],
  },
  '3.9': {
    more: [msg('Missions de grottes sur microTech et ses lunes, collection de vêtements microTech.')],
    subs: [['3.9.1', '2020-05-22']],
  },
  '3.8': {
    more: [
      msg('Stations orbitales au-dessus des grandes zones d’atterrissage.'),
      msg('Nouveaux intérieurs de stations de repos, buée sur les visières et verrières.'),
    ],
    subs: [
      ['3.8.2', '2020-02-27'],
      ['3.8.1', '2020-01-24'],
    ],
  },
  '3.7': {
    more: [msg('Activation vocale du VOIP, message de visière si tu ne réapparais pas dans ton lit.')],
    subs: [
      ['3.7.2', '2019-11-24'],
      ['3.7.1', '2019-10-22'],
    ],
  },
  '3.6': {
    more: [msg('Terminaux de piratage de crimestat ajoutés, tourelles automatiques à GrimHEX.'), msg('Suivi de tête : choix de la source et de la caméra.')],
    subs: [
      ['3.6.2', '2019-09-06'],
      ['3.6.1', '2019-08-08'],
    ],
  },
  '3.5': {
    more: [msg('Nouveau donneur de missions : Tecia « Twitch » Pacheco ; option casque dans le menu audio.')],
    subs: [['3.5.1', '2019-06-06']],
  },
  '3.4': {
    more: [msg('Nouvelles armures, casques et arme personnelle ; marqueurs quantiques et tourelles plus beaux.'), msg('MISC Reliant Kore améliorée.')],
    subs: [
      ['3.4.3', '2019-01-25'],
      ['3.4.2', '2019-01-15'],
      ['3.4.1', '2019-01-14'],
    ],
  },
  '3.3': {
    more: [msg('VOIP et FOIP intégrés, interface de discussion dans la visière.'), msg('Nouvelle station de repos et réglages de sensibilité de la souris.')],
    subs: [
      ['3.3.7', '2018-12-04'],
      ['3.3.6', '2018-11-21'],
      ['3.3.5', '2018-11-20'],
    ],
  },
  '3.2': {
    more: [
      msg('Le portefeuille UEC du compte est disponible en jeu, l’économie bouge encore.'),
      msg('Sensibilité de la manette Xbox, groupes gérés depuis le mobiGlas.'),
    ],
    subs: [
      ['3.2.2', '2018-08-02'],
      ['3.2.1', '2018-07-24'],
    ],
  },
  '3.1': {
    more: [msg('Nouveaux vaisseaux : Anvil Terrapin, MISC Razor, Tumbril Cyclone.'), msg('Cargaison et commerce, Star Marine et FPS améliorés.')],
    subs: [
      ['3.1.4', '2018-05-16'],
      ['3.1.3', '2018-04-20'],
      ['3.1.2', '2018-04-13'],
      ['3.1.1', '2018-04-05'],
    ],
  },
  '3.0': {
    more: [
      msg('Persistance : état des vaisseaux, munitions, position et inventaire, avec assurance pour remplacer un vaisseau.'),
      msg('Contrôle aérien, boutiques, kiosques et postcombustion.'),
      msg('Système d’aide, mode interaction et pensée intérieure.'),
    ],
    subs: [['3.0.1', '2018-02-02']],
  },
  '2.6': {
    more: [
      msg('Bar GrimHEX ouvert, ceinture d’astéroïdes de Yela plus dense.'),
      msg('Mode Pirate Swarm dans Arena Commander, module social et caméra à la troisième personne.'),
    ],
    subs: [
      ['2.6.3', '2017-04-07'],
      ['2.6.2', '2017-03-31'],
      ['2.6.1', '2017-02-17'],
    ],
  },
  '2.5': {
    more: [msg('GrimHEX, première base de hors-la-loi, à trouver dans Yela.'), msg('Base de persistance effacée ; « Maintenir F » pour quitter un siège.')],
  },
  '2.4': {
    more: [msg('Le centre commercial Casaba ouvre sur ArcCorp.'), msg('Coût de réapparition des vaisseaux, réparation, rechargement et ravitaillement.')],
    subs: [['2.4.1', '2016-06-30']],
  },
  '2.3': {
    more: [msg('Nouveau hangar extra-large chez Revel & York.'), msg('IA de sécurité autour de Port Olisar ; voyage quantique, IFCS et EVA retouchés.')],
    subs: [['2.3.1', '2016-04-08']],
  },
  '2.2': {
    more: [msg('EVA physique, composants de vaisseau mis à jour, système de groupe revu.'), msg('Port Olisar, Cry-Astro, Area18 et ArcCorp apparaissent.')],
    subs: [
      ['2.2.3', '2016-03-17'],
      ['2.2.2', '2016-03-11'],
      ['2.2.1', '2016-03-09'],
    ],
  },
  '2.1': {
    more: [msg('Premier système EVA conservé, le nouveau désactivé après les essais.')],
    subs: [
      ['2.1.2', '2016-01-29'],
      ['2.1.1', '2016-01-22'],
    ],
  },
  '2.0': {
    more: [msg('Le jeu démarre désormais sur le menu principal ; module social et univers persistant à l’essai.')],
  },
}
