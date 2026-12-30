import type { MetadataRoute } from 'next'
import { conceptShips, crafting, gearSets, guides, pastEvents, mining, ships, starmap, trade, wikelo } from '@/lib/data'
import { ZONES } from '@/lib/contested/zones'
import { GUIDES } from '@/lib/guides/content'
import { expos } from '@/lib/events/expo'
import { gearEntries } from '@/lib/mining/gear'
import { SITE_URL, languageAlternates } from '@/lib/seo'
import { shipUrlSlug } from '@/lib/ships/url'
import { itemTwin } from '@/lib/links'

// one file per section (src/app/sitemap/[file]/route.ts, listed by src/app/sitemap.xml/route.ts) so Search Console
// shows how far each is indexed. lastModified only on pages that follow the daily prices, since the build date would
// mark every page changed at each deploy. Gear pieces and contracts are left out to spend search engines' visits on
// the pages people look for (a thousand near-alike contract sheets held back the rest); links still reach them
export const SITEMAP_SECTIONS = ['pages', 'ships', 'gear', 'crafting', 'contracts', 'world'] as const
type SitemapSection = (typeof SITEMAP_SECTIONS)[number]

const url = (path: string, priority: number, changeFrequency: 'daily' | 'weekly' = 'weekly') => {
  const fetched = trade().fetched
  const priced = fetched ? new Date(fetched * 1000) : undefined
  return {
    url: `${SITE_URL}${path}`,
    changeFrequency,
    priority,
    ...(changeFrequency === 'daily' && priced ? { lastModified: priced } : {}),
    // hreflang alternates; French is the address without prefix
    alternates: { languages: Object.fromEntries(Object.entries(languageAlternates(path)).map(([k, v]) => [k, `${SITE_URL}${v}`])) },
  }
}

const BUILDERS: Record<SitemapSection, () => MetadataRoute.Sitemap> = {
  pages: () => [
    url('/', 1, 'daily'),
    ...['/play', '/events', '/contracts', '/routes', '/trade'].map((p) => url(p, 0.9, 'daily')),
    // people search for these once 5.0 opens the game's live data
    ...['/companion', '/companion/telemetry'].map((p) => url(p, 0.9)),
    ...[
      '/ships',
      '/ships/modules',
      '/compare',
      '/rental',
      '/wikelo',
      '/wikelo/inventory',
      '/ccu-chains',
      '/gear',
      '/weapons',
      '/components',
      '/minerals',
      '/mining/gear',
      '/salvage/gear',
      '/guides',
      '/guides/shortcuts',
      '/guides/alpha-5',
      '/guides/emissions',
      '/guides/armor',
      '/guides/pledges',
      '/trade/promos',
      '/contracts/scenarios',
      '/contracts/reputations',
      '/contested-zones',
      '/timers',
      '/citadle',
      '/fragment',
      '/echo',
      '/cargo',
      '/mining/calculator',
      '/legal',
      '/privacy',
      '/terms',
      '/crafting',
      '/map',
      '/map/nyx-i/biomes',
      '/credits',
      '/changelog',
      '/patch-notes',
      '/funding',
      '/jump-point',
    ].map((p) => url(p, 0.8)),
    ...ZONES.map((z) => url(`/contested-zones/${z.slug}`, 0.7)),
    ...guides().map((g) => url(`/events/guide/${g.key}`, 0.8, 'daily')),
    ...pastEvents().map((e) => url(`/events/past/${e.key}`, 0.5)),
    ...expos().map((e) => url(`/events/expo/${e.key}`, 0.8, 'daily')),
    ...GUIDES.map((g) => url(`/guides/${g.slug}`, 0.7)),
  ],
  ships: () => [...ships().map((s) => url(`/ships/${shipUrlSlug(s.slug)}`, 0.7)), ...conceptShips().map((s) => url(`/ships/${shipUrlSlug(s.slug)}`, 0.5))],
  gear: () => [
    ...[...gearSets('armor'), ...gearSets('weapon')].map((s) => url(`/gear/set/${s.slug}`, 0.6)),
    ...gearEntries().map((e) => url(`/mining/gear/${e.slug}`, 0.5)),
  ],
  crafting: () => crafting().blueprints.map((b) => url(`/crafting/${b.slug}`, 0.5)),
  contracts: () => [
    ...wikelo().contracts.map((c) => url(`/wikelo/${c.id}`, 0.7)),
    ...Object.values(wikelo().items)
      .filter((i) => !itemTwin(i.name, i.nameFr, i.id))
      .map((i) => url(`/items/${i.id}`, 0.5)),
  ],
  world: () => [
    ...[...starmap().bodies, ...starmap().places].map((x) => url(`/map/${x.slug}`, 0.5)),
    ...trade().commodities.map((c) => url(`/trade/${c.slug}`, 0.6, 'daily')),
    ...mining().ores.map((o) => url(`/minerals/${o.slug}`, 0.6)),
  ],
}

const sitemapSection = (section: SitemapSection): MetadataRoute.Sitemap => BUILDERS[section]()
export const sitemapAll = (): MetadataRoute.Sitemap => SITEMAP_SECTIONS.flatMap(sitemapSection)
export const isSitemapSection = (id: string): id is SitemapSection => (SITEMAP_SECTIONS as readonly string[]).includes(id)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function sitemapXml(section: SitemapSection): string {
  const rows = sitemapSection(section).map((e) =>
    [
      '<url>',
      `<loc>${esc(e.url)}</loc>`,
      ...Object.entries(e.alternates?.languages ?? {}).map(
        ([lang, href]) => `<xhtml:link rel="alternate" hreflang="${esc(lang)}" href="${esc(String(href))}" />`,
      ),
      e.lastModified ? `<lastmod>${new Date(e.lastModified).toISOString()}</lastmod>` : '',
      e.changeFrequency ? `<changefreq>${e.changeFrequency}</changefreq>` : '',
      e.priority !== undefined ? `<priority>${e.priority}</priority>` : '',
      '</url>',
    ].join(''),
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...rows,
    '</urlset>',
    '',
  ].join('\n')
}
