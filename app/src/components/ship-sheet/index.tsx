// ship sheet (/ships/<slug>); each part is a movable <Block>, and with `only` the sheet renders just those parts,
// bare, for « Mon tableau de bord »
import { isValidElement, type ReactNode } from 'react'
import { MoreLink } from '@/components/link'
import { STAT_ICON, ShipCard, WikeloCard, type StatIcon } from '@/components/cards'
import { Icon } from '@/components/icon'
import { UpgradeDialog } from '@/components/upgrade-dialog'
import { ShipGlance, type GlanceItem } from '@/components/ship-glance'
import { ConceptFacts } from '@/components/concept-sheet'
import { isConcept } from '@/lib/ships/concepts'
import { baseShip, modularArt, shipCargo, shipImage, shipResupply, supplyPrices, ships, wikeloForShip, type Ship } from '@/lib/data'
import { ShipResupply } from '@/components/ship-resupply'
import { ShipFit, ShipFitPower } from '@/components/ship-fit'
import { fitUnits } from '@/lib/ships/fit-units'
import { shipFit } from '@/lib/ships/fit'
import { wikeloTradesAt } from '@/lib/links'
import { shipPods } from '@/lib/mining/gear'
import { modularFor } from '@/lib/ships/modular-ships'
import { noteFor } from '@/lib/ships/modular-notes'
import { ModuleBay } from '@/components/module-bay'
import { ModuleNote } from '@/components/module-note'
import { glance, standing, type GlanceKey } from '@/lib/ships/compare'
import { cartOffers } from '@/lib/cart/offers'
import type { CartItem } from '@/lib/cart/types'
import { upgradesFor } from '@/lib/ships/upgrades'
import { Block, PageLayout, Zone } from '@/components/page-layout'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { shipUrlSlug } from '@/lib/ships/url'
import { t } from '@/i18n/runtime'
import { CombatPanel, StealthPanel } from './combat'
import type { Rank } from './figures'
import { FlightPanel, TravelPanel } from './flight'
import { ShipHeader } from './header'
import { HoldPanel } from './hold'
import { LifePanel, lifeStats } from './life'
import { PricePanel } from './price'
import { InsurancePanel, SpecsPanel } from './specs'
// last, after the styles of the components above
import '@/styles/sheet-hero.css'
import '@/styles/page-vaisseaux-slug.css'

const GLANCE_ICON: Record<GlanceKey, StatIcon> = {
  dps: 'dps',
  shield: 'shield',
  hull: 'hull',
  scm: 'speed',
  max: 'max',
  agility: 'agility',
  cargo: 'cargo',
  ore: 'ore',
  quantum: 'quantum',
  price: 'price',
  claim: 'claim',
}

function Part({ id, label, only, children }: { id: string; label: string; only?: string[]; children: ReactNode }) {
  if (!only)
    return (
      <Block id={id} label={label}>
        {children}
      </Block>
    )
  return only.includes(id) ? <div className="ship-part">{children}</div> : null
}
// display: contents normally; a real column on the wide display (styles/wide.css), where the main zone splits in two
function Col({ kind, only, children }: { kind: 'top' | 'wide' | 'narrow'; only?: string[]; children: ReactNode }) {
  return only ? <>{children}</> : <div className={`ship-col ship-col--${kind}`}>{children}</div>
}
function Z({ id, className, only, children }: { id: string; className?: string; only?: string[]; children: ReactNode }) {
  return only ? (
    <>{children}</>
  ) : (
    <Zone id={id} className={className}>
      {children}
    </Zone>
  )
}

