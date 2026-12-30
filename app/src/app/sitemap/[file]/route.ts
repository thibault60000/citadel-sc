import { SITEMAP_SECTIONS, isSitemapSection, sitemapXml } from '@/lib/sitemap'

// /sitemap/<section>.xml (src/lib/sitemap.ts); a metadata sitemap.ts could not share /sitemap.xml with the index
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return SITEMAP_SECTIONS.map((id) => ({ file: `${id}.xml` }))
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = (await params).file.replace(/\.xml$/, '')
  if (!isSitemapSection(id)) return new Response('Not found', { status: 404 })
  return new Response(sitemapXml(id), { headers: { 'content-type': 'application/xml; charset=utf-8' } })
}
