import { DataBackup } from '@/components/data-backup'
import { CartClear } from '@/components/cart-buttons'
import { CartPlanner } from '@/components/cart-planner'
import { cartStarts } from '@/lib/cart/starts'
import type { MapSystem } from '@/lib/cart/types'
import { starmap } from '@/lib/data'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'

export const generateMetadata = staticMeta(() => ({
  title: t('Panier / Itinéraire'),
  description: t(
    'Vaisseaux, armures, armes et outils de minage : choisis où les acheter et suis l’itinéraire le moins cher ou le plus rapide, étape par étape sur la carte.',
  ),
  path: '/cart',
}))

// live systems as the route map draws them, plus the planets a run can start from
function mapData() {
  const { systems, bodies, places } = starmap()
  // "Hurston Lagrange Point 1 · Hurston" -> 1
  const lagrange = (p: (typeof places)[number]) => Number(/Lagrange Point (\d)/.exec(p.where)?.[1]) || null
  const live = systems.filter((s) => s.live)
  const map: MapSystem[] = live.map((s) => ({
    slug: s.slug,
    name: s.name,
    color: s.color,
    bodies: bodies
      .filter((b) => b.system === s.name && (b.kind === 'planet' || b.kind === 'moon'))
      .map((b) => ({
        slug: b.slug,
        name: b.name,
        kind: b.kind as 'planet' | 'moon',
        parent: b.parent,
        angle: b.angle,
        ring: b.ring,
        image: b.image,
      })),
    places: places
      .filter((p) => p.system === s.name)
      .map((p) => ({
        slug: p.slug,
        name: p.name,
        kind: p.kind,
        body: p.body,
        where: lagrange(p) ? t('Point de Lagrange {n} · {body}', { n: lagrange(p), body: bodies.find((b) => b.slug === p.body)?.name ?? p.where }) : p.where,
        lp: lagrange(p),
        gate: p.body ? null : (/^(\w+) Gateway \(/.exec(p.name)?.[1] ?? null),
        services: (Object.keys(p.services) as (keyof typeof p.services)[]).filter((k) => p.services[k]),
      })),
  }))
  const starts = cartStarts()
  return { map, starts }
}

export default async function CartPage() {
  await initLang()
  const { map, starts } = mapData()
  return (
    <>
      <WidePage />
      <header className="page-head page-head-row">
        <div>
          <p className="eyebrow">{t('Achats')}</p>
          <h1>{t('Panier / Itinéraire')}</h1>
        </div>
        <CartClear />
      </header>
      <CartPlanner starts={starts} systems={map} />
      <DataBackup groups={['cart']} what={t('ton panier et tes préférences d’itinéraire')} />
    </>
  )
}
