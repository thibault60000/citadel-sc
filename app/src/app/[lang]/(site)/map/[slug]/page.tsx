import type { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { currentLang, intlLocale, t } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'
import Link, { MoreLink } from '@/components/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { StationCompare } from '@/components/compare-buttons'
import { Block, LayoutBar, PageLayout, Zone } from '@/components/page-layout'
import { StationFit } from '@/components/station-fit'
import { Pic } from '@/components/pic'
import { G } from '@/components/sketch-parts'
import { PlaceCard } from '@/components/star-map'
import { PlanViewer, type PlanData } from '@/components/plan-viewer'
import { WikeloFinds } from '@/components/wikelo-finds'
import { compareFamilies, stationLots } from '@/lib/compare/build'
import { mining, plansGrid, prose, ship, ships, starBody, starmap, starPlace, trade } from '@/lib/data'
import { markedFrom, plansFor } from '@/lib/plans/plans'
import { placeHref, shortGear } from '@/lib/links'
import { GROUND_LABEL, harvestName, isPlant } from '@/lib/mining/harvest'
import { gearEntries, kindLabel } from '@/lib/mining/gear'
import { BODY_LABEL, CLAIM, GAME_SERVICE, KIND_LABEL, METHOD_LABEL, RARITY_LABEL, SERVICE, lite } from '@/lib/starmap/needs'
import type { Body, Place } from '@/lib/starmap/types'
import type { Marker } from '@/lib/contested/style'
import { nb, num, pct } from '@/lib/ui'
import { slugify } from '@/lib/wikelo/parse'
import { Section } from '@/components/section'
import '@/styles/page-carte-slug.css'
import { shipUrlSlug } from '@/lib/ships/url'
import { WidePage } from '@/components/wide-switch'

export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const slug = (await params).slug
  const x = starBody(slug) ?? starPlace(slug)
  if (!x) return { title: t('Carte stellaire') }
  const isPlace = 'services' in x
  return pageMeta({
    title: `${t(x.name)} : ${isPlace ? t('services, hangars et boutiques') : t('lieux, minerais et stations')} — Star Citizen`,
    description:
      t(prose(`${isPlace ? 'place' : 'body'}:${x.slug}`)) ??
      (isPlace
        ? t('{name} dans le système {system} de Star Citizen : services sur place, taille des hangars, vaisseaux en vente et boutiques, en français.', {
            name: t(x.name),
            system: x.system,
          })
        : t('{name} dans le système {system} de Star Citizen : stations, villes, avant-postes et minerais à exploiter, en français.', {
            name: t(x.name),
            system: x.system,
          })),
    path: `/map/${x.slug}`,
    image: x.image,
  })
}

const fmt = (n: number) => n.toLocaleString(intlLocale())
const ORDER = { city: 0, station: 1, outpost: 2 }

export default async function StarPage({ params }: Props) {
  await initLang()
  const slug = (await params).slug
  const body = starBody(slug)
  if (body) return <BodyView b={body} />
  const place = starPlace(slug)
  if (place) return <PlaceView p={place} />
  // an old address of a renamed place ("green-imperial-housing-exchange" is now Grim HEX)
  const renamed = starmap().places.find((p) => p.aliases?.some((a) => slugify(a) === slug))
  if (renamed) permanentRedirect(localePath(currentLang(), `/map/${renamed.slug}`))
  notFound()
}

function color(system: string) {
  return starmap().systems.find((s) => s.name === system)?.color ?? 'var(--cyan)'
}

