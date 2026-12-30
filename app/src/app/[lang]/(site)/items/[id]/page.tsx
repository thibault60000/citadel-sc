import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link from '@/components/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { WikeloCard } from '@/components/cards'
import { ItemHero } from '@/components/item-hero'
import { Obtain, hasObtain } from '@/components/obtain'
import { WhereToFind, hasWhere } from '@/components/where'
import { Icon } from '@/components/icon'
import { item, itemUsage, prose } from '@/lib/data'
import { itemSources } from '@/lib/wikelo/sources'
import { blueprintHref, commodityHref, gearHref, itemTwin, miningHref, oreHref, partHref, shipHref, twinNames } from '@/lib/links'
import { itemType, nb, rarity } from '@/lib/ui'
import { SourceLinks } from '@/components/source-links'
import { uexLink } from '@/lib/source-links'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { gameName, otherName } from '@/lib/game-name'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const it = item((await params).id)
  if (!it) return { title: t('Objet') }
  const name = gameName(it.name, it.nameFr)
  const kind = itemType(it.type)
  const intro =
    t(prose(`item:${it.id}`)) ?? (kind ? t('{name}, {kind} dans Star Citizen.', { name, kind: kind.toLowerCase() }) : t('{name} dans Star Citizen.', { name }))
  return pageMeta({
    title: t('{name} : où le trouver — Star Citizen', { name }),
    description: `${intro} ${t('Lieux, boutiques, contrats et échanges Wikelo qui le demandent ou le donnent.')}`,
    path: `/items/${it.id}`,
    image: it.image,
  })
}

export default async function ItemPage({ params }: Props) {
  await initLang()
  const id = (await params).id
  const it = item(id)
  if (!it) notFound()
  // ships, guns, armour, ship parts and ores have their own sheet, which shows their Wikelo trades too
  const own = itemTwin(it.name, it.nameFr, it.id)
  if (own) permanentRedirect(own)
  const { asks, gives } = itemUsage(id)
  const names = twinNames(it.name, it.nameFr)
  const twin = [
    ...names.map((n) => [shipHref(n), t('Fiche du vaisseau')] as const),
    ...names.map((n) => [miningHref(n), t('Fiche du matériel de minage')] as const),
    ...names.map((n) => [gearHref(n), t('Fiche équipement')] as const),
    ...names.map((n) => [partHref(n), t('Fiche du composant')] as const),
    ...names.map((n) => [oreHref(n), t('Fiche minerai : où le miner')] as const),
    ...names.map((n) => [commodityHref(n), t('Fiche commerce : prix')] as const),
    ...names.map((n) => [blueprintHref(n), t('Plan de fabrication')] as const),
  ].filter((x, i, all): x is readonly [string, string] => Boolean(x[0]) && all.findIndex((y) => y[0] === x[0]) === i)

  return (
    <>
      <WidePage />
      <Breadcrumbs
        trail={[
          ['Wikelo', '/wikelo'],
          [gameName(it.name, it.nameFr), `/items/${id}`],
        ]}
      />
      <Link className="back" href="/wikelo">
        ← Wikelo
      </Link>
      <ItemHero
        edge="var(--green)"
        image={it.image}
        alt={gameName(it.name, it.nameFr)}
        icon="i-box"
        plate={it.type ? itemType(it.type) : null}
        maker={it.manufacturer && it.manufacturer !== 'Unknown' ? it.manufacturer : null}
        title={gameName(it.name, it.nameFr)}
        sub={otherName(it.name, it.nameFr) ? it.name : null}
        meta={rarity(it.rarity) ? <span className={`chip ${rarity(it.rarity)!.tone}`}>{rarity(it.rarity)!.label}</span> : null}
        prices={[
          ...(asks.length ? [{ label: t('Wikelo en réclame'), value: asks.length, unit: asks.length > 1 ? t('échanges') : t('échange') }] : []),
          ...(gives.length ? [{ label: t('Wikelo en donne'), value: gives.length, unit: gives.length > 1 ? t('échanges') : t('échange') }] : []),
        ]}
        actions={
          twin.length ? (
            <div role="group" aria-label={t('Ses autres fiches')}>
              {twin.map(([href, label]) => (
                <Link key={href} href={href} className="shx-act">
                  {label} →
                </Link>
              ))}
            </div>
          ) : null
        }
        fine={<SourceLinks links={[uexLink('items', it.name, `item-${it.id}`, t('Prix relevés par les joueurs'))]} />}
      />

      {it.specs?.length ? (
        <Section id="stats" title={t('Caractéristiques')}>
          <dl className="specs panel item-specs">
            {it.specs.map((x) => (
              <div key={x.label} style={{ display: 'contents' }}>
                <dt>{t(x.label)}</dt>
                <dd>{x.value}</dd>
              </div>
            ))}
          </dl>
        </Section>
      ) : null}

      <Section id="where" title={t('Où le trouver')}>
        <div className="panel" style={{ padding: 22 }}>
          <Obtain name={it.name} />
          <WhereToFind it={it} />
          {itemSources(it.id).length || it.places.length || it.acquisition.missions.length ? null : (
            <p className="isrc-none">
              <Icon name="i-alert" size={16} />
              <span>
                {hasObtain(it.name) || hasWhere(it)
                  ? t('Pas encore de lieu précis et fiable pour cet objet : seulement la façon de l’obtenir ci-dessus.')
                  : t('Pas encore de lieu précis et fiable pour cet objet.')}{' '}
                {t('On le complète dès qu’il est confirmé en jeu.')}
              </span>
            </p>
          )}
        </div>
      </Section>

      {asks.length ? (
        <Section id="wikelo-asks" eyebrow={t('Wikelo en veut')} amber title={t('Utilisé dans {n}', { n: nb(asks.length, 'échange') })}>
          <div className="grid">
            {asks.map((c) => (
              <WikeloCard key={c.id} c={c} />
            ))}
          </div>
        </Section>
      ) : null}
      {gives.length ? (
        <Section id="wikelo" title={t('Obtenu chez Wikelo')}>
          <div className="grid">
            {gives.map((c) => (
              <WikeloCard key={c.id} c={c} />
            ))}
          </div>
        </Section>
      ) : null}
    </>
  )
}
