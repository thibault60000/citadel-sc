import { SITEMAP_SECTIONS } from '@/lib/sitemap'
import { SITE_URL } from '@/lib/seo'

// the sitemap index given to search engines and robots.txt, one file per section behind it
export const dynamic = 'force-static'

export function GET() {
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...SITEMAP_SECTIONS.map((id) => `<sitemap><loc>${SITE_URL}/sitemap/${id}.xml</loc></sitemap>`),
    '</sitemapindex>',
    '',
  ].join('\n')
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } })
}