function BodyView({ b }: { b: Body }) {
  const { bodies, places } = starmap()
  const parent = b.parent ? bodies.find((x) => x.slug === b.parent) : undefined
  const moons = bodies.filter((x) => x.parent === b.slug)
  const here = places.filter((p) => p.body === b.slug).sort((x, y) => ORDER[x.kind] - ORDER[y.kind] || x.name.localeCompare(y.name))
  const plants = mining()
    .harvestables.filter((h) => isPlant(h.name))
    .flatMap((h) => {
      const spot = h.locations.find((l) => placeHref(l.location, l.system) === `/map/${b.slug}`)
      return spot ? [{ name: harvestName(h.name), spot, sold: trade().commodities.find((c) => c.nameEn === harvestName(h.name)) }] : []
    })
    .sort((x, y) => (y.spot.chance ?? 0) - (x.spot.chance ?? 0) || x.name.localeCompare(y.name))
  const around = places.filter((p) => moons.some((m) => m.slug === p.body))
  return (
    <div style={{ '--sys': color(b.system) }}>
      <WidePage />
      <Link className="back" href="/map">
        ← {t('Carte stellaire')}
      </Link>
      <section className="hero sm-hero">
        <div className="hero-bg">
          <Pic src={b.image} alt="" icon="i-orbit" eager />
        </div>
        <div className="hero-body" style={{ maxWidth: 820 }}>
          <p className="eyebrow">
            {t(BODY_LABEL[b.kind])} · <Link href="/map">{b.system}</Link>
            {parent ? (
              <>
                {' '}
                · {t('en orbite de')} <Link href={`/map/${parent.slug}`}>{t(parent.name)}</Link>
              </>
            ) : null}
          </p>
          <h1>{t(b.name)}</h1>
          {prose(`body:${b.slug}`) ? null : null}
          <div className="chips">
            {moons.length ? <span className="chip">{nb(moons.length, 'lune')}</span> : null}
            <span className="chip">{nb(here.length + around.length, 'lieu', 'lieux')}</span>
            {b.ores.length ? <span className="chip chip--amber">{nb(b.ores.length, 'minerai')}</span> : null}
            {plants.length ? <span className="chip chip--green">{nb(plants.length, 'plante')}</span> : null}
            {here.some((p) => p.services.armistice) ? <span className="chip chip--green">{t('Zone sûre sur place')}</span> : null}
          </div>
        </div>
      </section>

      {moons.length ? (
        <Section title={t('Ses lunes')}>
          <div className="sm-moon-grid">
            {moons.map((m) => (
              <Link key={m.slug} href={`/map/${m.slug}`} className="card sm-moon-card">
                <span className="sm-moon-card-pic">
                  <Pic src={m.image} alt="" icon="i-orbit" width={110} />
                </span>
                <b>{t(m.name)}</b>
                <span className="muted">
                  {nb(places.filter((p) => p.body === m.slug).length, 'lieu', 'lieux')} · {nb(m.ores.length, 'minerai')}
                </span>
              </Link>
            ))}
          </div>
        </Section>
      ) : null}

      {b.slug === 'nyx-i' ? (
        <Section title={t('Biomes et ressources')} aside={<MoreLink href="/map/nyx-i/biomes">{t('Ouvrir le globe')}</MoreLink>}>
          <p className="muted">{t('Un globe interactif montre où pousse chaque plante des missions scientifiques et où se forme chaque minerai.')}</p>
        </Section>
      ) : null}

      <Section title={t('Où se poser')} aside={<span className="muted">{nb(here.length, 'lieu', 'lieux')}</span>}>
        {here.length ? (
          <div className="sm-places">
            {here.map((p) => (
              <PlaceCard key={p.slug} p={lite(p)} />
            ))}
          </div>
        ) : (
          <p className="muted">
            {moons.length ? t('Aucun lieu habité répertorié ici : regarde du côté de ses lunes.') : t('Aucun lieu habité répertorié ici.')}
          </p>
        )}
      </Section>

      <WikeloFinds slug={b.slug} name={b.name} />

      {b.ores.length ? (
        <Section title={t('Ce qu’on y mine')} aside={<MoreLink href="/guides/mining">{t('Guide du minage')}</MoreLink>}>
          <div className="sm-ore-table panel">
            {b.ores.map((o) => (
              <Link key={o.slug} href={`/minerals/${o.slug}`} className="sm-ore-row">
                <span className={`sm-ore sm-ore--${o.rarity}`}>{t(o.name)}</span>
                <span className="muted">{t(RARITY_LABEL[o.rarity] ?? o.rarity)}</span>
                <span className="sm-methods">
                  {o.methods.map((m) => (
                    <span key={m} className="chip">
                      {t(METHOD_LABEL[m] ?? m)}
                    </span>
                  ))}
                </span>
              </Link>
            ))}
          </div>
        </Section>
      ) : null}

      {plants.length ? (
        <Section title={t('Ce qu’on y récolte')}>
          <div className="sm-ore-table panel">
            {plants.map(({ name, spot, sold }) => {
              const row = (
                <>
                  <span className="sm-ore">{name}</span>
                  <span className="muted">
                    {spot.chance != null ? t('{pct} des plantes récoltables', { pct: pct(spot.chance) }) : spot.where ? t(GROUND_LABEL[spot.where]) : null}
                  </span>
                </>
              )
              return sold ? (
                <Link key={name} href={`/trade/${sold.slug}`} className="sm-ore-row sm-plant-row">
                  {row}
                </Link>
              ) : (
                <div key={name} className="sm-ore-row sm-plant-row">
                  {row}
                </div>
              )
            })}
          </div>
        </Section>
      ) : null}
    </div>
  )
}

