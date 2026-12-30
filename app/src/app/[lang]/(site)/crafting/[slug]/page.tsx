import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { BlueprintArt, BlueprintCard, KIND_LABEL, STARTER, craftTime } from '@/components/crafting'
import { OwnedToggle } from '@/components/blueprint-owned'
import { QualityProvider, QualityResult } from '@/components/blueprint-sheet'
import { Icon } from '@/components/icon'
import { L } from '@/components/linked'
import { Pic } from '@/components/pic'
import { SourceLinks } from '@/components/source-links'
import { CartAdd, CartPin } from '@/components/cart-buttons'
import { RouteHint } from '@/components/route-hint'
import { cartOffers, offerAt } from '@/lib/cart/offers'
import type { CartItem } from '@/lib/cart/types'
import { blueprint, components, crafting, gearSlugOf } from '@/lib/data'
import { uexLink } from '@/lib/source-links'
import { placeHref, placeRef } from '@/lib/links'
import { statStandings } from '@/lib/crafting/standing'
import type { CraftKind } from '@/lib/crafting/types'
import { PART_CLASS, GRADE_HINT } from '@/lib/ships/part-class'
import { nb, num } from '@/lib/ui'
import { Block, LayoutBar, PageLayout, Zone } from '@/components/page-layout'
import { WidePage } from '@/components/wide-switch'
import { gameName, otherName } from '@/lib/game-name'
import { Section } from '@/components/section'
import { Glance } from './glance'
import { Materials, slotPrice } from './materials-step'
import { GetPlan } from './plan-step'
import '@/styles/page-crafting-slug.css'

export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const b = blueprint((await params).slug)
  if (!b) return { title: t('Plan') }
  const name = gameName(b.name, b.nameFr)
  return pageMeta({
    title: `${name} : ${t('plan de fabrication')} — Star Citizen`,
    description: t('Fabriquer {name} dans Star Citizen : matériaux nécessaires, temps de fabrication et contrats qui donnent le plan, en français.', { name }),
    path: `/crafting/${b.slug}`,
    image: b.image,
  })
}

// armour renders fill the frame on a white body; others float small in a wide black margin
const WORN = new Set<CraftKind>(['helmet', 'core', 'arms', 'legs', 'backpack', 'undersuit'])