export function ShipSheet({ s, only }: { s: Ship; only?: string[] }) {
  const all = ships()
  // Wikelo trades giving this ship (or its special version) or asking for it; its object page links here
  const trades = wikeloTradesAt(`/ships/${shipUrlSlug(s.slug)}`)
  const wk = [...new Map([...wikeloForShip(s), ...trades.gives].map((c) => [c.id, c])).values()]
  const wkAsks = trades.asks
  const base = baseShip(s.nameEn)
  const family = all.filter((x) => x.manufacturer === s.manufacturer && x.slug !== s.slug && x.images.length).slice(0, 4)
  const hero = shipImage(s)
  // swappable modules (Retaliator, Apollo, Aurora Mk II)
  const modular = modularFor(s.slug)
  const modNote = noteFor(s.slug)
  const slots = upgradesFor(s)
  const offers = cartOffers(s.buy)
  const cart: CartItem | null = offers.length
    ? { key: `ship:${s.slug}`, kind: 'ship', name: s.name, href: `/ships/${shipUrlSlug(s.slug)}`, image: hero ?? null, offers }
    : null
  // weapons, tools and components as cards, with the power grid they switch (lib/ships/fit.ts)
  const fit = shipFit(s)
  // rank among its kind for one stat
  const rank: Rank = (get, low = false) => standing(all, s, get, low)
  const glanceItems: GlanceItem[] = glance(all, s).map((x) => ({ ...x, icon: STAT_ICON[GLANCE_ICON[x.key]] }))

  const crates = shipCargo(s.slug)
  const hold = s.hold ?? []
  const topCrate = crates?.sizes.length ? Math.max(...crates.sizes) : null
  // the ATLS GEO has no hold, only the pod on its back
  const pods = shipPods(s.slug)
  const ore = s.ore || (pods.stock && pods.count ? pods.stock.capacity * pods.count : null)
  const life = lifeStats(s)
  const loaners = (s.loaners ?? []).map((l) => all.find((x) => x.slug === l)).filter((x): x is Ship => Boolean(x))
  const crew = s.crew.max
    ? s.crew.min && s.crew.min !== s.crew.max
      ? `${Math.min(s.crew.min, s.crew.max)} – ${Math.max(s.crew.min, s.crew.max)}`
      : String(s.crew.max)
    : null
  // none for a concept, since the game files have no figures yet
  const restock = isConcept(s) ? null : shipResupply(s)
  const sheet = (
    <>
      {only ? null : <ShipHeader s={s} hero={hero} crew={crew} topCrate={topCrate} />}
      {!only && isConcept(s) ? <ConceptFacts s={s} /> : null}
      <Z only={only} id="top">
        <Part only={only} id="glance" label={t('En un coup d’œil')}>
          <ShipGlance stats={glanceItems} />
        </Part>
      </Z>

      <div className={only ? 'ship-parts' : 'ship-grid'}>
        <Z only={only} id="main" className="ship-main">
          <Col only={only} kind="top">
            {/* the power panel sits in the side column, or beside the loadout on a wide screen (styles/wide.css), with one state */}
            {fit.loadout.length || fit.parts.length ? (
              <Part only={only} id="parts" label={t('Armement et composants')}>
                <ShipFit
                  slug={s.slug}
                  loadout={fit.loadout}
                  bays={fit.bays}
                  parts={fit.parts}
                  presets={fit.presets}
                  kinds={fit.kinds}
                  grid={fit.grid}
                  inline={Boolean(only)}
                />
              </Part>
            ) : null}
          </Col>

          <Col only={only} kind="narrow">
            <Part only={only} id="combat" label={t('Combat')}>
              <CombatPanel s={s} rank={rank} />
            </Part>

            {s.speed?.scm || s.speed?.max || s.agility?.pitch ? (
              <Part only={only} id="flight" label={t('Pilotage')}>
                <FlightPanel s={s} rank={rank} />
              </Part>
            ) : null}
          </Col>

          <Col only={only} kind="wide">
            {hold.length || crates || ore || s.fuelPods ? (
              <Part only={only} id="hold" label={t('Soute')}>
                <HoldPanel s={s} rank={rank} crates={crates} hold={hold} topCrate={topCrate} pods={pods} ore={ore} modular={modular} />
              </Part>
            ) : null}

            {modular || modNote ? (
              <Part only={only} id="modules" label={t('Modules')}>
                <section className="panel block" id="modules">
                  <div className="block-head">
                    <h2>
                      <Icon name="i-swap" size={18} /> {t('Modules')}
                    </h2>
                    <MoreLink href="/ships/modules">{t('Tous les modules')}</MoreLink>
                  </div>
                  {modular ? (
                    <ModuleBay id={modular.id} compact plan={modularArt(modular.slugs, modular.hull).plan} />
                  ) : modNote ? (
                    <ModuleNote id={modNote.id} compact />
                  ) : null}
                </section>
              </Part>
            ) : null}

            {life.length ? (
              <Part only={only} id="life" label={t('Vie à bord')}>
                <LifePanel life={life} />
              </Part>
            ) : null}

            {s.buy.length || s.rent.length || s.msrp || s.release?.pledge ? (
              <Part only={only} id="price" label={t('Prix et où l’acheter')}>
                <PricePanel s={s} rank={rank} cart={cart} />
              </Part>
            ) : null}
          </Col>
        </Z>

        <Z only={only} id="side" className="ship-side">
          {s.quantum?.speed || s.quantum?.range || s.fuel ? (
            <Part only={only} id="travel" label={t('Voyage')}>
              <TravelPanel s={s} rank={rank} />
            </Part>
          ) : null}

          {restock ? (
            <Part only={only} id="resupply" label={t('Ravitailler et réarmer')}>
              <ShipResupply r={restock} rmc={supplyPrices().rmc} />
            </Part>
          ) : null}

          {s.signature?.ir || s.signature?.em || s.signature?.emIdle || s.signature?.cs ? (
            <Part only={only} id="stealth" label={t('Discrétion')}>
              <StealthPanel s={s} rank={rank} />
            </Part>
          ) : null}
          {/* power figures by flight mode, under travel and stealth (formerly « Modes de vol ») */}
          {fit.grid ? (
            <Part only={only} id="modes" label={t('Alimentation')}>
              <ShipFitPower slug={s.slug} grid={fit.grid} cards={fitUnits([...fit.loadout, ...fit.parts])} />
            </Part>
          ) : null}

          {s.insurance?.claim ? (
            <Part only={only} id="insurance" label={t('Assurance')}>
              <InsurancePanel s={s} rank={rank} />
            </Part>
          ) : null}

          {crew || s.crew.weapon || s.dims || s.mass || loaners.length ? (
            <Part only={only} id="specs" label={t('Fiche technique')}>
              <SpecsPanel s={s} crew={crew} loaners={loaners} />
            </Part>
          ) : null}
        </Z>
      </div>
      <Z only={only} id="bottom">
        {base ? (
          <Part only={only} id="base" label={t('Le modèle de base')}>
            <Section title={t('Le modèle de base')}>
              <div className="grid">
                <ShipCard s={base} />
              </div>
            </Section>
          </Part>
        ) : null}
        {wk.length ? (
          <Part only={only} id="wikelo" label="Wikelo">
            <Section eyebrow="Wikelo" amber title={s.wikelo ? t('Comment l’obtenir') : t('Version spéciale chez Wikelo')}>
              <div className="grid">
                {wk.map((c) => (
                  <WikeloCard key={c.id} c={c} />
                ))}
              </div>
            </Section>
          </Part>
        ) : null}
        {wkAsks.length ? (
          <Part only={only} id="wikelo-asks" label={t('Wikelo en réclame')}>
            <Section eyebrow="Wikelo" amber title={t('Wikelo en réclame')}>
              <div className="grid">
                {wkAsks.map((c) => (
                  <WikeloCard key={c.id} c={c} />
                ))}
              </div>
            </Section>
          </Part>
        ) : null}
        {family.length ? (
          <Part only={only} id="family" label={t('Même constructeur')}>
            <Section title={t('Chez {maker}', { maker: s.manufacturer })}>
              <div className="grid">
                {family.map((x) => (
                  <ShipCard key={x.slug} s={x} />
                ))}
              </div>
            </Section>
          </Part>
        ) : null}
      </Z>
      {!only && slots.some((x) => x.options.length) ? <UpgradeDialog slug={s.slug} ship={cart} /> : null}
    </>
  )
  return only ? (
    sheet
  ) : (
    <PageLayout id="ship" label={t('les fiches vaisseau')}>
      <WidePage />
      {sheet}
    </PageLayout>
  )
}

// walks the tree the sheet builds, in sheet order, without rendering anything
export function shipParts(s: Ship): { id: string; label: string }[] {
  const out: { id: string; label: string }[] = []
  const walk = (n: unknown) => {
    if (Array.isArray(n)) return n.forEach(walk)
    if (!isValidElement(n)) return
    const props = n.props as { id?: string; label?: string; children?: unknown }
    if (n.type === Part && props.id) out.push({ id: props.id, label: props.label ?? props.id })
    walk(props.children)
  }
  walk(ShipSheet({ s, only: [] }))
  return out
}
