import { SITE_NAME, SITE_URL, clip } from '@/lib/seo'
import type { Ship } from '@/lib/ships/types'
import type { PlayGuide } from '@/lib/guides/content'
import { localePath } from '@/i18n/config'
import { currentLang, t } from '@/i18n/runtime'

const abs = (src: string | null | undefined) => (src ? (src.startsWith('/') ? `${SITE_URL}${src}` : src) : undefined)
const pageUrl = (path: string) => `${SITE_URL}${localePath(currentLang(), path)}`

// "<" escaped so a name can never close the script element
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}

// a ship as a product, which search engines quote (no offer, prices are in game money)
export function ShipLd({ s, image, path }: { s: Ship; image: string | null; path: string }) {
  const prop = (name: string, value: number | string | null | undefined, unit?: string) =>
    value == null || value === '' ? [] : [{ '@type': 'PropertyValue', name, value, ...(unit ? { unitText: unit } : {}) }]
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: s.name,
        url: pageUrl(path),
        category: [s.career, s.role].filter(Boolean).join(' · ') || undefined,
        ...(s.manufacturer ? { brand: { '@type': 'Brand', name: s.manufacturer } } : {}),
        ...(s.description ? { description: clip(s.description, 300) } : {}),
        ...(image ? { image: abs(image) } : {}),
        additionalProperty: [
          ...prop('Size', s.size),
          ...prop('Crew (max)', s.crew.max),
          ...prop('Cargo', s.cargo, 'SCU'),
          ...prop('Mass', s.mass, 'kg'),
          ...prop('Length', s.dims?.length, 'm'),
          ...prop('SCM speed', s.speed?.scm, 'm/s'),
          ...(s.msrp ? prop('Pledge price', s.msrp, 'USD') : []),
        ],
      }}
    />
  )
}

export function FaqLd({ items }: { items: { q: string; a: string }[] }) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
      }}
    />
  )
}

export function GuideLd({
  g,
  title,
  summary,
  steps,
  path,
}: {
  g: PlayGuide
  title: string
  summary: string
  steps: { name: string; text: string }[]
  path: string
}) {
  const publisher = { '@type': 'Organization', name: SITE_NAME, url: SITE_URL }
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Article',
            headline: title,
            description: clip(summary),
            image: abs(g.cover),
            inLanguage: currentLang(),
            mainEntityOfPage: pageUrl(path),
            author: publisher,
            publisher,
          },
          {
            '@type': 'HowTo',
            name: title,
            description: clip(summary),
            step: steps.map((x, i) => ({ '@type': 'HowToStep', position: i + 1, name: x.name, text: x.text })),
          },
        ],
      }}
    />
  )
}

// a page's path under the home, shown as a trail in search results
export function Breadcrumbs({ trail }: { trail: [name: string, path: string][] }) {
  const items = [[t('Accueil'), '/'] as [string, string], ...trail].map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: `${SITE_URL}${localePath(currentLang(), path)}`,
  }))
  const data = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items }
  return <JsonLd data={data} />
}
