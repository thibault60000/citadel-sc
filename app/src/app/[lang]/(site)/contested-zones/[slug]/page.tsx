import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import { pageMeta } from '@/lib/seo'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/icon'
import { Linked } from '@/components/linked'
import { Pic } from '@/components/pic'
import { TimerAside } from '@/components/timers'
import { ZoneFinds } from '@/components/wikelo-finds'
import { Zone3D } from '@/components/zone-3d'
import { MARKER_STYLE, ZONES, zone } from '@/lib/contested/zones'
import { contestedGrid } from '@/lib/data'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'

export const revalidate = false
export const generateStaticParams = async () => ZONES.map((z) => ({ slug: z.slug }))

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const z = zone((await params).slug)
  if (!z) return { title: t('Zone contestée') }
  return pageMeta({
    title: t('{name} : plan, cartes d’accès et butin — Star Citizen', { name: t(z.name) }),
    description: t('{name}, zone contestée de Pyro dans Star Citizen : {summary}', { name: t(z.name), summary: t(z.summary) }),
    path: `/contested-zones/${z.slug}`,
    image: z.cover,
  })
}

export default async function ZonePage({ params }: Props) {
  await initLang()
  const z = zone((await params).slug)
  const grid = z ? contestedGrid(z.slug) : undefined
  if (!z || !grid) notFound()
  const i = ZONES.indexOf(z)
  const prev = ZONES[i - 1]
  const next = ZONES[i + 1]
  const loot = z.markers.filter((m) => m.kind === 'board' || m.kind === 'loot' || m.kind === 'terminal')

  return (
    <>
      <WidePage />
      <Breadcrumbs
        trail={[
          [t('Zones contestées'), '/contested-zones'],
          [t(z.name), `/contested-zones/${z.slug}`],
        ]}
      />
      <Link className="back" href="/contested-zones">
        ← {t('Zones contestées')}
      </Link>

      <section className="hero" style={{ minHeight: 340 }}>
        <div className="hero-bg">
          <Pic src={z.cover} alt="" icon="i-target" eager />
        </div>
        <div className="hero-body" style={{ maxWidth: 820 }}>
          <p className="eyebrow">{t(z.kicker)}</p>
          <h1>{t(z.name)}</h1>
          <div className="hero-meta">
            <span className="chip chip--cyan">
              {/* one span so the links stay inline when it wraps */}
              <span>
                <Linked text={t(z.where)} />
              </span>
            </span>
          </div>
        </div>
      </section>

      <section className="guide-facts">
        <div className="guide-fact guide-fact--violet">
          <span>{t('Cartes mères')}</span>
          <b>{z.boards.length ? z.boards.join(' · ') : t('Aucune : cartes rouges')}</b>
        </div>
        {z.needs.map((n) => (
          <div key={n} className="guide-fact">
            <span>{t('À prévoir')}</span>
            <b>{t(n)}</b>
          </div>
        ))}
      </section>

      <section className="panel cz-viewer" id="path">
        <Zone3D grid={grid} levels={z.levels} markers={z.markers} />
      </section>

      <div className="guide-layout" style={{ marginTop: 22 }}>
        <div className="guide-main">
          <h2 className="guide-h2">{t('Le parcours')}</h2>
          <ol className="guide-steps">
            {z.steps.map((s, n) => (
              <li key={s.title} className="panel guide-step">
                <div className="guide-step-body">
                  <span className="guide-step-n">{n + 1}</span>
                  <h3>{t(s.title)}</h3>
                  <ul>
                    {s.text.map((x) => (
                      <li key={x}>
                        <Linked text={t(x)} />
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <aside className="guide-side">
          <TimerAside path={`/contested-zones/${z.slug}`} />
          {loot.length ? (
            <section className="panel block" id="loot">
              <h2>
                <Icon name="i-box" size={18} /> {t('Butin')}
              </h2>
              <ul className="cz-loot">
                {loot.map((m) => (
                  <li key={`${m.label}-${m.x}`} style={{ '--mk': MARKER_STYLE[m.kind].color }}>
                    <b>{t(m.label)}</b>
                    {m.note ? <span>{t(m.note)}</span> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <div className="guide-links">
            {prev ? (
              <Link className="btn btn--ghost" href={`/contested-zones/${prev.slug}`}>
                ← {t(prev.name)}
              </Link>
            ) : null}
            {next ? (
              <Link className="btn" href={`/contested-zones/${next.slug}`}>
                {t('Étape suivante : {name}', { name: t(next.name) })} →
              </Link>
            ) : null}
            <Link className="btn btn--ghost" href="/guides/contested-zones">
              {t('Guide complet')} →
            </Link>
          </div>
        </aside>
      </div>
      <ZoneFinds slug={z.slug} />
    </>
  )
}
