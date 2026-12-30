import { msg } from '@/i18n/runtime'
import type { GlyphName } from 'citadelle-app/core/lib/glyphs'

// the game's local telemetry by station, for /companion/telemetry.
// `key` means the app can also send it to the game; `heavy` means held down, and only from the game's PC

interface DataPoint {
  glyph: GlyphName
  label: string
  detail?: string
  key?: boolean
  heavy?: boolean
}

interface DataGroup {
  id: string
  glyph: GlyphName
  label: string
  lead: string
  points: DataPoint[]
}

export const DATA_GROUPS: DataGroup[] = [
  {
    id: 'character',
    glyph: 'g-person',
    label: msg('Personnage'),
    lead: msg('Ton corps et ce qui l’entoure : de quoi savoir avant le jeu qu’il faut boire, rentrer ou se mettre à l’abri.'),
    points: [
      { glyph: 'g-heart', label: msg('Santé') },
      { glyph: 'g-o2', label: msg('Oxygène') },
      { glyph: 'g-drink', label: msg('Hydratation') },
      { glyph: 'g-food', label: msg('Nutrition') },
      { glyph: 'g-pulse', label: msg('Pouls') },
      { glyph: 'g-temp', label: msg('Température du corps') },
      { glyph: 'g-gravity', label: msg('Gravité et pression') },
      { glyph: 'g-rad', label: msg('Radiations') },
      { glyph: 'g-booze', label: msg('Ivresse') },
      { glyph: 'g-air', label: msg('Air respirable') },
      { glyph: 'g-map', label: msg('Lieu et juridiction') },
      { glyph: 'g-peace', label: msg('Zone d’armistice') },
      { glyph: 'g-law', label: msg('CrimeStat') },
      { glyph: 'g-coins', label: msg('Solde'), detail: 'aUEC' },
      { glyph: 'g-person', label: msg('Nom du joueur') },
      { glyph: 'g-helmet', label: msg('Casque'), key: true },
      { glyph: 'g-vr', label: msg('Casque VR et suivi de la tête'), detail: msg('recentrer, mode cinéma, canal FOIP'), key: true },
    ],
  },
  {
    id: 'flight',
    glyph: 'g-speed',
    label: msg('Vol'),
    lead: msg('Les instruments du pilote, et les touches du décollage à l’atterrissage.'),
    points: [
      { glyph: 'g-speed', label: msg('Vitesse') },
      { glyph: 'g-altitude', label: msg('Altitude et altitude radar') },
      { glyph: 'g-vsi', label: msg('Vitesse verticale') },
      { glyph: 'g-heading', label: msg('Cap') },
      { glyph: 'g-g', label: msg('Accélération'), detail: 'G, G max' },
      { glyph: 'g-boost', label: msg('Boost et réserve') },
      { glyph: 'g-fuel', label: msg('Hydrogène') },
      { glyph: 'g-quantum', label: msg('Carburant quantique') },
      { glyph: 'g-air', label: msg('Densité de l’air') },
      { glyph: 'g-landed', label: msg('Posé ou en vol') },
      { glyph: 'g-gear', label: msg('Train d’atterrissage'), key: true },
      { glyph: 'g-vtol', label: msg('VTOL'), key: true },
      { glyph: 'g-lights', label: msg('Phares'), key: true },
      { glyph: 'g-nav', label: msg('Mode NAV ou SCM'), key: true },
      { glyph: 'g-quantum', label: msg('Saut quantique'), detail: msg('destination, distance, temps, charge, calibrage') },
    ],
  },
  {
    id: 'engineering',
    glyph: 'g-power',
    label: msg('Ingénierie'),
    lead: msg('Ce que fait ton vaisseau sous le capot, et ce qui le menace.'),
    points: [
      { glyph: 'g-power', label: msg('Alimentation par système'), detail: msg('allumé ou coupé'), key: true },
      { glyph: 'g-engine', label: msg('Mise en route des systèmes') },
      { glyph: 'g-shield', label: msg('Boucliers, face par face') },
      { glyph: 'g-hull', label: msg('Coque') },
      { glyph: 'g-alert', label: msg('Voyants d’alerte'), detail: 'PWR THR SHLD WPN COOL QDRV RADR PROX HIT MISL' },
    ],
  },
  {
    id: 'bridge',
    glyph: 'g-seat',
    label: msg('Bord'),
    lead: msg('Pour le pilote ou le capitaine : ton poste et ce qui se commande depuis la passerelle.'),
    points: [
      { glyph: 'g-seat', label: msg('Ton poste'), detail: msg('pilote, tourelle, siège') },
      { glyph: 'g-gimbal', label: msg('Tourelles à distance') },
      { glyph: 'g-door', label: msg('Portes et sas'), detail: msg('touches seulement : leur état n’est pas envoyé'), key: true },
      { glyph: 'g-radio', label: msg('Communications'), detail: msg('contrôle aérien, ping'), key: true },
      { glyph: 'g-flare', label: msg('Contre-mesures'), detail: msg('leurres et brouilleurs'), key: true },
      { glyph: 'g-alert', label: msg('Urgence'), detail: msg('éjection, coupure générale'), key: true, heavy: true },
    ],
  },
  {
    id: 'assists',
    glyph: 'g-assist',
    label: msg('Assistances'),
    lead: msg('Les aides au vol et les réglages du HUD, à basculer sans chercher la touche.'),
    points: [
      { glyph: 'g-decouple', label: msg('Vol couplé ou découplé'), key: true },
      { glyph: 'g-assist', label: msg('G-Safe'), key: true },
      { glyph: 'g-esp', label: msg('ESP'), key: true },
      { glyph: 'g-landed', label: msg('Assistance de proximité'), key: true },
      { glyph: 'g-speed', label: msg('Limiteur de vitesse et régulateur'), key: true },
      { glyph: 'g-gravity', label: msg('Compensation de gravité, stabilité, vent'), key: true },
      { glyph: 'g-dock', label: msg('Demande de zone de chargement'), key: true },
      { glyph: 'g-night', label: msg('Vision nocturne'), key: true },
      { glyph: 'g-hud', label: msg('Options du HUD') },
      { glyph: 'g-hand', label: msg('Retour de force'), detail: msg('pour les manches et les plateformes de simulation') },
    ],
  },
  {
    id: 'combat',
    glyph: 'g-weapon',
    label: msg('Combat'),
    lead: msg('Tes armes et ce qui te vise.'),
    points: [
      { glyph: 'g-weapon', label: msg('Groupe d’armes') },
      { glyph: 'g-crosshair', label: msg('Armes prêtes') },
      { glyph: 'g-gimbal', label: msg('Réglages de tir'), detail: msg('verrou des cardans, tir décalé, pips'), key: true },
      { glyph: 'g-flare', label: msg('Leurres et brouilleurs restants') },
      { glyph: 'g-alert', label: msg('Alertes : verrouillage, missile, impact') },
    ],
  },
  {
    id: 'trades',
    glyph: 'g-drill',
    label: msg('Métiers'),
    lead: msg('Le poste où tu es, et les touches du minage, du recyclage et du scan au même endroit.'),
    points: [
      { glyph: 'g-seat', label: msg('Mode du poste'), detail: msg('vol, combat, tourelle, missiles, scan, minage, quantique, ravitaillement, recyclage') },
      { glyph: 'g-drill', label: msg('Minage'), detail: msg('mode du laser, modules 1 à 3, cargaison volatile, ATLS'), key: true },
      { glyph: 'g-salvage', label: msg('Recyclage'), detail: msg('cardans, écart des faisceaux, têtes, rayon tracteur'), key: true },
      { glyph: 'g-radar', label: msg('Scan'), detail: msg('scanner, mise au point'), key: true },
    ],
  },
  {
    id: 'session',
    glyph: 'g-cpu',
    label: msg('Session'),
    lead: msg('Ton PC, le réseau et la partie : ce que tu chercherais sinon dans un autre outil.'),
    points: [
      { glyph: 'g-cpu', label: msg('Images par seconde et temps d’image') },
      { glyph: 'g-cpu', label: msg('Carte graphique et mémoire vidéo') },
      { glyph: 'g-ping', label: msg('Ping, pertes et débit') },
      { glyph: 'g-server', label: msg('Serveur et shard') },
      { glyph: 'g-clock', label: msg('Heure de l’univers') },
      { glyph: 'g-flag', label: msg('Contrat suivi'), detail: msg('donneur, objectif, avancement, temps restant') },
      { glyph: 'g-play', label: msg('Menu, chargement ou partie'), detail: msg('univers persistant, Arena Commander…') },
      { glyph: 'g-record', label: msg('Moments de la partie'), detail: msg('décollage, atterrissage, saut, armistice, CrimeStat') },
    ],
  },
]

