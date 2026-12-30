import { MISSION_TYPES_FR } from './missions/type-names'

// every site address is in English (path, query string, anchors). This maps the French words older links still
// carry to today's: src/proxy.ts redirects such links for good (308), anchors are reread in the browser
// (components/section-scroll.tsx), old paths live in src/lib/legacy-routes.ts. Keep a word while a link could carry it

// parameters renamed on every page
const KEYS: Record<string, string> = {
  vue: 'view',
  tri: 'order',
  statut: 'status',
  effet: 'effect',
  echelle: 'scope',
  vehicule: 'vehicle',
  retour: 'back',
  accueil: 'home',
}

type Values = Record<string, Record<string, string>>

// values renamed on every page, by parameter (its English name)
const ANY: Values = { view: { cartes: 'cards', lignes: 'table' } }

// French contract type label back to the game's code
const MISSION_TYPES = Object.fromEntries(
  Object.entries(MISSION_TYPES_FR)
    .filter(([en, fr]) => en !== fr)
    .map(([en, fr]) => [fr, en]),
)

// values renamed on one page (its path without the language)
const PAGE: Record<string, Values> = {
  '/crafting': {
    plans: { mes: 'mine' },
    get: { contrat: 'contract' },
    cat: { armures: 'armor', armes: 'weapons', chargeurs: 'magazines', 'armes-vaisseau': 'ship-weapons', composants: 'components', minage: 'mining' },
  },
  '/contracts': { ev: { tous: 'all' }, type: MISSION_TYPES },
  '/minerals': { sort: { prix: 'price', facile: 'easy' } },
  '/trade': { sort: { marge: 'margin', vente: 'sell', achat: 'buy' } },
  '/mining/gear': {
    type: {
      'tetes-s0': 'heads-s0',
      'tetes-s1': 'heads-s1',
      'tetes-s2': 'heads-s2',
      'modules-actifs': 'active-modules',
      'modules-passifs': 'passive-modules',
      cuves: 'pods',
      outils: 'tools',
      tenues: 'suits',
    },
  },
  '/wikelo': { cat: { vaisseaux: 'ships', vehicules: 'vehicles', armures: 'armor', armes: 'weapons', monnaie: 'currency', divers: 'misc' } },
  '/play': {
    lvl: { debutant: 'beginner', confirme: 'experienced' },
    a: {
      fret: 'freight',
      commerce: 'trading',
      livraison: 'delivery',
      'minage-vaisseau': 'ship-mining',
      'minage-pied': 'hand-mining',
      ravitaillement: 'refueling',
      primes: 'bounties',
      escorte: 'escort',
      'zones-contestees': 'contested-zones',
      epaves: 'wrecks',
      materiaux: 'materials',
      'loadout-furtif': 'loadout-stealth',
    },
  },
}

// section anchors (#soute on a ship sheet), whatever the page
export const LEGACY_ANCHORS: Record<string, string> = {
  soute: 'hold',
  prix: 'price',
  pilotage: 'flight',
  armement: 'weapons',
  composants: 'components',
  ravitaillement: 'resupply',
  'vue-3d': '3d-view',
  vendre: 'sell',
  acheter: 'buy',
  materiaux: 'materials',
  'tout-fait': 'ready-made',
  obtenir: 'get',
  resultat: 'result',
  programme: 'schedule',
  recompenses: 'rewards',
  vaisseaux: 'ships',
  boutique: 'shop',
  histoire: 'story',
  passes: 'past',
  prochainement: 'upcoming',
  casse: 'break',
  raffinage: 'refining',
  'mes-raffinages': 'my-refining',
  partage: 'split',
  armes: 'weapons',
  boucliers: 'shields',
  couches: 'layers',
  deflexion: 'deflection',
  historique: 'history',
  labo: 'lab',
  marqueurs: 'markers',
  tactique: 'tactics',
  classement: 'ranking',
  froid: 'cold',
  temps: 'timing',
  trois: 'three',
  calcul: 'calculator',
  parcours: 'path',
  pieges: 'pitfalls',
  vocabulaire: 'glossary',
  'tetes-s0': 'heads-s0',
  'tetes-s1': 'heads-s1',
  'tetes-s2': 'heads-s2',
  'modules-actifs': 'active-modules',
  'modules-passifs': 'passive-modules',
  cuves: 'pods',
  outils: 'tools',
  tenues: 'suits',
}

// null when the query is already in English; `page` is the path without the language
export function englishQuery(page: string, query: URLSearchParams): URLSearchParams | null {
  let changed = false
  const out = new URLSearchParams()
  const values = PAGE[page] ?? {}
  const pairs = [...query].map(([k, v]) => {
    // the armor and weapon lists called their sets / single pieces switch « view », a name the layout took over
    const key = (page === '/gear' || page === '/weapons') && k === 'view' && v === 'pieces' ? 'show' : (KEYS[k] ?? k)
    return { key, value: values[key]?.[v] ?? ANY[key]?.[v] ?? v, renamed: key !== k, same: key === k && (values[key]?.[v] ?? ANY[key]?.[v]) == null }
  })
  for (const p of pairs) {
    if (!p.same) changed = true
    // when both the old and the new name are there, the new one wins
    if (p.renamed && pairs.some((o) => !o.renamed && o.key === p.key)) continue
    out.append(p.key, p.value)
  }
  return changed ? out : null
}
