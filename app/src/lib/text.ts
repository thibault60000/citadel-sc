// fixes French strings from the game's community translation; shared with the data repository and the
// pages so old snapshots read right too

// accented capitals leak inside words: "TungstÈne", "matÉriaux recyclÉs", "DÉchet", "ÉlÉgant"
function fixCase(s: string): string {
  return s
    .replace(/(?<=\p{Ll})[À-ÖØ-Þ]/gu, (c) => c.toLowerCase())
    .replace(/(?<!\p{L})(\p{Lu})([À-ÖØ-Þ])(?=\p{Ll})/gu, (_, a: string, b: string) => a + b.toLowerCase())
}

// typos of the translation seen on the site
const TYPOS: [RegExp, string][] = [
  [/\bEffecturer\b/g, 'Effectuer'],
  [/\beffecturer\b/g, 'effectuer'],
  [/\bberyl\b/g, 'béryl'],
  [/\bPrestataires Indépendant\b/g, 'Prestataires Indépendants'],
  [/\bAggresseur/g, 'Agresseur'],
  [/\bcontruire\b/g, 'construire'],
  [/\bmoyen du rendre\b/g, 'moyen de le rendre'],
  [/^Prêt pour RAFT\s?\?$/, 'Prêt pour le RAFT ?'],
  [/^Prowler Plus Utility$/, 'Prowler plus utilitaire'],
  [/^Glace Pressurisée$/, 'Glace pressurisée'],
  [/^Vaisseau Fortune pour vous$/, 'Vaisseau Fortune pour toi'],
]

export function fixFr(s: string): string
export function fixFr<T extends null | undefined>(s: string | T): string | T
export function fixFr(s: string | null | undefined): string | null | undefined {
  if (!s) return s
  let out = fixCase(s)
  for (const [re, to] of TYPOS) out = out.replace(re, to)
  return out
}

// ship roles: the game mixes english ("Light Fighter") and french with odd casing ("Chasseur Lourd", "Recycleur LÉger")
const ROLE: Record<string, string> = {
  'light fighter': 'chasseur léger',
  'medium fighter': 'chasseur moyen',
  'heavy fighter': 'chasseur lourd',
  'stealth fighter': 'chasseur furtif',
  'snub fighter': 'chasseur parasite',
  interceptor: 'intercepteur',
  bomber: 'bombardier',
  'stealth bomber': 'bombardier furtif',
  'medium bomber': 'bombardier moyen',
  'heavy bomber': 'bombardier lourd',
  'gun ship': 'canonnière',
  gunship: 'canonnière',
  'heavy gunship': 'canonnière lourde',
  cannonière: 'canonnière',
  'cannonière lourd': 'canonnière lourde',
  'canonnière lourd': 'canonnière lourde',
  racing: 'course',
  medical: 'médical',
  expedition: 'expédition',
  pathfinder: 'éclaireur',
  starter: 'débutant',
  démarrage: 'débutant',
  mining: 'minage',
  'light mining': 'minage léger',
  'medium mining': 'minage moyen',
  'heavy mining': 'minage lourd',
  cargo: 'fret',
  freight: 'fret',
  'light freight': 'fret léger',
  'medium freight': 'fret moyen',
  'heavy freight': 'fret lourd',
  salvage: 'salvage',
  'light salvage': 'salvage léger',
  'medium salvage': 'salvage moyen',
  'heavy salvage': 'salvage lourd',
  recycleur: 'salvage',
  'recycleur léger': 'salvage léger',
  'recycleur moyen': 'salvage moyen',
  'recycleur lourd': 'salvage lourd',
  recyclage: 'salvage',
  'recyclage léger': 'salvage léger',
  'recyclage moyen': 'salvage moyen',
  'recyclage lourd': 'salvage lourd',
  'luxury touring': 'tourisme de luxe',
  touring: 'tourisme',
  'données moyen': 'transport de données',
  'medium data': 'transport de données',
  'science léger': 'science',
  dropship: 'vaisseau de débarquement',
  'multi-usage': 'polyvalent',
  'multi-role': 'polyvalent',
  passenger: 'passager',
  frigate: 'frégate',
  'light refuel': 'ravitaillement léger',
  'heavy refuel': 'ravitaillement lourd',
  'troop transport': 'transport de troupes',
  'vehicle transport': 'transport de véhicules',
  'light tank': 'char léger',
  'heavy tank': 'char lourd',
  modular: 'modulaire',
  generalist: 'généraliste',
  reporting: 'journalisme',
}

export function shipRole(r: string | null): string | null {
  if (!r) return r
  return r
    .split(/\s*\/\s*/)
    .map((part) => {
      const p = fixCase(part.trim())
      const v = ROLE[p.toLowerCase()] ?? p.toLowerCase()
      return v.charAt(0).toUpperCase() + v.slice(1)
    })
    .join(' / ')
}
