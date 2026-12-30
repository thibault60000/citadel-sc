import { msg } from '@/i18n/runtime'
import type { ConceptNote } from './concept-notes'

// ships flown in the game before the wiki reads their files: the 4.10.3 carriers, then the ships and vehicles of the
// alpha 5.0 LIVE notes (18/12/2026), with figures from the maker's pages and the PTU files as relayed by the community.
// Their game sheet replaces this once it lands
const RELEASED = { patch: '5.0', date: '2026-12-18' }

export const RELEASED_NOTES: Record<string, ConceptNote> = {
  rsi_galaxy: {
    released: { patch: '4.10.3', date: '2026-11-12' },
    role: msg('Multirôle modulaire'),
    summary: msg('Vaisseau multirôle modulaire de RSI, dont le pont central reçoit un module de fret ou médical, en attendant celui de raffinage.'),
    since: 2022,
    canDo: [
      msg('Changer de module central dans un lieu équipé, comme les ateliers Cousin Crow’s ; aucun module n’est fourni d’office.'),
      msg('Ajouter 656 SCU de fret avec le module cargo, soit 720 SCU avec les 64 SCU du hangar, un monte-charge industriel et deux rayons tracteurs.'),
      msg('Soigner avec le module médical : 3 lits T3, 3 lits T2 et 2 lits T1.'),
      msg('Raffiner plus tard avec le module dédié, attendu avec son gameplay : 2 réacteurs plus gros que ceux de l’Expanse et un stockage brut et raffiné.'),
      msg('Loger de petits vaisseaux et des véhicules dans le hangar arrière, qui les répare, les ravitaille et les réarme.'),
      msg('Monter des véhicules jusqu’à l’Ursa par les ascenseurs centraux.'),
      msg('Se défendre avec 3 tourelles à distance à 2 canons de taille 5, que le pilote peut tenir seul, et 2 lance-missiles à 4 missiles de taille 2.'),
    ],
    news: {
      date: '2026-11',
      text: msg(
        'En jeu depuis la 4.10.3 (12 novembre), avec les modules cargo et médical. Mis en vente et à essayer le jour de RSI à l’IAE 2956 (13 et 14 novembre).',
      ),
    },
    sources: [
      'https://robertsspaceindustries.com/en/comm-link/Patch-Notes/21429-Star-Citizen-Alpha-4103',
      'https://starcitizen.tools/Galaxy',
      'https://robertsspaceindustries.com/en/comm-link/transmission/21447-Star-Citizen-Behind-The-Ships-RSI-Galaxy',
      'https://robertsspaceindustries.com/en/comm-link/transmission/21386-Intergalactic-Aerospace-Expo-2956-Free-Fly-And-Manufacturer-Schedule',
      'https://robertsspaceindustries.com/comm-link/transmission/21373-Star-Citizen-Monthly-Report-September-2026',
    ],
  },
  anvl_liberator: {
    released: { patch: '4.10.3', date: '2026-11-12' },
    role: msg('Porte-vaisseaux'),
    summary: msg('Porte-vaisseaux lourd d’Anvil pour vaisseaux et véhicules terrestres, qui répare, réarme et ravitaille tout ce qu’il emporte.'),
    since: 2021,
    canDo: [
      msg(
        'Ranger des vaisseaux dans son hangar intérieur ou les poser sur ses plateformes, dans la coque ou sur le dos : la plupart des chasseurs monoplaces et le Prospector.',
      ),
      msg('Charger des véhicules par la rampe arrière jusqu’à sa baie, jusqu’au Nova et au Ballista.'),
      msg('Charger 400 SCU sur une grille placée à côté de la zone des véhicules.'),
      msg('Réparer, réarmer et ravitailler tout ce qui est garé à bord, et loger équipage et invités.'),
      msg('Se défendre avec une tourelle de taille 5 et 2 tourelles de défense rapprochée à armes de taille 2.'),
    ],
    news: { date: '2026-11', text: msg('En jeu depuis la 4.10.3 (12 novembre). Lancé à l’IAE 2956 le jour d’Anvil, le 15 novembre.') },
    sources: [
      'https://robertsspaceindustries.com/en/comm-link/Patch-Notes/21429-Star-Citizen-Alpha-4103',
      'https://starcitizen.tools/Liberator',
      'https://robertsspaceindustries.com/comm-link/transmission/21373-Star-Citizen-Monthly-Report-September-2026',
    ],
  },
  orig_m60: {
    released: RELEASED,
    career: 'Combat',
    role: msg('Intercepteur'),
    summary: msg('Chasseur léger d’Origin venu de Squadron 42, réglé pour la vitesse pure : il fond sur sa cible, frappe et repart avant la riposte.'),
    since: 2026,
    canDo: [
      msg('Atteindre 550 m/s en boost vers l’avant, plus vite que le M50, avec une accélération franche pour traverser l’engagement.'),
      msg('Ouvrir le feu avec 4 canons de taille 2, puis finir avec 2 lance-missiles doubles de taille 2 (4 missiles de taille 1).'),
      msg('Encaisser plus longtemps les tirs à distorsion et les EMP grâce à un blindage qu’il est seul à porter pour l’instant.'),
      msg('Ranger une arme dans son râtelier et un peu d’équipement dans son coffre intérieur.'),
    ],
    news: {
      date: '2026-12',
      text: msg(
        'En jeu depuis la 5.0 (18 décembre). En vente à 110 $ (95 $ en Warbond) ; la peinture Agent Noir est offerte à tous les possesseurs de Squadron 42.',
      ),
    },
    sources: [
      'https://robertsspaceindustries.com/pledge/ships/m60/M60',
      'https://robertsspaceindustries.com/spectrum/community/SC/forum/190048',
      'https://starcitizen.tools/M60',
    ],
  },
  misc_raptor: {
    released: RELEASED,
    name: 'Raptor',
    career: 'Ground',
    role: msg('Nettoyage'),
    summary: msg('Petit véhicule de voirie de MISC qui lave les sols avec ses brosses industrielles et ramasse les déchets dans son caisson.'),
    since: 2026,
    canDo: [
      msg('Nettoyer les rues et les quais avec ses laveuses industrielles.'),
      msg('Stocker les déchets ramassés dans un conteneur à l’arrière, que l’on peut remplacer par la benne du Pelican.'),
      msg('Transporter une personne dans une cabine fermée.'),
    ],
    news: {
      date: '2026-12',
      text: msg('En jeu depuis la 5.0 (18 décembre). Réservé aux récompenses de parrainage d’après les notes du PTU : aucune vente annoncée.'),
    },
    sources: ['https://robertsspaceindustries.com/pledge/ships/raptor/RAPTOR', 'https://robertsspaceindustries.com/spectrum/community/SC/forum/190048'],
  },
  misc_raptor_cargo: {
    released: RELEASED,
    name: 'Pelican',
    career: 'Transporter',
    role: msg('Fret léger'),
    summary: msg('Version utilitaire du Raptor : un petit camion de MISC à plateau robuste pour les livraisons et la logistique de proximité.'),
    since: 2026,
    canDo: [
      msg('Charger environ 2 SCU de fret sur sa benne arrière, faite pour encaisser les routes défoncées.'),
      msg('Livrer des colis et du matériel au plus près, là où un vaisseau ne se pose pas.'),
      msg('Changer de module arrière : sa benne se monte aussi sur le Raptor.'),
    ],
    news: {
      date: '2026-12',
      text: msg('En jeu depuis la 5.0 (18 décembre). Il se gagne en mission : retrouver les outils volés du chef mécanicien de Teach’s Ship Shop.'),
    },
    sources: ['https://robertsspaceindustries.com/spectrum/community/SC/forum/190048', 'https://starcitizen.tools/Pelican'],
  },
  grin_mfc: {
    released: RELEASED,
    career: 'Industrial',
    role: msg('Fabrication'),
    summary: msg('Atelier de fabrication mobile de Greycat sur le châssis tout-terrain de la famille MTC et MDC, pour produire et réparer sur le terrain.'),
    since: 2026,
    canDo: [
      msg('Fabriquer et réparer des objets sur place, là où certaines missions le demandent.'),
      msg('Se défendre avec 2 répéteurs de taille 2 et un générateur de bouclier.'),
      msg('Porter les peintures de ses cousins MTC et MDC.'),
    ],
    news: { date: '2026-12', text: msg('En jeu depuis la 5.0 (18 décembre), avec la fabrication de terrain.') },
    sources: ['https://robertsspaceindustries.com/spectrum/community/SC/forum/190048', 'https://starcitizen.tools/MFC'],
  },
  anvl_auxilia: {
    released: RELEASED,
    career: 'Support',
    role: msg('Soutien médical et fabrication'),
    summary: msg('Camion polyvalent de la gamme HM6 d’Anvil, lourdement blindé, qui emporte un lit médical et un poste de fabrication.'),
    since: 2026,
    canDo: [
      msg('Soigner et faire réapparaître son équipage avec un lit médical T2, le premier dans un véhicule terrestre.'),
      msg('Fabriquer sur le terrain avec son poste de fabrication.'),
      msg('Se défendre avec 2 Gatling de taille 2 et 2 générateurs de bouclier, derrière un blindage de camion militaire.'),
      msg('Partager les peintures des autres HM6 : Spartan, Ballista et Centurion.'),
    ],
    news: {
      date: '2026-12',
      text: msg('En jeu depuis la 5.0 (18 décembre). Les camions Spartan, Ballista et Centurion sont réunis avec lui sous le nom HM6.'),
    },
    sources: ['https://robertsspaceindustries.com/spectrum/community/SC/forum/190048', 'https://starcitizen.tools/Auxilia'],
  },
}
