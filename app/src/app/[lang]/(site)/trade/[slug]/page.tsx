import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { CommodityThumb, family } from '@/components/commodity'
import { L, SpotTile } from '@/components/linked'
import { OreCredit, SpotBars } from '@/components/mining'
import { Pic } from '@/components/pic'
import { RouteToCart } from '@/components/cart-buttons'
import { routeItem } from '@/lib/cart/route-item'
import { commodityPic } from '@/components/commodity'
import { PriceChartButton } from '@/components/price-chart-button'
import { RankedSpots } from '@/components/ranked-spots'
import { commodity, commodityInfo, commodityPhoto, harvestFor, oreForCommodity, oreImageCredit, prose, trade } from '@/lib/data'
import { placeHref } from '@/lib/links'
import { GROUND_LABEL } from '@/lib/mining/harvest'
import { terminalKey, type Side } from '@/lib/prices/history'
import { crossReading, priceLevel, priceLevelLabel } from '@/lib/trade/plan'
import { RARITY_ORE, num, pct, reportedAgo } from '@/lib/ui'
import { pageMeta } from '@/lib/seo'
import { SourceLinks } from '@/components/source-links'
import { uexCommodityLink } from '@/lib/source-links'
import { Block, LayoutBar, PageLayout, Zone } from '@/components/page-layout'
import { t } from '@/i18n/runtime'
import { initLang } from '@/i18n/server'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const c = commodity((await params).slug)
  if (!c) return { title: t('Marchandise') }
  const buy = c.buy.length ? Math.min(...c.buy.map((x) => x.price)) : null
  const sell = c.sell.length ? Math.max(...c.sell.map((x) => x.price)) : null
  return pageMeta({
    title: t('{name} : prix d’achat et de vente — Star Citizen', { name: t(c.name) }),
    description: t('{name} dans Star Citizen : {buy}{sell}terminaux, routes commerciales et où le récolter.', {
      name: t(c.name),
      buy: buy != null ? t('achat dès {price} aUEC/SCU, ', { price: num(buy) }) : '',
      sell: sell != null ? t('revente jusqu’à {price} aUEC/SCU, ', { price: num(sell) }) : '',
    }),
    path: `/trade/${c.slug}`,
    image: commodityPhoto(c.slug),
  })
}

const FUEL_GUIDE = new Set(['hydrogen-fuel', 'quantum-fuel'])
// supplies a service bay draws on (lib/ships/resupply.ts); their page points at the bays guide
const BAY_SUPPLY = /^(hydrogen-fuel|quantum-fuel|recycled-material-composite|ship-ammunition-size-\d+|ship-(decoy|noise)-countermeasures)$/

const FLAGS: Record<string, string> = { mine: 'Minage', harvest: 'Récolte', buy: 'Achat', salvage: 'Salvage', loot: 'Butin', craft: 'Fabrication' }