export default async function BlueprintPage({ params }: Props) {
  await initLang()
  const b = blueprint((await params).slug)
  if (!b) notFound()
  const all = crafting()
  const mats = new Map(all.materials.map((m) => [m.slug, m]))
  const name = gameName(b.name, b.nameFr)
  const part = b.partSlug ? components().components.find((c) => c.slug === b.partSlug) : undefined
  const grade = part?.grade ?? (b.grade ? 'ABCD'[b.grade - 1] : null) ?? null
  const cls = part?.class ? PART_CLASS[part.class] : undefined
  const size = part?.size ?? b.size
  const parent = b.baseOf ? blueprint(b.baseOf) : undefined
  // a named variant without its own source uses the base blueprint's contracts and reputation
  const plan = parent && !b.missionCount ? parent : b
  const starter = STARTER.has(b.slug)
  const planWord = starter ? t('De départ') : plan.missionCount ? nb(plan.missionCount, 'contrat') : plan.rep ? t('Réputation') : t('Source inconnue')
  // a part's blueprint lists no shop, but the part's shops sell the same thing ready-made
  const partShops = !b.shops.length && part ? part.shops.map((x) => ({ place: x.place, price: x.price, system: x.system })) : []
  const bought = partShops.length ? partShops : b.shops.map((x) => ({ ...x, system: placeRef(x.place)?.system ?? null }))
  const shopSys = (place: string) => bought.find((x) => x.place === place)?.system ?? placeRef(place)?.system ?? null
  const planOffers = cartOffers(bought.map((x) => ({ place: x.place, system: x.system, price: x.price })))
  // for a part, the same cart line as the component's page
  const planCart: CartItem | null = !planOffers.length
    ? null
    : partShops.length && part
      ? { key: `component:${part.slug}`, kind: 'component', name: part.name, href: `/components/${part.slug}`, image: part.image ?? null, offers: planOffers }
      : { key: `item:plan-${b.slug}`, kind: 'item', name, href: `/crafting/${b.slug}`, image: b.image ?? null, offers: planOffers }
  // cheapest shop per place
  const shops = [...bought].sort((x, y) => x.price - y.price).filter((x, i, all) => all.findIndex((y) => y.place === x.place) === i)
  const cost = b.costs.reduce((s, c) => {
    const m = mats.get(c.material)
    return s + (m ? slotPrice(m, c.quantity, c.unit) : 0)
  }, 0)
  const item = b.gearSlug
    ? { href: `/gear/${gearSlugOf(b.gearSlug)}`, label: t('Fiche de l’objet') }
    : b.partSlug
      ? { href: `/components/${b.partSlug}`, label: t('Fiche du composant') }
      : b.weaponSlug
        ? { href: `/gear/${gearSlugOf(b.weaponSlug)}`, label: t('Fiche de l’arme') }
        : b.setSlug
          ? { href: `/gear/set/${b.setSlug}`, label: t('Fiche de l’ensemble') }
          : null
  const standings = statStandings(b, all.blueprints)
  const kind = t(KIND_LABEL[b.kind])
  const family = all.blueprints.filter((x) => x.slug !== b.slug && x.kind === b.kind && x.name.split(/[\s"]/)[0] === b.name.split(/[\s"]/)[0]).slice(0, 8)
  const titleSize = name.length > 26 ? 'is-longer' : name.length > 14 ? 'is-long' : undefined

  return (
    <PageLayout id="craft" label={t('les fiches de fabrication')} reorder={false}>
      <>
        <WidePage />
        <Breadcrumbs
          trail={[
            [t('Fabrication'), '/crafting'],
            [name, `/crafting/${b.slug}`],
          ]}
        />
        <Link className="back" href="/crafting">
          ← {t('Fabrication')}
        </Link>

        {/* header built like a ship's (design/HANGAR.md), the blueprint render melting into the page on the right */}
        <section className="bpx" aria-labelledby="bp-title">
          <div className={`bpx-img${b.image ? '' : ' is-drawn'}${WORN.has(b.kind) ? ' is-worn' : ''}`} aria-hidden="true">
            {b.image ? (
              <span className="bp-art bp-art--render">
                <Pic src={b.image} alt="" icon="i-box" width={760} eager />
              </span>
            ) : (
              <BlueprintArt b={b} />
            )}
          </div>
          <div className="bpx-body">
            <p className="bpx-kicker">
              <span className="bpx-kind">{kind}</span>
              {b.manufacturer ? <span>{b.manufacturer}</span> : null}
            </p>
            <h1 id="bp-title" className={titleSize} title={b.name}>
              {name}
            </h1>
            <p className="bpx-meta">
              <span>{t('Plan de fabrication')}</span>
              {size != null ? <span>{t('Taille {n}', { n: size })}</span> : null}
              {cls ? <span title={t(cls.hint)}>{t(cls.label)}</span> : null}
              {grade ? <span title={t(GRADE_HINT[grade] ?? 'De A (meilleur) à D')}>{t('Grade {grade}', { grade })}</span> : null}
              {otherName(b.name, b.nameFr) ? <span className="bpx-alt">{b.name}</span> : null}
            </p>
            <dl className="bpx-figs">
              <div>
                <dt>{t('Fabrication')}</dt>
                <dd>
                  <b>{craftTime(b.seconds)}</b>
                </dd>
              </div>
              <div>
                <dt>
                  <a className="ilink" href="#plan">
                    {t('Le plan')}
                  </a>
                </dt>
                <dd>
                  <b>{planWord}</b>
                </dd>
              </div>
              {cost ? (
                <div>
                  <dt>
                    <a className="ilink" href="#materials">
                      {t('Matériaux')}
                    </a>
                  </dt>
                  <dd>
                    <b>≈ {num(cost)}</b> <small>aUEC</small>
                  </dd>
                </div>
              ) : (
                <div>
                  <dt>
                    <a className="ilink" href="#materials">
                      {t('Matériaux')}
                    </a>
                  </dt>
                  <dd>
                    <b>{nb(new Set(b.costs.map((c) => c.material)).size, 'matériau', 'matériaux')}</b>
                  </dd>
                </div>
              )}
              {shops[0] ? (
                <div>
                  <dt>
                    <a className="ilink" href="#ready-made">
                      {t('Tout fait dès')}
                    </a>
                  </dt>
                  <dd>
                    <b>{num(shops[0].price)}</b> <small>aUEC</small>
                  </dd>
                </div>
              ) : null}
            </dl>
            <div className="bpx-acts">
              <OwnedToggle slug={b.slug} starter={starter} />
              {item ? (
                <Link className="bpx-act" href={item.href}>
                  <Icon name="i-box" size={15} /> {item.label}
                </Link>
              ) : null}
              {planCart ? <CartAdd item={planCart} /> : null}
            </div>
            <div className="bpx-fine">
              {b.partSlug || b.gearSlug || b.weaponSlug ? (
                <SourceLinks links={[uexLink('items', part?.name ?? b.name, `blueprint-${b.slug}`, t('Prix relevés par les joueurs'))]} />
              ) : null}
              <Link href="/guides/crafting">{t('Le guide complet')}</Link>
              <LayoutBar inline />
            </div>
          </div>
        </section>
        <LayoutBar />

        {/* as the ship sheet's « En un coup d'œil », ten notches place each figure among comparable plans */}
        {b.stats.length ? <Glance b={b} standings={standings} /> : null}

        <QualityProvider slots={b.costs}>
          <Zone id="body" className="lay-zone bpx-grid">
            <GetPlan b={b} plan={plan} parent={parent} starter={starter} planWord={planWord} />

            <Materials b={b} mats={mats} cost={cost} />

            <Block id="make" label={t('Fabriquer')}>
              <section className="bpx-step bpx-step--make" aria-labelledby="make-title">
                <header className="bpx-step-head">
                  <span className="bpx-step-n" aria-hidden="true">
                    03
                  </span>
                  <div>
                    <h2 id="make-title">{t('Fabriquer')}</h2>
                    <p>{t('Choisis le plan, assigne les matériaux, lance : l’objet arrive dans ton inventaire ou sur la grille cargo.')}</p>
                  </div>
                  <p className="bpx-make-time">
                    <Icon name="i-clock" size={18} />
                    <b>{craftTime(b.seconds)}</b>
                  </p>
                </header>
                <p className="bpx-make-need">
                  {t(
                    'Achète un fabricateur (« Item Fabricator » en jeu : Kel-To, Dumper’s Depot, raffineries de Pyro) et pose-le dans ton hangar ou une soute.',
                  )}{' '}
                  <Link className="ilink" href="/guides/crafting">
                    {t('Le guide complet')} →
                  </Link>
                </p>
              </section>
            </Block>

            {/* on a wide screen, stays in view beside the recipe while the sliders move */}
            <div className="bpx-side">
              {shops.length ? (
                <Block id="shop" label={t('L’acheter tout fait')}>
                  <section className="bpx-shop" id="ready-made" aria-labelledby="shop-title">
                    <p className="bpx-label">{t('Raccourci')}</p>
                    <h2 id="shop-title">{t('L’acheter tout fait')}</h2>
                    <p className="bpx-shop-sub">
                      {t('Pas besoin de plan ni de matériaux.')}
                      {partShops.length && part ? (
                        <>
                          {' '}
                          <Link className="ilink" href={`/components/${part.slug}#acheter`}>
                            {t('Toutes les boutiques du composant')}
                          </Link>
                        </>
                      ) : null}
                    </p>
                    <ul>
                      {shops.map((s) => {
                        const at = planCart ? offerAt(planOffers, s.place, shopSys(s.place))?.at : undefined
                        return (
                          <li key={s.place}>
                            <span className="bpx-shop-where">
                              <L href={placeHref(s.place)}>{t(s.place)}</L>
                              {planCart && at ? <RouteHint item={planCart} at={at} /> : null}
                            </span>
                            <b className="bpx-price">
                              {num(s.price)} <small>aUEC</small>
                            </b>
                            {planCart && at ? <CartPin item={planCart} at={at} /> : null}
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                </Block>
              ) : null}
              <Block id="result" label={t('Ce que tu obtiens')}>
                <QualityResult slots={b.costs} stats={b.stats}>
                  <span className="bpr-pic">{b.image ? <Pic src={b.image} alt="" icon="i-box" width={96} /> : <BlueprintArt b={b} size={64} />}</span>
                  <p className="bpr-name">
                    <b>{name}</b>
                    <span>
                      {kind} · {craftTime(b.seconds)}
                    </span>
                  </p>
                </QualityResult>
              </Block>
            </div>
          </Zone>
        </QualityProvider>

        {family.length ? (
          <Zone id="more">
            <Block id="family" label={t('Plans de la même famille')}>
              <Section className="bpx-family" title={t('Plans de la même famille')}>
                <div className="grid bp-grid">
                  {family.map((x) => (
                    <BlueprintCard key={x.slug} b={x} materials={mats} />
                  ))}
                </div>
              </Section>
            </Block>
          </Zone>
        ) : null}
      </>
    </PageLayout>
  )
}
