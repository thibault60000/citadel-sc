// a search engine says who it is in its user agent, which any script can copy. Its address tells the truth: it
// resolves to the engine's domain, and that name resolves back to the same address (the check Google and Bing
// document). Asked only of a welcome agent over a long pace, kept a day per address
import dns from 'node:dns/promises'
import { siteRules } from './site-rules'

const DOMAINS = ['googlebot.com', 'google.com', 'search.msn.com', 'applebot.apple.com', 'yandex.com', 'yandex.net', 'yandex.ru']
const DAY = 86_400_000
const known = new Map<string, { ok: boolean; at: number }>()

const within = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('dns')), ms))])

export async function verifiedCrawler(ip: string, domains = siteRules().moteurs ?? DOMAINS, now = Date.now()): Promise<boolean> {
  const hit = known.get(ip)
  if (hit && now - hit.at < DAY) return hit.ok
  let ok = false
  try {
    for (const name of await within(dns.reverse(ip), 2000)) {
      if (!domains.some((d) => name === d || name.endsWith(`.${d}`))) continue
      const back = await within(dns.lookup(name, { all: true }), 2000)
      if (back.some((a) => a.address === ip)) {
        ok = true
        break
      }
    }
  } catch {
    // no reverse name or a slow resolver: not proven, the pace applies
  }
  if (known.size > 10_000) known.clear()
  known.set(ip, { ok, at: now })
  return ok
}
