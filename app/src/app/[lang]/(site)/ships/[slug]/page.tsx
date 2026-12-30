import type { Metadata } from 'next'
import { TelemetryCta } from '@/components/telemetry-cta'
import { notFound } from 'next/navigation'
import { ShipSheet } from '@/components/ship-sheet'
import { ConceptSheet } from '@/components/concept-sheet'
import { concept, ship, shipImage } from '@/lib/data'
import { pageMeta } from '@/lib/seo'
import { conceptNote } from '@/lib/ships/concepts'
import { career, nb, num } from '@/lib/ui'
import { shipUrlSlug } from '@/lib/ships/url'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const slug = (await params).slug
  const s = ship(slug)
  const c = s ? undefined : concept(slug)
  const out = c ? conceptNote(c.className)?.released : undefined
  if (c)
    return pageMeta({
      title: out
        ? t('{name} : vaisseau de SC en jeu depuis la {patch}, 3D et ce qu’il fait', { name: c.name, patch: out.patch })
        : t('{name} : vaisseau en concept de SC, 3D et ce qu’il pourra faire', { name: c.name }),
      description: c.description ?? t('{name} : vaisseau en concept de SC, sa maquette 3D, ses chiffres annoncés et son prix.', { name: c.name }),
      path: `/ships/${shipUrlSlug(c.slug)}`,
      image: shipImage(c),
    })
  if (!s) return { title: t('Vaisseau') }
  const facts = [
    career(s.career) ?? t(s.role),
    s.crew.max ? nb(s.crew.max, 'place') : null,
    s.cargo ? t('{n} SCU de cargo', { n: num(s.cargo) }) : null,
    s.dps.pilot ? t('{n} DPS pilote', { n: num(s.dps.pilot) }) : null,
    s.buy[0] ? t('en vente à partir de {price} aUEC', { price: num(s.buy[0].price) }) : null,
  ].filter(Boolean)
  return pageMeta({
    title: t('{name} : stats, armement et prix — Star Citizen', { name: s.name }),
    description: t('{name} dans Star Citizen : {facts}. Armement, composants, vitesses, bouclier et où l’acheter en jeu.', {
      name: `${s.name}${s.manufacturer ? ` (${s.manufacturer})` : ''}`,
      facts: facts.join(', '),
    }),
    path: `/ships/${shipUrlSlug(s.slug)}`,
    image: shipImage(s),
  })
}

export default async function ShipPage({ params }: Props) {
  await initLang()
  const slug = (await params).slug
  const s = ship(slug)
  if (s)
    return (
      <>
        <ShipSheet s={s} />
        <TelemetryCta from="ship" compact title={t('Ton {name} en direct, en widgets et en 3D', { name: s.name })} />
      </>
    )
  const c = concept(slug)
  if (!c) notFound()
  return <ConceptSheet s={c} />
}
