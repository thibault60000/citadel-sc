import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { WikeloCard } from '@/components/cards'
import { HowToGet } from '@/components/how-to-get'
import { OreCredit, OrePic, SpotBars } from '@/components/mining'
import { SourceLinks } from '@/components/source-links'
import { uexCommodityLink } from '@/lib/source-links'
import { Block, LayoutBar, PageLayout, Zone } from '@/components/page-layout'
import { Pic } from '@/components/pic'
import { RankedSpots } from '@/components/ranked-spots'
import { PriceChartButton } from '@/components/price-chart-button'
import { terminalKey } from '@/lib/prices/history'
import { commodity, crafting, ore, oreIcon, oreImage, oreImageCredit, wikelo } from '@/lib/data'
import { placeHref, wikeloTradesAt } from '@/lib/links'
import { L } from '@/components/linked'
import type { MiningMethod } from '@/lib/mining/types'
import { METHOD_LABEL, nb, num, RARITY_ORE } from '@/lib/ui'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const o = ore((await params).slug)
  if (!o) return { title: t('Minerai') }
  return pageMeta({
    title: t('{name} : où le miner et le raffiner — Star Citizen', { name: t(o.name) }),
    description: t(
      'Où miner {name} dans Star Citizen : {spots} avec leur probabilité, méthode d’extraction, instabilité, résistance et meilleures raffineries.',
      { name: t(o.name), spots: nb(o.spots.length, 'lieu', 'lieux') },
    ),
    path: `/minerals/${o.slug}`,
  })
}