export default async function CommodityPage({ params }: Props) {
  await initLang()
  const slug = (await params).slug
  const c = commodity(slug)
  if (!c) notFound()
  const info = commodityInfo(slug)
  // refined metals have no picture of their own, so they borrow their ore's
  const photo = commodityPhoto(slug)
  const o = oreForCommodity(slug)
  const credit = !info?.image && o ? oreImageCredit(o.slug) : undefined
  const harvest = harvestFor(slug)
  const { routes, fetched } = trade()
  const route = routes.find((r) => r.slug === slug)
  // a price nobody confirmed lately, or far from its recent average, stays listed with a warning
  const priceWarning = (s: (typeof c.buy)[number]) => {
    const label = t(priceLevelLabel(priceLevel(s, fetched)))
    if (!label) return null
    // the second source has read another price since
    if (crossReading(s, fetched) === 'moved') return t('{label} (un relevé plus récent indique {price} aUEC/SCU)', { label, price: num(s.check!.price) })
    return s.avg ? t('{label} (moyenne récente {price} aUEC/SCU)', { label, price: num(s.avg) }) : label
  }
  const old = (s: (typeof c.buy)[number]) => {
    const w = priceWarning(s)
    return w ? ` · ${w.toLowerCase()}` : ''
  }
  const when = (s: (typeof c.buy)[number]) => {
    const a = reportedAgo(s.seen)
    const confirmed = crossReading(s, fetched) === 'agree'
    if (!a && !confirmed) return null
    return (
      <em className={`spot-age is-${confirmed ? 'fresh' : a!.tone}`}>
        {a ? a.text : null}
        {confirmed ? (
          <span title={t('Même prix confirmé par un second relevé')}>
            {a ? ' · ' : ''}
            {t('recoupé')}
          </span>
        ) : null}
      </em>
    )
  }
  const how = (info?.flags ?? []).filter((f) => f.value === 'yes').map((f) => t(FLAGS[f.key] ?? f.key))
  // two terminals of one name in one place share a key, so neither gets a chart
  const chart = (side: Side, list: typeof c.buy) => {
    const keys = list.map((s) => terminalKey(c.slug, side, s.terminal, s.place))
    return (s: (typeof c.buy)[number], i: number) =>
      keys.indexOf(keys[i]) === keys.lastIndexOf(keys[i]) ? (
        <PriceChartButton
          kind="terminal"
          id={keys[i]}
          title={t(c.name)}
          sub={t(side === 'buy' ? 'Achat à {terminal}' : 'Vente à {terminal}', {
            terminal: s.place !== s.terminal ? `${s.terminal} (${s.place})` : s.terminal,
          })}
        />
      ) : null
  }
  const buyChart = chart('buy', c.buy)
  const sellChart = chart('sell', c.sell)
  const overall = <PriceChartButton kind="commodity" id={c.slug} title={t(c.name)} sub={t('Achat et vente, tous terminaux')} />

  return (
    <PageLayout id="commodity" label={t('les fiches marchandise')}>
      <>
        <WidePage />
        <Breadcrumbs
          trail={[
            [t('Marchandises'), '/trade'],
            [t(c.name), `/trade/${c.slug}`],
          ]}
        />
        <Link className="back" href="/trade">
          ← {t('Marchandises')}
        </Link>
        <div className="detail">
          <div className="showcase" style={{ '--ore': o ? RARITY_ORE[o.rarity]?.color : undefined }}>
            {photo ? (
              <>
                <Pic src={photo} alt={t(c.name)} icon="i-box" eager />
                {credit ? <OreCredit credit={credit} className="ore-hero-credit" /> : null}
              </>
            ) : (
              <div className="showcase-thumb">
                <CommodityThumb c={c} size={200} />
              </div>
            )}
          </div>
          <aside className="side">
            <div className="chips">
              <span className="chip mono">{c.code}</span>
              <span className="chip">{t(family(c.kind).label)}</span>
              {c.illegal ? <span className="chip chip--red">{t('Illégal')}</span> : null}
              {how.map((h) => (
                <span key={h} className="chip chip--green">
                  {h}
                </span>
              ))}
            </div>
            <h1>{t(c.name)}</h1>
            {t(c.name) !== c.nameEn ? <p className="muted">{c.nameEn}</p> : null}
            {prose(`commodity:${c.slug}`) ? null : null}
            <div className="facts">
              {c.buy[0] ? (
                <div className="fact">
                  <span>{t('Achat min')}</span>
                  <b title={priceWarning(c.buy[0]) ?? undefined}>{num(c.buy[0].price)}</b>
                  {overall}
                </div>
              ) : null}
              {c.sell[0] ? (
                <div className="fact">
                  <span>{t('Vente max')}</span>
                  <b style={{ color: 'var(--green-ink)' }} title={priceWarning(c.sell[0]) ?? undefined}>
                    {num(c.sell[0].price)}
                  </b>
                  {c.buy[0] ? null : overall}
                </div>
              ) : null}
              {route ? (
                <div className="fact">
                  <span>{t('Marge / SCU')}</span>
                  <b>+{num(route.margin)}</b>
                </div>
              ) : null}
            </div>
            {route ? (
              <p className="muted" style={{ marginTop: 12 }}>
                {t('Meilleure route : acheter à')}{' '}
                <b style={{ color: 'var(--ink)' }}>
                  <L href={placeHref(route.from.place, route.from.system)}>{route.from.place}</L>
                </b>
                {t(', revendre à')}{' '}
                <b style={{ color: 'var(--ink)' }}>
                  <L href={placeHref(route.to.place, route.to.system)}>{route.to.place}</L>
                </b>{' '}
                {route.to.place.endsWith(`(${route.from.system})`) ? '' : `(${route.from.system}) `}
                {t(': +{profit} aUEC pour {scu} SCU.', { profit: num(route.profit96), scu: num(Math.round(route.profit96 / route.margin)) })}
              </p>
            ) : null}
            {route ? (
              <div className="route-acts" style={{ marginTop: 10 }}>
                <RouteToCart item={routeItem(route, commodityPic(c.slug))} scu={Math.max(1, Math.round(route.profit96 / route.margin))} />
                <Link className="link-more" href={`/routes?q=${encodeURIComponent(c.name)}`}>
                  {t('Toutes les routes de {name} →', { name: t(c.name) })}
                </Link>
              </div>
            ) : null}
            {FUEL_GUIDE.has(c.slug) ? (
              <p className="muted" style={{ marginTop: 10 }}>
                <Link className="ilink" href="/guides/refueling">
                  {t('Faire le plein, appeler un ravitailleur : le guide du ravitaillement')} →
                </Link>
              </p>
            ) : null}
            {BAY_SUPPLY.test(c.slug) ? (
              <p className="muted" style={{ marginTop: 10 }}>
                <Link className="ilink" href="/guides/hangar-services">
                  {t('Réparer, ravitailler et réarmer à bord d’un porteur : le guide des services de hangar')} →
                </Link>
              </p>
            ) : null}
            <SourceLinks links={[uexCommodityLink(c.slug, `commodity-${c.slug}`)]} />
          </aside>
        </div>
        <LayoutBar />
        <Zone id="body">
          {o ? (
            <Block id="mine" label={t('Où le miner')}>
              <Section
                style={{ '--ore': RARITY_ORE[o.rarity]?.color }}
                eyebrow={t('Minage')}
                title={t('Où le miner')}
                aside={
                  <Link className="link-more" href={`/minerals/${o.slug}`}>
                    {t('Fiche minerai complète →')}
                  </Link>
                }
              >
                <div className="panel" style={{ padding: 20 }}>
                  <SpotBars spots={o.spots} limit={9} href={(s) => placeHref(s.location, s.system)} />
                </div>
              </Section>
            </Block>
          ) : null}

          {harvest.length ? (
            <Block id="harvest" label={t('Où le récolter')}>
              <Section title={t('Où le récolter')}>
                <div className="spots">
                  {harvest.flatMap((h) =>
                    h.locations.map((l) => (
                      <SpotTile key={h.name + l.location} href={placeHref(l.location, l.system)}>
                        <b>{t(l.location)}</b>
                        <span>{l.system}</span>
                        {l.chance != null ? (
                          <div className="price">{t('{pct} des plantes récoltables', { pct: pct(l.chance) })}</div>
                        ) : l.where ? (
                          <div className="price">{t(GROUND_LABEL[l.where])}</div>
                        ) : null}
                      </SpotTile>
                    )),
                  )}
                </div>
              </Section>
            </Block>
          ) : info?.where.length ? (
            <Block id="where" label={t('Où le trouver')}>
              <Section title={t('Où le trouver')}>
                {info.where.map((w) => (
                  <div key={w.title} className="spots" style={{ marginBottom: 12 }}>
                    {w.rows
                      .filter((r) => r.length > 1)
                      .map((r) => (
                        <SpotTile key={r.join()} href={placeHref(r[0])}>
                          <b>{t(r[0])}</b>
                          <span>
                            {r
                              .slice(1)
                              .filter((x) => x && x !== '-')
                              .join(' · ')}
                          </span>
                        </SpotTile>
                      ))}
                  </div>
                ))}
              </Section>
            </Block>
          ) : null}

          <Block id="trade" label={t('Où l’acheter et le vendre')}>
            <div className="detail-cols">
              {c.buy.length ? (
                <section className="panel block">
                  <h2>{t("Où l'acheter")}</h2>
                  <RankedSpots
                    better="low"
                    best={t('Le moins cher')}
                    rows={c.buy.map((s, i) => ({
                      key: s.terminal,
                      href: placeHref(s.place, s.system),
                      name: s.place,
                      sub: `${s.system}${s.scu ? ` · ${t('{scu} SCU en stock', { scu: num(s.scu) })}` : ''}${old(s)}`,
                      value: s.price,
                      show: `${num(s.price)} aUEC`,
                      extra: when(s),
                      action: buyChart(s, i),
                    }))}
                  />
                </section>
              ) : null}
              {c.sell.length ? (
                <section className="panel block">
                  <h2>{t('Où le vendre')}</h2>
                  <RankedSpots
                    better="high"
                    best={t('Meilleur prix')}
                    rows={c.sell.map((s, i) => ({
                      key: s.terminal,
                      href: placeHref(s.place, s.system),
                      name: s.place,
                      sub: `${s.system}${s.scu ? ` · ${t('demande {scu} SCU', { scu: num(s.scu) })}` : ''}${old(s)}`,
                      value: s.price,
                      show: `${num(s.price)} aUEC`,
                      extra: when(s),
                      action: sellChart(s, i),
                    }))}
                  />
                </section>
              ) : null}
            </div>
          </Block>
        </Zone>
      </>
    </PageLayout>
  )
}
