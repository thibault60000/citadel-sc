// the game names ships by the maker's four-letter code (ANVL_Arrow). The site stores that slug everywhere (fleet,
// carts, shared links) but shows the maker's name in addresses (/ships/anvil-arrow). Old addresses redirect for good
// in src/proxy.ts, which imports this module, so no data is read here

// the codes whose name differs from the code (ARGO, BANU, MISC, RSI stay as they are)
const MAKER_URL: Record<string, string> = {
  aegs: 'aegis',
  anvl: 'anvil',
  cnou: 'consolidated-outland',
  crus: 'crusader',
  drak: 'drake',
  espr: 'esperia',
  gama: 'gatac',
  glsn: 'greys-market',
  grin: 'greycat',
  krig: 'kruger',
  mrai: 'mirai',
  orig: 'origin',
  tmbl: 'tumbril',
  vncl: 'vanduul',
  xian: 'aopoa',
  xnaa: 'aopoa',
}

// "anvl-arrow" -> "anvil-arrow"
export function shipUrlSlug(slug: string) {
  const i = slug.indexOf('-')
  if (i < 0) return slug
  const maker = MAKER_URL[slug.slice(0, i)]
  return maker ? `${maker}${slug.slice(i)}` : slug
}

// ships the game renamed (the 4.10.3 « Gold Standard » remakes take a _GS class), old slug -> new. Old addresses
// redirect for good (src/proxy.ts), saved fleets take the new slug (lib/fleet/model.ts), ship() answers the old slug
// too. Remove an entry if the data brings that slug back
export const RENAMED_SHIPS: Record<string, string> = {
  'aegs-hammerhead': 'aegs-hammerhead-gs',
  'rsi-constellation-andromeda': 'rsi-constellation-andromeda-gs',
  'rsi-constellation-aquila': 'rsi-constellation-aquila-gs',
  'rsi-constellation-taurus-military': 'rsi-constellation-taurus-gs-military',
  // the Emerald edition of the first Phoenix, which the game keeps
  'rsi-constellation-phoenix-emerald': 'rsi-constellation-phoenix',
}

// from a slug or an address (aegs-hammerhead, aegis-hammerhead)
export const renamedShip = (slug: string): string | undefined =>
  RENAMED_SHIPS[slug] ?? Object.entries(RENAMED_SHIPS).find(([old]) => shipUrlSlug(old) === slug)?.[1]

// /ships/anvl-arrow or a renamed ship -> the new path; null when it is already new
const OLD = new RegExp(`^/(ships)/(${Object.keys(MAKER_URL).join('|')})-([^/]+)$`)
export function newShipPath(path: string) {
  const renamed = /^\/ships\/([^/]+)$/.exec(path)
  const now = renamed ? renamedShip(renamed[1]) : undefined
  if (now) return `/ships/${shipUrlSlug(now)}`
  const m = OLD.exec(path)
  return m ? `/${m[1]}/${MAKER_URL[m[2]]}-${m[3]}` : null
}