export default async function OrePage({ params }: Props) {
  await initLang()
  const o = ore((await params).slug)
  if (!o) notFound()
  const r = RARITY_ORE[o.rarity]
  const refined = o.tradeRefined ? commodity(o.tradeRefined) : undefined
  const raw = o.tradeRaw ? commodity(o.tradeRaw) : undefined
  const base = o.nameEn.replace(/\s*\((ore|raw)\)$/i, '').toLowerCase()
  const byName = wikelo().contracts.filter((c) => c.orders.some((x) => x.name.toLowerCase().replace(/\s*\((ore|raw)\)$/i, '') === base))
  // plus trades of the Wikelo objects that are this ore (their page leads here)
  const wk = [...new Map([...byName, ...wikeloTradesAt(`/minerals/${o.slug}`).asks].map((c) => [c.id, c])).values()]
  const pic = oreImage(o.slug)
  const credit = oreImageCredit(o.slug)
  // best selling price for raw and refined, and which pays more
  const sells = [
    { kind: t('Raffiné'), c: refined, rows: refined?.sell ?? [] },
    { kind: t('Brut'), c: raw, rows: raw && raw.slug !== refined?.slug ? raw.sell : [] },
  ].filter((x) => x.rows.length)
  const tops = sells.map((x) => ({ kind: x.kind, s: x.rows.reduce((a, b) => (b.price > a.price ? b : a)) })).sort((a, b) => b.s.price - a.s.price)
  const top = tops[0]
  const other = tops[1]
  const bestKind = top?.kind
  // price history of one terminal, only when no other terminal of the commodity shares its key
  const sellChart = (c: NonNullable<typeof refined>, rows: NonNullable<typeof refined>['sell'], s: NonNullable<typeof refined>['sell'][number]) => {
    const key = terminalKey(c.slug, 'sell', s.terminal, s.place)
    if (rows.filter((x) => terminalKey(c.slug, 'sell', x.terminal, x.place) === key).length > 1) return null
    const terminal = s.place !== s.terminal ? `${s.terminal} (${s.place})` : s.terminal
    return <PriceChartButton kind="terminal" id={key} title={t(c.name)} sub={t('Vente à {terminal}', { terminal })} />
  }
  const craftMat = crafting()
    .materials.filter((m) => m.oreSlug === o.slug && m.usedBy > 0)
    .sort((a, b) => b.usedBy - a.usedBy)[0]
  const resale = refined ?? raw
  const methods = ['ship', 'ground', 'fps'].filter((m) => o.methods.includes(m as MiningMethod)) as MiningMethod[]

  return (
    <PageLayout id="ore" label={t('les fiches minerai')}>
      <div style={{ '--ore': r?.color }}>
        <WidePage />
        <Breadcrumbs
          trail={[
            [t('Minerais'), '/minerals'],
            [t(o.name), `/minerals/${o.slug}`],
          ]}
        />
        <Link className="back" href="/minerals">
          ← {t('Minerais')}
        </Link>
        <section className="panel ore-hero">
          {pic ? (
            <figure className="ore-hero-pic">
              <Pic src={pic} alt={t(o.name)} eager />
              {credit ? (
                <figcaption className="ore-hero-credit">
                  <OreCredit credit={credit} />
                </figcaption>
              ) : null}
            </figure>
          ) : (
            <OrePic o={o} icon={oreIcon(o)} size={120} />
          )}
          <div>
            <p className="eyebrow" style={{ color: 'color-mix(in srgb, var(--ore) var(--hue-keep), var(--hue-base))' }}>
              {t(r?.label)}
            </p>
            <h1>{t(o.name)}</h1>
            <div className="chips">
              {o.methods.map((m) => (
                <span key={m} className="chip">
                  {t(METHOD_LABEL[m])}
                </span>
              ))}
            </div>
            <div className="facts">
              <div className="fact">
                <span>{t('Instabilité')}</span>
                <b>{num(o.instability)}</b>
              </div>
              <div className="fact">
                <span>{t('Résistance')}</span>
                <b>{Math.round(o.resistance * 100)} %</b>
              </div>
              <div className="fact">
                <span>{t('Densité')}</span>
                <b>{num(o.density, 2)}</b>
              </div>
              {o.signature ? (
                <div className="fact">
                  <span>{t('Signature scan')}</span>
                  <b>{num(o.signature)}</b>
                </div>
              ) : null}
              {refined?.sell[0] ? (
                <div className="fact">
                  <span>{t('Raffiné, vente max')}</span>
                  <b style={{ color: 'var(--green-ink)' }}>{num(refined.sell[0].price)}</b>
                  <PriceChartButton kind="commodity" id={refined.slug} title={t(refined.name)} sub={t('Achat et vente, tous terminaux')} />
                </div>
              ) : null}
            </div>
            {craftMat ? (
              <p style={{ marginTop: 12 }}>
                <Link className="link-more" href={`/crafting?mat=${craftMat.slug}`}>
                  {t('Les {n} qui l’utilisent →', { n: nb(craftMat.usedBy, 'plan') })}
                </Link>
              </p>
            ) : null}
            {o.signature && o.methods.includes('ship') ? (
              <p className="muted ore-scan">
                {t('Au scanner :')}{' '}
                {[2, 3, 4, 5, 6].map((n) => (
                  <span key={n} className="chip mono">
                    {t('{n} roches', { n })} · {num(o.signature! * n)}
                  </span>
                ))}{' '}
              </p>
            ) : null}
            <SourceLinks links={[uexCommodityLink(o.tradeRefined ?? o.tradeRaw ?? o.slug, `ore-${o.slug}`)]} />
          </div>
        </section>

        <LayoutBar />
        <Zone id="body">
          <Block id="how" label={t('Comment l’obtenir, pas à pas')}>
            <HowToGet ore={o} />
          </Block>

          {methods.map((m, i) => {
            const spots = o.spots.filter((s) => s.method === m)
            return (
              <Block key={m} id={`mine-${m}`} label={t('Où le miner ({method})', { method: t(METHOD_LABEL[m]).toLowerCase() })}>
                <Section
                  id={i === 0 ? 'ou' : undefined}
                  eyebrow={t(METHOD_LABEL[m])}
                  title={t('Où le miner')}
                  intro={<>{nb(spots.length, 'lieu', 'lieux')}.</>}
                >
                  <div className="panel" style={{ padding: 20 }}>
                    <SpotBars spots={spots} limit={24} href={(s) => placeHref(s.location, s.system)} />
                  </div>
                </Section>
              </Block>
            )
          })}

          {o.refineries.length ? (
            <Block id="refine" label={t('Où le raffiner')}>
              <Section title={t('Où le raffiner')} stacked>
                <RankedSpots
                  better="high"
                  best={t('Meilleur rendement')}
                  gapUnit="pt"
                  limit={o.refineries.length}
                  rows={o.refineries.map((x) => ({
                    key: x.name,
                    href: placeHref(x.name, x.system),
                    name: t(x.name),
                    sub: x.system,
                    value: x.bonus,
                    show: t('{bonus} % de rendement', { bonus: `${x.bonus > 0 ? '+' : ''}${x.bonus}` }),
                  }))}
                />
              </Section>
            </Block>
          ) : null}

          {refined || raw ? (
            <Block id="sell" label={t('Où le vendre')}>
              <Section
                id="sell"
                title={t('Où le vendre')}
                intro={
                  top ? (
                    <>
                      {t('Le mieux payé :')} <b>{top.kind.toLowerCase()}</b> {t('à')}{' '}
                      <b>
                        <L href={placeHref(top.s.place, top.s.system)}>{top.s.place}</L>
                      </b>{' '}
                      {t('pour')} <b className="sell-top">{num(top.s.price)} aUEC / SCU</b>
                      {other ? (
                        <>
                          {' '}
                          ({t('{kind} : {price} au mieux, à {place}', { kind: other.kind.toLowerCase(), price: num(other.s.price), place: other.s.place })}
                          {placeHref(other.s.place, other.s.system) ? (
                            <>
                              {' '}
                              <L href={placeHref(other.s.place, other.s.system)}>→</L>
                            </>
                          ) : null}
                          )
                        </>
                      ) : null}
                      .
                    </>
                  ) : undefined
                }
                stacked
              >
                {sells.map((x) => (
                  <div key={x.kind} className="sell-block">
                    <h3>
                      {x.kind}{' '}
                      <span className="muted">
                        · {x.rows.length > 8 ? t('les 8 meilleurs sur {n} terminaux', { n: x.rows.length }) : nb(x.rows.length, 'terminal', 'terminaux')}
                      </span>
                      {x.c ? <PriceChartButton kind="commodity" id={x.c.slug} title={t(x.c.name)} sub={t('Achat et vente, tous terminaux')} /> : null}
                    </h3>
                    <RankedSpots
                      better="high"
                      best={x.kind === bestKind ? t('Meilleur prix') : t('Meilleur prix {kind}', { kind: x.kind.toLowerCase() })}
                      limit={8}
                      rows={x.rows.map((s) => ({
                        key: s.terminal,
                        href: placeHref(s.place, s.system),
                        name: s.place,
                        sub: s.system,
                        value: s.price,
                        show: `${num(s.price)} aUEC / SCU`,
                        action: x.c ? sellChart(x.c, x.rows, s) : null,
                      }))}
                    />
                  </div>
                ))}
                {refined ? (
                  <Link className="link-more" href={`/trade/${refined.slug}`} style={{ display: 'inline-block', marginTop: 12 }}>
                    {t('Fiche commerce : {name} →', { name: t(refined.name) })}
                  </Link>
                ) : null}
                {raw && raw.slug !== refined?.slug ? (
                  <Link className="link-more" href={`/trade/${raw.slug}`} style={{ display: 'inline-block', marginTop: 12, marginLeft: refined ? 18 : 0 }}>
                    {t('Fiche commerce : {name} →', { name: t(raw.name) })}
                  </Link>
                ) : null}
                {resale ? (
                  <Link
                    className="link-more"
                    href={`/routes?q=${encodeURIComponent(resale.name)}`}
                    style={{ display: 'inline-block', marginTop: 12, marginLeft: 18 }}
                  >
                    {t('Routes qui la revendent →')}
                  </Link>
                ) : null}
              </Section>
            </Block>
          ) : null}

          {wk.length ? (
            <Block id="wikelo" label={t('Wikelo en demande')}>
              <Section eyebrow="Wikelo" amber title={t('Wikelo en demande')}>
                <div className="grid">
                  {wk.map((c) => (
                    <WikeloCard key={c.id} c={c} />
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}
        </Zone>
      </div>
    </PageLayout>
  )
}
