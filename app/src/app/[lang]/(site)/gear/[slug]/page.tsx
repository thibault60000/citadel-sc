import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link from '@/components/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { WikeloCard } from '@/components/cards'
import { GearCard } from '@/components/gear'
import { Icon } from '@/components/icon'
import { BuySpot } from '@/components/buy-spot'
import { CartAdd } from '@/components/cart-buttons'
import { ArmorOwnedToggle } from '@/components/armor-owned'
import { CompareToggle } from '@/components/compare-buttons'
import { RouteAdvice } from '@/components/route-hint'
import { ItemGlance, ItemHero, metaLine, type GlanceTile } from '@/components/item-hero'
import { blueprintForGear, crafting, gear, gearItem, gearSlugOf, gearWikelo, setOf } from '@/lib/data'
import type { Gear, GearShop } from '@/lib/gear/types'
import { eventHref, placeHref, wikeloTradesAt } from '@/lib/links'
import { PIECE_LABEL, RARITY_GEAR, WEIGHT_LABEL, microScu, nb, num, weaponClass, weaponType } from '@/lib/ui'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { refFor } from '@/lib/compare/build'
import { cartOffers, offerAt } from '@/lib/cart/offers'
import type { CartItem } from '@/lib/cart/types'
import { itemPriceNote } from '@/lib/quality/price-age'
import { SourceLinks } from '@/components/source-links'
import { uexLink } from '@/lib/source-links'
import { itemKey } from '@/lib/prices/history'
import { PriceChartButton } from '@/components/price-chart-button'
import { Block, LayoutBar, PageLayout, Zone } from '@/components/page-layout'
import { gameName, otherName } from '@/lib/game-name'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const g = gearItem((await params).slug)
  if (!g) return { title: t('Équipement') }
  const name = gameName(g.name, g.nameFr)
  const where = g.shops[0] ? t('En vente à partir de {price} aUEC.', { price: num(g.shops[0].price) }) : g.lootable ? t('Se trouve en butin.') : ''
  const full = `${name}${g.manufacturer ? ` (${g.manufacturer})` : ''}`
  return pageMeta({
    title: t('{name} : stats et où l’obtenir — Star Citizen', { name }),
    description: `${g.kind === 'weapon' ? t('{name}, arme de Star Citizen.', { name: full }) : t('{name}, armure de Star Citizen.', { name: full })} ${where} ${t('Statistiques, boutiques, butin et fabrication.')}`,
    path: `/gear/${g.slug}`,
    image: g.image ?? g.thumb,
  })
}

function notes(g: Gear, wikeloAsks: number): string[] {
  const out: string[] = []
  if (g.event.length) out.push(t("Exclusif à l'événement {event} : introuvable le reste de l'année.", { event: g.event.join(', ') }))
  if (g.lootable && !g.shops.length) out.push(t('Introuvable en boutique : uniquement en loot.'))
  if (!g.lootable && !g.loot && !g.shops.length && !g.blueprintFrom.length && !g.event.length && !g.craftable)
    out.push(t('Ni loot ni boutique connus : souvent un objet vendu en argent réel ou une récompense.'))
  if (g.craftable) out.push(t('Fabricable avec son plan dans un fabricateur.'))
  if (g.armor?.tempMin != null && g.armor.tempMax != null && (g.armor.tempMin <= -150 || g.armor.tempMax >= 150))
    out.push(t('Grande plage de température ({min} à {max} °C) : adaptée aux environnements extrêmes.', { min: g.armor.tempMin, max: g.armor.tempMax }))
  if (g.piece === 'core' && g.weight === 'heavy') out.push(t('Plastron lourd : accepte les gros sacs à dos, mais ralentit et consomme plus d’endurance.'))
  if (g.piece === 'core' && g.weight === 'light') out.push(t('Plastron léger : mobilité maximale, petits sacs à dos uniquement.'))
  if (g.piece === 'undersuit') out.push(t('La combinaison est obligatoire pour porter des pièces d’armure.'))
  if (g.kind === 'weapon' && g.weapon?.type === 'Railgun')
    out.push(t('Arme lourde : attention, elle peut tomber à travers le sol si on la ramasse mal (touche F).'))
  if (g.weapon && !g.weapon.dps && g.weapon.damage)
    out.push(t('Tir unique ou chargé : un chiffre de DPS ne voudrait rien dire, ce sont ses dégâts par tir qui comptent.'))
  if (wikeloAsks) out.push(t('Wikelo en réclame dans {trades} : garde-la de côté.', { trades: nb(wikeloAsks, 'échange') }))
  return out
}

