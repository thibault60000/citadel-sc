// page kinds group sheets ("/ships/:fiche" counts every ship sheet) for the dashboard's « pages les plus vues »
// the full address stays in $pathname
import { appOf } from '../apps'

const FIXED = new Set([
  '/contracts/scenarios',
  '/contracts/reputations',
  '/guides/armor',
  '/guides/pledges',
  '/trade/promos',
  '/guides/emissions',
  '/guides/shortcuts',
  '/mining/gear',
])
const NESTED = ['/mining/gear/', '/gear/set/', '/events/guide/', '/events/past/']

export function pageType(path: string): string {
  if (path === '/' || FIXED.has(path)) return path
  const nested = NESTED.find((p) => path.startsWith(p))
  if (nested) return `${nested}:fiche`
  const parts = path.split('/').filter(Boolean)
  return parts.length === 1 ? `/${parts[0]}` : `/${parts[0]}/:fiche`
}

// page view props (kind, launcher app and sector, address filters)
export function pageProps(path: string, query: URLSearchParams) {
  const app = appOf(path, query.get('kind'))
  return {
    page_type: pageType(path),
    app: app?.label ?? null,
    sector: app?.sector.label ?? null,
    filters: [...new Set([...query.keys()])].filter((k) => k !== '_rsc').sort(),
  }
}
