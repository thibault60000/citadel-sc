import type { Metadata } from 'next'
import { Armada } from '@/components/armada/armada'
import { MoreLink } from '@/components/link'
import type { ArmadaShip } from '@/lib/armada/entries'
import { decodeScene } from '@/lib/armada/share'
import { conceptShips, shipMedia, ships } from '@/lib/data'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageMeta } from '@/lib/seo'
import { nb, shipSize } from '@/lib/ui'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

// a shared link carries the whole scene in `?d=`, read on the server so the preview names it
type Props = { searchParams: Promise<{ d?: string }> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  await initLang()
  const base = pageMeta({
    title: t('Armada : ta flotte SC à l’échelle, à composer et à partager'),
    description: t(
      'Tous les vaisseaux de ta flotte à la même échelle, sous l’angle de ton choix, avec leurs peintures officielles. Compose ta scène, déplace les vaisseaux, puis exporte l’image pour X, Reddit ou Discord.',
    ),
    path: '/fleet/chart',
  })
  const { d } = await searchParams
  if (!d) return base
  // named in the preview but kept out of search engines
  const shared = await decodeScene(d)
  const robots = { index: false, follow: false }
  if (!shared) return { ...base, robots }
  const who = shared.scene.title || (shared.owner ? t('La flotte de {owner}', { owner: shared.owner }) : t('Une flotte à l’échelle'))
  const title = `${who} · ${nb(shared.scene.extra.length, 'vaisseau', 'vaisseaux')}`
  return { ...base, title, robots, alternates: undefined, openGraph: { ...base.openGraph, title, url: undefined }, twitter: { ...base.twitter, title } }
}

export default async function ArmadaRoute({ searchParams }: Props) {
  await initLang()
  const { d } = await searchParams
  // concept ships are flagged, the browser renders them
  const concepts = new Set(conceptShips().map((s) => s.slug))
  const catalog: ArmadaShip[] = [...ships(), ...conceptShips()]
    .filter((s) => s.dims?.length)
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      maker: s.manufacturer,
      role: s.role ? t(s.role) : null,
      size: s.size,
      sizeLabel: shipSize(s.size),
      length: s.dims!.length,
      beam: s.dims!.beam || null,
      height: s.dims!.height || null,
      drawn: Boolean(shipMedia(s)),
      ...(concepts.has(s.slug) ? { concept: true } : {}),
    }))
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Mon hangar')} title={t('Armada')}>
        <p>
          <MoreLink href="/fleet">{t('Ma flotte')}</MoreLink>
        </p>
      </PageHead>
      <Armada catalog={catalog} shared={d ?? null} />
    </>
  )
}
