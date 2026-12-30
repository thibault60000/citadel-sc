import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'
import { siteRules } from '@/lib/site-rules'
import { trapPaths } from '@/lib/guard'

export default function robots(): MetadataRoute.Robots {
  // the crawler trap is forbidden in every group: a robot only reads the group that names it
  const trap = trapPaths()
  const groups = [...(siteRules().robots ?? []), { userAgent: '*', allow: '/', disallow: ['/api/', '/search', '/account'] }]
  return {
    rules: groups.map((g) => ({ ...g, disallow: [...[g.disallow ?? []].flat(), ...trap] })),
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
