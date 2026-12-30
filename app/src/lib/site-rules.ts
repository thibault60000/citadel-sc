// the gate's lists, robots.txt groups, extra headers and root files are site settings kept with the data
// (site/garde.json, site/racine/), read once per server: they only change with a deploy
import fs from 'node:fs'
import path from 'node:path'
import { dataPath, readData } from './data-dir'

export type LongLimits = Partial<Record<'page' | 'api' | 'paced' | 'prefetch' | 'img', { heure?: number; jour?: number }>>

export type SiteRulesFile = {
  // user agent patterns (regular expressions, case ignored)
  refuses?: string[]
  mesures?: string[]
  scripts?: string[]
  bienvenus?: string[]
  robots?: { userAgent: string | string[]; allow?: string | string[]; disallow?: string | string[] }[]
  relais?: { hotes?: string[]; agent?: string }
  entetes?: { key: string; value: string }[]
  meta?: Record<string, string>
  console?: { style: string; texte: string }[]
  // keys the desktop app signs its calls with (src/lib/desktop/sign.ts), the newest first
  app?: { cles?: string[] }
  // requests per address an hour and a day (src/lib/guard.ts longVerdict)
  limites?: LongLimits
  // domains a welcome agent's address must resolve to before a long pace spares it (src/lib/crawler.ts)
  moteurs?: string[]
  // addresses of the crawler trap (src/lib/guard.ts trapPaths)
  piege?: string[]
}

let rules: SiteRulesFile | undefined
export const siteRules = (): SiteRulesFile => (rules ??= readData<SiteRulesFile>('site/garde.json', {}))

// who runs the site: the owner's address (roles), the public contact, the data repository (private pages' links)
type SiteOwner = { email?: string; contact?: string; depot?: string }
let owner: SiteOwner | undefined
export const siteOwner = (): SiteOwner => (owner ??= readData<SiteOwner>('site/proprietaire.json', {}))

const ROOT = 'site/racine'
let rootFiles: Set<string> | undefined

// every file under site/racine, as the address it answers ("/.well-known/x.json")
function listRoot(): Set<string> {
  const out = new Set<string>()
  const walk = (dir: string, prefix: string) => {
    for (const e of fs.readdirSync(/* turbopackIgnore: true */ dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(dir, e.name), `${prefix}/${e.name}`)
      else out.add(`${prefix}/${e.name}`)
    }
  }
  try {
    walk(dataPath(ROOT), '')
  } catch {
    // no such folder: nothing extra at the root
  }
  return out
}

const TYPES: Record<string, string> = { '.txt': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8' }

export function rootFile(pathname: string): { body: string; type: string } | null {
  rootFiles ??= listRoot()
  if (!rootFiles.has(pathname)) return null
  return {
    body: fs.readFileSync(/* turbopackIgnore: true */ dataPath(ROOT, pathname), 'utf8'),
    type: TYPES[path.extname(pathname)] ?? 'text/plain; charset=utf-8',
  }
}
