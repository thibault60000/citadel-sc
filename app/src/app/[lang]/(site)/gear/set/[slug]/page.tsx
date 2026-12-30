import type { Metadata } from 'next'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { GearCard } from '@/components/gear'
import { ArmorRowOwned, ArmorSetHeroOwned } from '@/components/armor-owned'
import { Icon } from '@/components/icon'
import { ItemGlance, ItemHero, metaLine, type GlanceTile } from '@/components/item-hero'
import { Breadcrumbs } from '@/components/json-ld'
import { gearSet, gearWikelo, inWikelo, crafting } from '@/lib/data'
import { gameName } from '@/lib/game-name'
import type { Gear } from '@/lib/gear/types'
import { nb, num, PIECE_LABEL, RARITY_GEAR, weaponClass, weaponType, WEIGHT_LABEL } from '@/lib/ui'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import '@/styles/page-equipement-set-slug.css'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const s = gearSet((await params).slug)
  if (!s) return { title: t('Équipement') }
  return pageMeta({
    title:
      s.kind === 'weapon'
        ? t('{family} : arme et variantes — Star Citizen', { family: s.family })
        : t('{family} : set d’armure complet — Star Citizen', { family: s.family }),
    description: t('{family} dans Star Citizen : {pieces} et variantes, statistiques, prix en boutique et où les trouver en butin.', {
      family: `${s.family}${s.manufacturer ? ` (${s.manufacturer})` : ''}`,
      pieces: nb(s.items.length, 'pièce'),
    }),
    path: `/gear/set/${s.slug}`,
    image: s.image,
  })
}

const PIECES = ['helmet', 'core', 'arms', 'legs', 'backpack', 'undersuit']

