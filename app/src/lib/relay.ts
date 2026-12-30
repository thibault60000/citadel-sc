import { siteRules } from './site-rules'

// hosts /api/relay may fetch for the data repository's tools; RELAY_HOSTS (comma separated) replaces the list
export function relayHosts(env = process.env.RELAY_HOSTS): Set<string> {
  return new Set(
    env
      ? env
          .split(',')
          .map((h) => h.trim())
          .filter(Boolean)
      : (siteRules().relais?.hotes ?? []),
  )
}

export const relayAgent = () => siteRules().relais?.agent ?? 'LaCitadelle (+https://www.citadelsc.com)'