// shops past this are folded
const SHOPS_SHOWN = 8
const shopSpot = (s: GearShop, cart: CartItem | null) => (
  <BuySpot key={`${s.place}|${s.system}`} item={cart} offer={cart ? offerAt(cart.offers, s.place, s.system) : null} href={placeHref(s.place, s.system)}>
    <b>{s.place}</b>
    <span>{s.system}</span>
    <div className="price" title={itemPriceNote(s.seen) ?? undefined}>
      {num(s.price)} aUEC{itemPriceNote(s.seen) ? <small className="price-old">{t('prix à vérifier')}</small> : null}
    </div>
  </BuySpot>
)

export default async function GearPage({ params }: Props) {
  await initLang()
  const slug = (await params).slug
  const g = gearItem(slug)
  if (!g) notFound()
  // copies fold into their twin's sheet (lib/gear/twins.ts), one address per piece
  if (g.slug !== slug) permanentRedirect(`/gear/${g.slug}`)
  const offers = cartOffers(g.shops)
  const cref = refFor('gear', g.slug)
  const cart: CartItem | null = offers.length
    ? { key: `gear:${g.slug}`, kind: 'gear', name: g.name, href: `/gear/${g.slug}`, image: g.thumb ?? g.image ?? null, offers }
    : null
  const all = gear()
  const r = RARITY_GEAR[g.rarity ?? '']
  // Wikelo trades by name, plus those of objects that are this piece (their page leads here)
  const byName = gearWikelo(g)
  const own = wikeloTradesAt(`/gear/${g.slug}`)
  const uniq = (list: typeof byName.asks) => [...new Map(list.map((c) => [c.id, c])).values()]
  const wk = { asks: uniq([...byName.asks, ...own.asks]), gives: uniq([...byName.gives, ...own.gives]) }
  const set = g.kind === 'armor' ? all.filter((x) => x.family === g.family && x.variant === g.variant && x.slug !== g.slug && x.kind === 'armor') : []
  const colours = all
    .filter((x) => x.family === g.family && x.piece === g.piece && x.kind === g.kind && x.slug !== g.slug && x.variant !== g.variant)
    .slice(0, 12)
  const tips = notes(g, wk.asks.length)
  // magazines have no sheet of their own, so link their plans
  const mags = g.weapon ? crafting().blueprints.filter((b) => b.kind === 'magazine' && b.weaponSlug != null && gearSlugOf(b.weaponSlug) === g.slug) : []
  const magazinePlan = mags.find((b) => g.weapon?.magazine != null && b.name.includes(`(${g.weapon.magazine} cap)`)) ?? mags[0]
  const name = gameName(g.name, g.nameFr)
  const cheapest = g.shops.length ? Math.min(...g.shops.map((x) => x.price)) : null
  const family = setOf(g) && setOf(g)!.items.length > 1 ? setOf(g)! : null
  const plan = blueprintForGear(g.slug)
  const w = g.weapon
  const tiles: (GlanceTile | null)[] = [
    g.armor?.reduction ? { key: 'reduction', icon: 'i-shield', label: t('Réduction dégâts'), value: g.armor.reduction, unit: '%' } : null,
    g.armor?.tempMin != null
      ? { key: 'temp', icon: 'i-sun', label: t('Température'), value: `${g.armor.tempMin} / ${g.armor.tempMax}`, unit: '°C', text: true }
      : null,
    g.armor?.radiation ? { key: 'rad', icon: 'i-alert', label: t('Radiations'), value: num(g.armor.radiation), unit: 'REM' } : null,
    g.armor?.capacity ? { key: 'storage', icon: 'i-box', label: t('Stockage'), value: microScu(g.armor.capacity), text: true } : null,
    w?.dps ? { key: 'dps', icon: 'i-target', label: 'DPS', value: num(w.dps), tone: 'red' } : null,
    w?.damage
      ? {
          key: 'damage',
          icon: 'i-target',
          label: t('Dégâts / tir'),
          value: num(w.damage, 1),
          detail: w.pellets && w.pellets > 1 ? t('{n} plombs', { n: w.pellets }) : undefined,
        }
      : null,
    w?.rpm ? { key: 'rpm', icon: 'i-clock', label: t('Cadence'), value: num(w.rpm), unit: t('coups/min') } : null,
    w?.magazine
      ? {
          key: 'mag',
          icon: 'i-box',
          label: t('Chargeur'),
          value: magazinePlan ? (
            <Link href={`/crafting/${magazinePlan.slug}`} title={t('Plan du chargeur')}>
              {w.magazine}
            </Link>
          ) : (
            w.magazine
          ),
          detail: magazinePlan ? t('Son plan se fabrique') : undefined,
        }
      : null,
    w?.range
      ? {
          key: 'range',
          icon: 'i-compass',
          label: t('Portée efficace'),
          value: w.rangeText ?? num(w.range),
          unit: w.rangeText ? undefined : 'm',
          text: Boolean(w.rangeText),
        }
      : null,
  ]
  const glance = tiles.filter((x): x is GlanceTile => x != null)

  return (
    <PageLayout id="gear" label={t('les fiches équipement')}>
      <div style={{ '--rar': r?.color ?? '#475569' }}>
        <WidePage />
        <Breadcrumbs trail={[g.kind === 'weapon' ? [t('Armes'), '/weapons'] : [t('Armures'), '/gear'], [gameName(g.name, g.nameFr), `/gear/${g.slug}`]]} />
        <Link className="back" href={g.kind === 'weapon' ? '/weapons' : '/gear'}>
          ← {g.kind === 'weapon' ? t('Armes') : t('Armures')}
        </Link>
        <ItemHero
          edge="var(--violet)"
          image={g.image}
          alt={name}
          icon={g.kind === 'weapon' ? 'i-target' : 'i-hex'}
          focus={g.kind === 'armor' ? '50% 18%' : undefined}
          plate={g.kind === 'weapon' ? weaponType(g.weapon?.type ?? null) : t(PIECE_LABEL[g.piece ?? ''])}
          maker={g.manufacturer}
          title={name}
          sub={otherName(g.name, g.nameFr) ? g.name : null}
          meta={
            <>
              {r ? <span className="is-rar">{t(r.label)}</span> : null}
              {metaLine([
                g.weight && WEIGHT_LABEL[g.weight] ? t('Armure {weight}', { weight: t(WEIGHT_LABEL[g.weight]).toLowerCase() }) : null,
                g.weapon?.class ? weaponClass(g.weapon.class) : null,
                g.craftable ? t('Fabricable') : null,
              ])}
              {g.event.map((e) =>
                eventHref(e) ? (
                  <Link key={e} href={eventHref(e)!} className="is-warn">
                    {e}
                  </Link>
                ) : (
                  <span key={e} className="is-warn">
                    {e}
                  </span>
                ),
              )}
            </>
          }
          prices={[
            cheapest != null
              ? {
                  label: t('En boutique dès'),
                  value: num(cheapest),
                  unit: 'aUEC',
                  extra: <PriceChartButton kind="item" id={itemKey('gear', g.slug)} title={name} sub={t('Prix en boutique')} />,
                }
              : { label: t('Prix'), value: <span className="is-none">{g.lootable || g.loot ? t('Seulement en butin') : t('Pas en boutique')}</span> },
            ...(g.shops.length ? [{ label: t('Boutiques'), value: g.shops.length }] : []),
          ]}
          actions={
            <>
              {g.kind === 'armor' || cref ? (
                <div role="group" aria-label={t('Suivre cet objet')}>
                  {g.kind === 'armor' ? <ArmorOwnedToggle slug={g.slug} /> : null}
                  {cref ? <CompareToggle cref={cref} /> : null}
                </div>
              ) : null}
              {family || plan ? (
                <div role="group" aria-label={t('Aller plus loin')}>
                  {family ? (
                    <Link href={`/gear/set/${family.slug}`} className="shx-act">
                      <Icon name="i-grid" size={16} />
                      {g.kind === 'weapon' ? t('Toutes les versions') : t('Tout le set')} <span className="shx-count">{family.items.length}</span>
                    </Link>
                  ) : null}
                  {plan ? (
                    <Link href={`/crafting/${plan.slug}`} className="shx-act">
                      <Icon name="i-chip" size={16} /> {t('Plan de fabrication')}
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </>
          }
          fine={
            <>
              <SourceLinks links={[uexLink('items', g.name, `gear-${g.slug}`, t('Prix relevés par les joueurs'))]} />
              <LayoutBar inline />
            </>
          }
        >
          {g.weapon?.attachments ? (
            <p className="shx-note">
              {t('Accessoires :')}{' '}
              {g.weapon.attachments.replace('Optics', t('Optique')).replace('Barrel', t('Canon')).replace('Underbarrel', t('Sous le canon'))}
            </p>
          ) : null}
        </ItemHero>
        <LayoutBar />
        <Zone id="body">
          {glance.length ? (
            <Block id="glance" label={t('En un coup d’œil')}>
              <ItemGlance tiles={glance} />
            </Block>
          ) : null}

          {g.loot || g.lootable || g.shops.length || g.blueprintFrom.length ? (
            <Block id="get" label={t('Où l’obtenir')}>
              <Section title={t("Où l'obtenir")}>
                <div className="detail-cols">
                  {g.loot || g.lootable ? (
                    <section className="panel block">
                      <h2>
                        <Icon name="i-box" size={18} /> {t('Loot')}
                      </h2>
                      <p style={{ color: 'var(--ink)' }}>
                        {t(g.loot) ?? t('Se trouve en loot (caisses, ennemis). L’emplacement exact n’est pas encore documenté par la communauté.')}
                      </p>
                    </section>
                  ) : null}
                  {g.shops.length ? (
                    <section className="panel block">
                      <div className="block-head">
                        <h2>
                          <Icon name="i-compass" size={18} /> {t('En boutique')}
                        </h2>
                        <PriceChartButton kind="item" id={itemKey('gear', g.slug)} title={gameName(g.name, g.nameFr)} sub={t('Prix en boutique')} />
                        {cart ? <CartAdd item={cart} /> : null}
                      </div>
                      {cart ? <RouteAdvice item={cart} /> : null}
                      <div className="spots">{g.shops.slice(0, SHOPS_SHOWN).map((s) => shopSpot(s, cart))}</div>
                      {g.shops.length > SHOPS_SHOWN ? (
                        <details className="ig-more">
                          <summary>{t('Voir les {n} autres boutiques', { n: g.shops.length - SHOPS_SHOWN })}</summary>
                          <div className="spots">{g.shops.slice(SHOPS_SHOWN).map((s) => shopSpot(s, cart))}</div>
                        </details>
                      ) : null}
                    </section>
                  ) : null}
                  {g.blueprintFrom.length ? (
                    <section className="panel block">
                      <h2>
                        <Icon name="i-chip" size={18} /> {t('Plan de fabrication')}
                      </h2>
                      <p className="muted">{t('Le plan peut tomber en récompense de ces contrats :')}</p>
                      <div className="chips">
                        {g.blueprintFrom.map((m) => (
                          <Link key={m.id} href={`/contracts/${m.id}`} className="chip chip--violet" style={{ whiteSpace: 'normal' }}>
                            {t(m.title)}
                          </Link>
                        ))}
                      </div>
                    </section>
                  ) : null}
                </div>
              </Section>
            </Block>
          ) : null}

          {tips.length ? (
            <Block id="tips" label={t('À savoir')}>
              <Section title={t('À savoir')}>
                <ul className="ig-tips">
                  {tips.map((tip) => (
                    <li key={tip}>
                      <Icon name="i-check" size={16} />
                      {tip}
                    </li>
                  ))}
                </ul>
              </Section>
            </Block>
          ) : null}

          {wk.asks.length || wk.gives.length ? (
            <Block id="wikelo" label="Wikelo">
              <Section eyebrow="Wikelo" amber title={wk.asks.length ? t('Wikelo en réclame') : t('Obtenu chez Wikelo')}>
                <div className="grid">
                  {[...wk.asks, ...wk.gives].map((c) => (
                    <WikeloCard key={c.id} c={c} />
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}

          {set.length ? (
            <Block id="set" label={t('Le reste du set')}>
              <Section title={t('Le reste du set {family}', { family: g.family })}>
                <div className="grid gear-grid">
                  {set.map((x) => (
                    <GearCard key={x.slug} g={x} />
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}

          {colours.length ? (
            <Block id="variants" label={t('Autres versions et coloris')}>
              <Section title={g.kind === 'weapon' ? t('Autres versions') : t('Autres coloris')}>
                <div className="grid gear-grid">
                  {colours.map((x) => (
                    <GearCard key={x.slug} g={x} />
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