export default async function SetPage({ params }: Props) {
  await initLang()
  const s = gearSet((await params).slug)
  if (!s) notFound()
  const r = RARITY_GEAR[s.rarity ?? '']
  const pieces = PIECES.filter((p) => s.pieces.includes(p))
  // one row per colourway, the plain one first
  const rows = s.variants
    .slice()
    .sort((a, b) => (a === null ? -1 : b === null ? 1 : a.localeCompare(b)))
    .map((v) => ({ variant: v, items: s.items.filter((i) => i.variant === v) }))
  const core = s.items.find((i) => i.piece === 'core' && !i.variant) ?? s.items.find((i) => i.piece === 'core')
  const sample = core ?? s.items[0]
  const shops = s.items.filter((i) => i.shops.length).length
  const plans = s.items.filter((i) => i.blueprintFrom.length).length
  const wk = s.items.filter((i) => inWikelo(i)).length
  const w = sample?.weapon
  const tiles: (GlanceTile | null)[] = [
    sample?.armor?.reduction ? { key: 'reduction', icon: 'i-shield', label: t('Réduction (torse)'), value: sample.armor.reduction, unit: '%' } : null,
    sample?.armor?.tempMin != null
      ? { key: 'temp', icon: 'i-sun', label: t('Température'), value: `${sample.armor.tempMin} / ${sample.armor.tempMax}`, unit: '°C', text: true }
      : null,
    sample?.armor?.radiation ? { key: 'rad', icon: 'i-alert', label: t('Radiations'), value: num(sample.armor.radiation), unit: 'REM' } : null,
    w?.dps ? { key: 'dps', icon: 'i-target', label: 'DPS', value: num(w.dps), tone: 'red' } : null,
    w?.magazine ? { key: 'mag', icon: 'i-box', label: t('Chargeur'), value: w.magazine } : null,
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
  const bps = crafting().blueprints.filter((b) => b.setSlug === s.slug)
  const trades = new Map<string, string>()
  for (const i of s.items) {
    const w = gearWikelo(i)
    for (const c of [...w.gives, ...w.asks]) trades.set(c.id, c.name)
  }
  const parent: [string, string] = s.kind === 'weapon' ? [t('Armes'), '/weapons'] : [t('Armures'), '/gear']
  const baseSlugs =
    s.kind === 'armor'
      ? pieces
          .map((p) => s.items.find((i) => i.piece === p && !i.variant) ?? s.items.find((i) => i.piece === p))
          .filter((x): x is Gear => Boolean(x))
          .map((x) => x.slug)
      : []

  return (
    <div style={{ '--rar': r?.color ?? '#475569' }}>
      <WidePage />
      <Breadcrumbs trail={[parent, [s.family, `/gear/set/${s.slug}`]]} />
      <Link className="back" href={s.kind === 'weapon' ? '/weapons' : '/gear'}>
        ← {s.kind === 'weapon' ? t('Armes') : t('Armures')}
      </Link>

      <ItemHero
        edge="var(--violet)"
        image={core?.image ?? s.image}
        alt={s.family}
        icon={s.kind === 'weapon' ? 'i-target' : 'i-hex'}
        focus={s.kind === 'armor' ? '50% 18%' : undefined}
        plate={s.kind === 'weapon' ? t('Modèle d’arme') : t('Set d’armure')}
        maker={s.manufacturer}
        title={s.family}
        meta={
          <>
            {s.rarities.map((x) => (
              <span key={x} className={`chip ${RARITY_GEAR[x]?.tone ?? ''}`}>
                {t(RARITY_GEAR[x]?.label ?? x)}
              </span>
            ))}
            {metaLine([
              s.weight && WEIGHT_LABEL[s.weight] ? t('Armure {weight}', { weight: t(WEIGHT_LABEL[s.weight]).toLowerCase() }) : null,
              sample?.weapon?.type ? weaponType(sample.weapon.type) : null,
              sample?.weapon?.class ? weaponClass(sample.weapon.class) : null,
            ])}
          </>
        }
        prices={
          s.kind === 'armor'
            ? [
                { label: t('Pièces'), value: s.pieces.length },
                { label: t('Coloris'), value: s.variants.length },
              ]
            : [{ label: t('Versions'), value: s.items.length }]
        }
        actions={s.kind === 'armor' ? <ArmorSetHeroOwned slugs={s.items.map((i) => i.slug)} baseSlugs={baseSlugs} /> : undefined}
      >
        {s.loot ? (
          <p className="shx-note set-loot">
            <Icon name="i-box" size={16} /> {t(s.loot)}
          </p>
        ) : null}
        {s.items.some((i) => i.lootable) || shops || plans || wk ? (
          <div className="gear-flags">
            {s.items.some((i) => i.lootable) ? <span className="flag flag--loot">{t('Lootable')}</span> : null}
            {shops ? <span className="flag flag--shop">{t('{n} en boutique', { n: shops })}</span> : null}
            {plans ? (
              <a href="#plans" className="flag flag--bp">
                {t('{n} avec plan', { n: plans })}
              </a>
            ) : null}
            {wk ? (
              <a href="#plans" className="flag flag--wk">
                {t('{n} pour Wikelo', { n: wk })}
              </a>
            ) : null}
          </div>
        ) : null}
      </ItemHero>
      <ItemGlance tiles={glance} />

      {s.kind === 'armor' ? (
        <Section title={t('Toutes les pièces')} stacked>
          <div className="set-rows">
            {rows.map((row, i) => (
              <details key={row.variant ?? 'base'} className="panel set-row" open={i < 3}>
                <summary>
                  <b>{row.variant ?? t('Standard')}</b>
                  <span className="muted">{nb(row.items.length, 'pièce')}</span>
                  {[...new Set(row.items.map((x) => x.rarity))].map((x) =>
                    x ? (
                      <span key={x} className={`chip ${RARITY_GEAR[x]?.tone ?? ''}`}>
                        {t(RARITY_GEAR[x]?.label)}
                      </span>
                    ) : null,
                  )}
                  <ArmorRowOwned slugs={row.items.map((x) => x.slug)} label={row.variant ?? t('Standard')} />
                  <span className="set-row-fold" aria-hidden="true">
                    <Icon name="i-chevron" size={14} />
                  </span>
                </summary>
                <div className="set-slots" style={{ gridTemplateColumns: `repeat(${pieces.length}, minmax(0, 1fr))` }}>
                  {pieces.map((p) => {
                    const it = row.items.find((x: Gear) => x.piece === p)
                    return it ? (
                      <GearCard key={p} g={it} />
                    ) : (
                      <div key={p} className="set-slot-empty">
                        <span>{t(PIECE_LABEL[p])}</span>
                        <small>{t('pas dans ce coloris')}</small>
                      </div>
                    )
                  })}
                </div>
              </details>
            ))}
          </div>
        </Section>
      ) : (
        <Section title={t('Toutes les versions')}>
          <div className="grid gear-grid">
            {s.items.map((g) => (
              <GearCard key={g.slug} g={g} />
            ))}
          </div>
        </Section>
      )}
      {bps.length || trades.size ? (
        <Section id="plans" title={bps.length ? t('Plans de fabrication') : t('Échanges Wikelo')}>
          {bps.length ? (
            <div className="chips">
              {bps.map((b) => (
                <Link key={b.slug} href={`/crafting/${b.slug}`} className="chip chip--link">
                  {gameName(b.name, b.nameFr)} →
                </Link>
              ))}
            </div>
          ) : null}
          {trades.size ? (
            <div className="chips" style={{ marginTop: bps.length ? 10 : 0 }}>
              {[...trades].map(([id, name]) => (
                <Link key={id} href={`/wikelo/${id}`} className="chip chip--link chip--amber">
                  Wikelo : {name} →
                </Link>
              ))}
            </div>
          ) : null}
        </Section>
      ) : null}
    </div>
  )
}