// the game never sends these, so no app can show them
export const NOT_SENT: { glyph: GlyphName; label: string; detail: string }[] = [
  {
    glyph: 'g-map',
    label: msg('Ta position dans l’espace'),
    detail: msg('Le lieu et la juridiction, oui ; les coordonnées, non. Un lieu sans marqueur quantique n’apparaît pas.'),
  },
  {
    glyph: 'g-crosshair',
    label: msg('Tirer ou piloter'),
    detail: msg('Le jeu refuse ces actions, et les axes (gaz, puissance du laser) ne sont pas encore permis.'),
  },
  { glyph: 'g-hand', label: msg('Ta manette et ton manche'), detail: msg('Leur position n’est pas envoyée : la manette des gaz de ce guide suit la vitesse.') },
  { glyph: 'g-door', label: msg('L’état des portes'), detail: msg('Les touches existent, l’état ouvert ou fermé ne revient jamais.') },
  { glyph: 'g-person', label: msg('Ton équipage'), detail: msg('Le jeu n’envoie que ton personnage, ni les autres ni les tourelles occupées.') },
  { glyph: 'g-weapon', label: msg('Munitions et missiles'), detail: msg('Seules les contre-mesures sont comptées.') },
  { glyph: 'g-power', label: msg('L’énergie de chaque système'), detail: msg('Alimenté ou coupé, sans le nombre de points.') },
  { glyph: 'g-heart', label: msg('La mort et la réapparition'), detail: msg('Jamais envoyées : la santé à zéro sert de repère.') },
]
