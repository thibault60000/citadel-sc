import { Pic } from '@/components/pic'
import { SalvageArt, type SalvageArtKind } from '@/components/salvage-art'
import { salvageGear, ships } from '@/lib/data'
import { kilonewtons, pct } from '@/lib/salvage/gear'
import type { SalvageHead, SalvageModule, TractorBeam } from '@/lib/salvage/gear-types'
import { shortGear } from '@/lib/links'
import { nb, num } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'
import '@/styles/cards.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Matériel de salvage SC : têtes, modules et rayons tracteurs'),
  description: t(
    'Les têtes de salvage, les modules de raclage et les rayons tracteurs de SC : stats expliquées simplement, prix, boutiques et vaisseaux équipés.',
  ),
  path: '/salvage/gear',
}))

type Item = SalvageHead | TractorBeam | SalvageModule
interface Pill {
  label: string
}

// ships that come with an item from the factory; paint and reward copies fold into their base ship
function carriers(): Map<string, string[]> {
  const by = new Map<string, Set<string>>()
  const list = ships()
  for (const s of list) {
    if (list.some((o) => o !== s && s.slug.startsWith(`${o.slug}-`) && o.utility.length)) continue
    for (const u of s.utility) by.set(u.name.toLowerCase(), (by.get(u.name.toLowerCase()) ?? new Set()).add(s.name))
  }
  return new Map([...by].map(([k, v]) => [k, [...v].sort()]))
}

const artKind = (x: Item): SalvageArtKind => ('force' in x ? 'beam' : 'kind' in x ? x.kind : 'head')

function pills(x: Item): Pill[] {
  if ('force' in x)
    return [
      ...(x.force != null ? [{ label: t('Poussée {n} kN', { n: num(kilonewtons(x.force)) }) }] : []),
      ...(x.range != null ? [{ label: t('Portée {n} m', { n: num(x.range) }) }] : []),
      ...(x.angle != null ? [{ label: t('Angle {n}°', { n: num(x.angle) }) }] : []),
    ]
  if ('kind' in x)
    return x.kind === 'tractor'
      ? [{ label: t('Ajoute un rayon tracteur à la tête') }]
      : [
          ...(x.speed != null ? [{ label: t('Découpe {n} %', { n: num(pct(x.speed)) }) }] : []),
          ...(x.radius != null ? [{ label: t('Rayon {n} %', { n: num(pct(x.radius)) }) }] : []),
          ...(x.efficiency != null ? [{ label: t('Matière récupérée {n} %', { n: num(pct(x.efficiency)) }) }] : []),
        ]
  return [{ label: t('{n} modules', { n: x.modules }) }, ...(x.range != null ? [{ label: t('Portée {n} m', { n: num(x.range) }) }] : [])]
}

function Card({ x, on, kind }: { x: Item; on: string[]; kind: string }) {
  const shops = x.shops.slice(0, 3)
  return (
    <div className="card mg-card" id={x.slug}>
      <span className="mg-card-pic">
        {x.image ? (
          <Pic src={x.image} alt="" icon="i-recycle" width={96} />
        ) : (
          <SalvageArt kind={artKind(x)} size={'size' in x ? x.size : null} name={x.name} maker={x.manufacturer} />
        )}
      </span>
      <span className="mg-card-body">
        <span className="mg-kind">{kind}</span>
        <b>{shortGear(x.name)}</b>
        {x.manufacturer ? <span className="muted">{x.manufacturer}</span> : null}
        <span className="mg-card-stats">
          {pills(x).map((p) => (
            <span key={p.label} className="mg-pill">
              {p.label}
            </span>
          ))}
        </span>
        {on.length ? (
          <span className="muted">{t('D’origine : {list}', { list: on.slice(0, 5).join(', ') + (on.length > 5 ? ` +${on.length - 5}` : '') })}</span>
        ) : null}
        <span className="mg-price">{x.price != null ? t('dès {price} aUEC', { price: num(x.price) }) : t('Pas en boutique')}</span>
        {shops.length ? <span className="muted">{shops.map((s) => s.name).join(' · ')}</span> : null}
      </span>
    </div>
  )
}

export default async function SalvageGearPage() {
  await initLang()
  const g = salvageGear()
  const on = carriers()
  const scrapers = g.modules.filter((m) => m.kind === 'scraper')
  const tractors = g.modules.filter((m) => m.kind === 'tractor')
  const groups: { id: string; title: string; hint: string; kind: string; list: Item[] }[] = [
    {
      id: 'tetes',
      title: t('Têtes de salvage'),
      hint: t('Elles dépouillent les épaves pour en tirer de la matière. Chaque tête a ses emplacements de module : c’est là que se joue la différence.'),
      kind: t('Tête de salvage'),
      list: g.heads,
    },
    {
      id: 'modules-raclage',
      title: t('Modules de raclage'),
      hint: t('Se montent dans la tête. Les pourcentages comparent le module à une tête nue : vitesse de découpe, rayon du faisceau et matière récupérée.'),
      kind: t('Module de raclage'),
      list: scrapers,
    },
    ...(tractors.length
      ? [
          {
            id: 'modules-tracteur',
            title: t('Modules tracteur'),
            hint: t('Ils donnent un rayon tracteur à la tête, pour ramener les morceaux de coque vers la soute.'),
            kind: t('Module tracteur'),
            list: tractors,
          },
        ]
      : []),
    ...[
      { size: 1, title: t('Rayons tracteurs S1'), hint: t('Pour les petits vaisseaux : Cutlass, Nomad, MPUV…') },
      { size: 2, title: t('Rayons tracteurs S2'), hint: t('Pour les cargos, les vaisseaux de transport et les soutiens.') },
      { size: 3, title: t('Rayons tracteurs S3'), hint: t('Pour les grands cadres de salvage.') },
    ].map(({ size, title, hint }) => ({
      id: `rayons-s${size}`,
      title,
      hint,
      kind: t('Rayon tracteur S{size}', { size }),
      list: g.beams.filter((b) => b.size === size),
    })),
  ]
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Données du jeu')} title={t('Matériel de salvage')}>
        <div className="chips" style={{ marginTop: 14 }}>
          {groups
            .filter((x) => x.list.length)
            .map((x) => (
              <a key={x.id} href={`#${x.id}`} className="chip chip--link">
                {x.title} <span className="muted">{x.list.length}</span>
              </a>
            ))}
        </div>
      </PageHead>

      {groups.map((x) =>
        x.list.length ? (
          <Section key={x.id} id={x.id} title={x.title} stacked aside={<span className="muted">{nb(x.list.length, 'équipement')}</span>}>
            <div className="mg-grid">
              {x.list.map((it) => (
                <Card key={it.slug} x={it} on={on.get(it.name.toLowerCase()) ?? []} kind={x.kind} />
              ))}
            </div>
          </Section>
        ) : null,
      )}
    </>
  )
}