function PlaceView({ p }: { p: Place }) {
  const { bodies, places } = starmap()
  const world = p.body ? bodies.find((b) => b.slug === p.body) : undefined
  const near = places.filter((x) => x.body && x.body === p.body && x.slug !== p.slug).slice(0, 8)
  const keys = Object.keys(SERVICE) as (keyof typeof SERVICE)[]
  const here = `/map/${p.slug}`
  // mining gear sold here, at its cheapest price here
  const kit = gearEntries().flatMap((e) => {
    const prices = e.it.shops.filter((s) => placeHref(s.name, s.system) === here).map((s) => s.price)
    return prices.length ? [{ e, price: Math.min(...prices) }] : []
  })
  // in-game 3D plans of this place, labelled in the visitor's language
  const plans: PlanData[] = plansFor(p.slug).flatMap((d) => {
    const grid = plansGrid(d.id)
    if (!grid) return []
    const tr = (m: Marker): Marker => ({ ...m, label: t(m.label), note: m.note ? t(m.note) : undefined })
    return [
      {
        id: d.id,
        name: t(d.name),
        kicker: d.kicker,
        blurb: t(d.blurb),
        source: { label: t(d.source.label), url: d.source.url },
        grid,
        markers: [...d.markers, ...markedFrom(grid)].map(tr),
      },
    ]
  })
  // what is sold here by family, for the comparator
  const lots = stationLots(here)
  const sold = lots.reduce((n, l) => n + Object.keys(l.prices).length, 0)
  // ship parts sold here with their local price, for « Pour mon vaisseau »
  const parts = Object.fromEntries(
    lots.flatMap((l) => Object.entries(l.prices).flatMap(([k, price]) => (k.startsWith('part:') ? [[k.slice(5), price] as const] : []))),
  )
  const shipChoices = Object.keys(parts).length
    ? ships()
        .filter((x) => x.kind === 'ship')
        .map((x) => ({ slug: x.slug, name: x.name }))
        .sort((a, b) => a.name.localeCompare(b.name, intlLocale()))
    : []
  // cheapest buy and best sell price at this place's terminals
  const goods = trade()
    .commodities.flatMap((c) => {
      const buy = c.buy.filter((x) => placeHref(x.place, x.system) === here).map((x) => x.price)
      const sell = c.sell.filter((x) => placeHref(x.place, x.system) === here).map((x) => x.price)
      return buy.length || sell.length ? [{ c, buy: buy.length ? Math.min(...buy) : null, sell: sell.length ? Math.max(...sell) : null }] : []
    })
    .sort((a, b) => a.c.name.localeCompare(b.c.name))
  // ores this refinery handles best
  const refine = mining()
    .ores.flatMap((o) => o.refineries.filter((r) => placeHref(r.name, r.system) === here).map((r) => ({ o, bonus: r.bonus })))
    .filter((x) => x.bonus > 0)
    .sort((a, b) => b.bonus - a.bonus)
  return (
    <PageLayout id="place" label={t('les fiches lieu')}>
      <div style={{ '--sys': color(p.system) }}>
        <WidePage />
        <Link className="back" href={world ? `/map/${world.slug}` : '/map'}>
          ← {world ? t(world.name) : t('Carte stellaire')}
        </Link>
        <section className="hero sm-hero">
          <div className="hero-bg">
            <Pic src={p.image} alt="" icon="i-orbit" eager />
          </div>
          <div className="hero-body" style={{ maxWidth: 820 }}>
            <p className="eyebrow">
              {t(KIND_LABEL[p.kind])} · <Link href="/map">{p.system}</Link> · {t(p.where)}
            </p>
            <h1>{t(p.name)}</h1>
            {prose(`place:${p.slug}`) ? null : null}
            <div className="chips">
              {p.services.armistice ? (
                <span className="chip chip--green">{t('Zone sûre')}</span>
              ) : p.unsure ? null : (
                <span className="chip chip--red">{t('Hors armistice')}</span>
              )}
              {p.guildHall ? <span className="chip chip--amber">Guild Hall</span> : null}
              {p.home ? <span className="chip">{t('Résidence possible')}</span> : null}
              {p.shipShop?.ships.length ? <span className="chip chip--amber">{t('Concession de vaisseaux')}</span> : null}
            </div>
          </div>
        </section>

        <LayoutBar />
        <Zone id="body">
          <Block id="services" label={t('Sortir un vaisseau et services')}>
            <section className="section sm-detail">
              <div className={`panel sm-claim-box sm-claim-box--${p.claim}`}>
                <span className="sm-claim-ico">
                  <G name={CLAIM[p.claim].glyph} size={34} />
                </span>
                <div>
                  <p className="eyebrow">{t('Sortir un vaisseau')}</p>
                  <h2>{p.unsure ? t('À confirmer') : t(CLAIM[p.claim].label)}</h2>
                  <p className="muted">{p.unsure ? t('Lieu récent : on ne sait pas encore si on peut y sortir un vaisseau') : t(CLAIM[p.claim].hint)}</p>
                  {p.pads.length ? (
                    <p className="sm-pads">
                      {t('Plateformes :')}{' '}
                      {['XS', 'S', 'M', 'L', 'XL'].map((s) => (
                        <span key={s} className={p.pads.includes(s) ? 'is-on' : ''}>
                          {s}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </div>
              </div>

              {p.guildHall ? (
                <p className="muted">
                  {t(
                    'Le Guild Hall réunit les tableaux des quatre guildes. Les contrats Local et Regional changent selon les sites autour, les Global sont les mêmes partout. Tu peux te soigner sur place, mais pas y fixer ta résidence.',
                  )}
                </p>
              ) : null}

              <div className="sm-services">
                {keys.map((k) => (
                  <div key={k} className={`sm-service${p.services[k] ? ' is-on' : ''}`} title={t(SERVICE[k].hint)}>
                    <G name={SERVICE[k].glyph} size={20} />
                    <b>{GAME_SERVICE[k]}</b>
                    <span>{p.services[k] ? t('Oui') : p.unsure ? t('À confirmer') : t('Non')}</span>
                  </div>
                ))}
              </div>
            </section>
          </Block>

          {p.shipShop?.ships.length ? (
            <Block id="ships" label={t('Vaisseaux en vente')}>
              <Section
                title={
                  <>
                    {t('Vaisseaux en vente')} · {t(p.shipShop.name)}
                  </>
                }
                aside={<span className="muted">{nb(p.shipShop.ships.length, 'modèle')}</span>}
              >
                <div className="sm-ships">
                  {p.shipShop.ships.map((s) => {
                    const sh = ship(s.slug)
                    return (
                      <Link key={s.slug} href={`/ships/${shipUrlSlug(s.slug)}`} className="sm-ship">
                        <span className="sm-ship-pic">
                          <Pic src={sh?.images[0]} alt="" icon="i-ship" width={160} />
                        </span>
                        <b>{s.name}</b>
                        <span className="sm-price">{fmt(s.price)} aUEC</span>
                      </Link>
                    )
                  })}
                </div>
              </Section>
            </Block>
          ) : null}

          {p.shops.length || p.gear || p.rentals ? (
            <Block id="shops" label={t('Boutiques')}>
              <Section
                title={t('Boutiques')}
                aside={p.gear ? <MoreLink href="/gear">{t('{parts} d’équipement en vente', { parts: nb(p.gear, 'pièce') })}</MoreLink> : null}
              >
                <div className="chips">
                  {p.shops.map((s) => (
                    <span key={s} className="chip">
                      {t(s)}
                    </span>
                  ))}
                  {p.rentals ? <span className="chip">{t('Location de vaisseaux')}</span> : null}
                </div>
              </Section>
            </Block>
          ) : null}

          {kit.length ? (
            <Block id="mining-kit" label={t('Matériel de minage en vente')}>
              <Section title={t('Matériel de minage en vente')} aside={<MoreLink href="/mining/gear">{t('Tout le matériel')}</MoreLink>}>
                <div className="chips">
                  {kit.map(({ e, price }) => (
                    <Link key={e.slug} href={`/mining/gear/${e.slug}`} className="chip chip--link" title={t(kindLabel(e))}>
                      {shortGear(e.name)} <span className="muted">· {fmt(price)} aUEC</span>
                    </Link>
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}

          {goods.length ? (
            <Block id="goods" label={t('Marchandises ici')}>
              <Section title={t('Marchandises ici')} aside={<MoreLink href={`/routes?q=${encodeURIComponent(p.name)}`}>{t('Routes par ici')}</MoreLink>}>
                <div className="chips">
                  {goods.map(({ c, buy, sell }) => (
                    <Link key={c.slug} href={`/trade/${c.slug}`} className="chip chip--link">
                      {t(c.name)}{' '}
                      <span className="muted">
                        ·{buy != null ? ` ${t('achat')} ${num(buy)}` : ''}
                        {buy != null && sell != null ? ' /' : ''}
                        {sell != null ? ` ${t('vente')} ${num(sell)}` : ''}
                      </span>
                    </Link>
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}

          {shipChoices.length ? (
            <Block id="fit" label={t('Pour mon vaisseau')}>
              <Section title={t('Pour mon vaisseau : ce que cette station a de mieux')}>
                <StationFit parts={parts} ships={shipChoices} />
              </Section>
            </Block>
          ) : null}

          {lots.length ? (
            <Block id="compare" label={t('Comparer les équipements')}>
              <Section
                title={
                  {
                    city: t('Comparer les équipements de cette ville'),
                    station: t('Comparer les équipements de cette station'),
                    outpost: t('Comparer les équipements de cet avant-poste'),
                  }[p.kind]
                }
                aside={
                  <span className="muted">
                    {t('{items} en vente ici, dans {groups}', { items: nb(sold, 'article'), groups: nb(lots.length, 'catégorie') })}
                  </span>
                }
              >
                <StationCompare lots={lots} place={p.name} families={compareFamilies()} />
              </Section>
            </Block>
          ) : null}

          {refine.length ? (
            <Block id="refine" label={t('Raffinerie')}>
              <Section title={t('Raffinerie : meilleurs rendements')}>
                <div className="chips">
                  {refine.map(({ o, bonus }) => (
                    <Link key={o.slug} href={`/minerals/${o.slug}`} className="chip chip--link chip--green">
                      {t(o.name.replace(/\s*\(brut\)$/i, ''))} +{bonus} %
                    </Link>
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}

          {plans.length ? (
            <Block id="plans" label={t('Plans')}>
              <Section
                title={t('Plans 3D')}
                aside={<span className="muted">{t('Les pièces, les arrêts de métro et les boutiques, comme sur les bornes du jeu')}</span>}
              >
                <PlanViewer plans={plans} />
              </Section>
            </Block>
          ) : null}

          <Block id="wikelo" label={t('Trouvailles Wikelo')}>
            <WikeloFinds slug={p.slug} name={p.name} />
          </Block>

          {near.length ? (
            <Block id="near" label={t('À proximité')}>
              <Section title={t('À proximité, sur {world}', { world: t(world?.name) })}>
                <div className="sm-places">
                  {near.map((x) => (
                    <PlaceCard key={x.slug} p={lite(x)} />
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
