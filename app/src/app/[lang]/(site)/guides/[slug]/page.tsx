import type { Metadata } from 'next'
import { Breadcrumbs, GuideLd } from '@/components/json-ld'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { MissionCard } from '@/components/cards'
import { Icon } from '@/components/icon'
import { TimerAside } from '@/components/timers'
import { Linked } from '@/components/linked'
import { Pic } from '@/components/pic'
import { missions } from '@/lib/data'
import { GUIDES, playGuide } from '@/lib/guides/content'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { GuidePlan } from '@/components/guide-plan'

export const revalidate = false
export const generateStaticParams = async () => GUIDES.map((g) => ({ slug: g.slug }))

type Props = { params: Promise<{ slug: string }> }

// cargo boxes drawn to scale: 1 SCU = 1.25 m cube
const BOXES = [
  { scu: 1, l: 1, w: 1, h: 1 },
  { scu: 2, l: 2, w: 1, h: 1 },
  { scu: 4, l: 2, w: 2, h: 1 },
  { scu: 8, l: 2, w: 2, h: 2 },
  { scu: 16, l: 4, w: 2, h: 2 },
  { scu: 24, l: 6, w: 2, h: 2 },
  { scu: 32, l: 8, w: 2, h: 2 },
]

function Containers() {
  const u = 14
  return (
    <Section id="crates" title={t('Les tailles de caisses, à l’échelle')}>
      <div className="panel crates">
        {BOXES.map((b) => {
          // isometric box: length along x, width along the depth axis, height up
          const L = b.l * u
          const W = b.w * u * 0.5
          const H = b.h * u
          const pad = 4
          const w = L + W + pad * 2
          const h = H + W + pad * 2
          return (
            <figure key={b.scu} className="crate">
              <svg viewBox={`0 0 ${w} ${h}`} width={w * 1.6} height={h * 1.6} aria-hidden="true">
                <g transform={`translate(${pad} ${pad})`}>
                  <path d={`M0 ${W} L${W} 0 L${W + L} 0 L${L} ${W} Z`} className="crate-top" />
                  <path d={`M${L} ${W} L${W + L} 0 L${W + L} ${H} L${L} ${W + H} Z`} className="crate-side" />
                  <path d={`M0 ${W} H${L} V${W + H} H0 Z`} className="crate-front" />
                </g>
              </svg>
              <figcaption>
                <b>{b.scu} SCU</b>
                <span>
                  {(b.l * 1.25).toLocaleString(intlLocale())} × {(b.w * 1.25).toLocaleString(intlLocale())} × {(b.h * 1.25).toLocaleString(intlLocale())} m
                </span>
              </figcaption>
            </figure>
          )
        })}
      </div>
    </Section>
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const g = playGuide((await params).slug)
  if (!g) return { title: t('Guide') }
  return pageMeta({
    title: t('{title} : guide Star Citizen', { title: t(g.title) }),
    description: t(g.summary),
    path: `/guides/${g.slug}`,
    image: g.cover,
  })
}

export default async function PlayGuidePage({ params }: Props) {
  await initLang()
  const g = playGuide((await params).slug)
  if (!g) notFound()
  // one card per contract title; the game file repeats them per location
  const seen = new Set<string>()
  const contracts = g.contracts
    ? missions()
        .missions.filter((m) => !m.retired && g.contracts!.test(m.titleEn) && !seen.has(m.titleEn) && seen.add(m.titleEn))
        .slice(0, 9)
    : []

  return (
    <>
      <WidePage />
      <Breadcrumbs
        trail={[
          [t('Guides'), '/guides'],
          [t(g.title), `/guides/${g.slug}`],
        ]}
      />
      <GuideLd
        g={g}
        title={t('{title} : guide Star Citizen', { title: t(g.title) })}
        summary={t(g.summary)}
        steps={g.steps.map((x) => ({ name: t(x.title), text: x.text.map((p) => t(p)).join(' ') }))}
        path={`/guides/${g.slug}`}
      />
      <Link className="back" href="/guides">
        ← {t('Guides')}
      </Link>

      <section className={g.render ? 'hero hero--render' : 'hero'} style={{ minHeight: 400 }}>
        <div className="hero-bg">
          <Pic src={g.cover} alt="" icon="i-compass" eager />
        </div>
        <div className="hero-body" style={{ maxWidth: 820 }}>
          <p className="eyebrow">{t(g.kicker)}</p>
          <h1>{t(g.title)}</h1>
          <p className="lead">{t(g.summary)}</p>
          <div className="hero-meta">
            <span className="chip">{t(g.system)}</span>
            <span className="chip">{t('{n} étapes', { n: g.steps.length })}</span>
          </div>
        </div>
      </section>

      <section className="guide-facts">
        {g.facts.map((f) => (
          <div key={f.label} className={`guide-fact${f.tone ? ` guide-fact--${f.tone}` : ''}`}>
            <span>{t(f.label)}</span>
            <b>{t(f.value)}</b>
          </div>
        ))}
      </section>

      {g.plan ? <GuidePlan plan={g.plan} /> : null}

      <div className={g.plan ? 'guide-layout gp-after' : 'guide-layout'}>
        <div className="guide-main" id="steps">
          <h2 className="guide-h2">{g.plan ? t('3. Le contrat final, pas à pas') : t('Pas à pas')}</h2>
          <ol className="guide-steps">
            {g.steps.map((s, i) => (
              <li key={s.title} id={`step-${i + 1}`} className={`panel guide-step${s.image ? ' guide-step--pic' : ''}`}>
                <div className="guide-step-body">
                  <span className="guide-step-n">{i + 1}</span>
                  <h3>{t(s.title)}</h3>
                  <ul>
                    {s.text.map((x) => (
                      <li key={x}>
                        <Linked text={t(x)} />
                      </li>
                    ))}
                  </ul>
                  {s.tip ? (
                    <p className="guide-tip">
                      <Icon name="i-alert" size={16} /> <Linked text={t(s.tip)} />
                    </p>
                  ) : null}
                </div>
                {s.image ? (
                  <div className="guide-step-pic">
                    <Pic src={s.image} alt={t(s.title)} width={640} />
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        </div>

        <aside className="guide-side">
          <TimerAside path={`/guides/${g.slug}`} />
          <section className="panel block" id="gear">
            <h2>
              <Icon name="i-box" size={18} /> {t('À emporter')}
            </h2>
            <ul className="guide-list">
              {g.gear.map((x) => (
                <li key={x}>
                  <Linked text={t(x)} />
                </li>
              ))}
            </ul>
          </section>
          <section className="panel block" id="rewards">
            <h2>
              <Icon name="i-check" size={18} /> {t('Ce que ça rapporte')}
            </h2>
            <ul className="guide-list guide-list--green">
              {g.rewards.map((x) => (
                <li key={x}>
                  <Linked text={t(x)} />
                </li>
              ))}
            </ul>
          </section>
          {g.dangers?.length ? (
            <section className="panel block" id="dangers">
              <h2>
                <Icon name="i-target" size={18} /> {t('Dangers')}
              </h2>
              <div className="chips">
                {g.dangers.map((x) => (
                  <span key={x} className="chip chip--red">
                    {t(x)}
                  </span>
                ))}
              </div>
            </section>
          ) : null}
          <section className="panel block" id="tips">
            <h2>
              <Icon name="i-bookmark" size={18} /> {t('Astuces')}
            </h2>
            <ul className="guide-list">
              {g.tips.map((x) => (
                <li key={x}>
                  <Linked text={t(x)} />
                </li>
              ))}
            </ul>
          </section>
          {g.links?.length ? (
            <section className="panel block" id="more">
              <h2>
                <Icon name="i-compass" size={18} /> {t('Aller plus loin')}
              </h2>
              <div className="guide-links">
                {g.links.map((l) => (
                  <Link key={l.href} href={l.href} className="btn btn--ghost">
                    {t(l.label)} →
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </aside>
      </div>

      {g.extra === 'containers' ? <Containers /> : null}

      {g.gallery?.length ? (
        <Section id="gallery" title={t('En images')}>
          <div className="guide-gallery">
            {g.gallery.map((p) => (
              <figure key={p.src} className="card">
                <span className="gallery-pic">
                  <Pic src={p.src} alt={t(p.caption)} width={320} />
                </span>
                <figcaption>{t(p.caption)}</figcaption>
              </figure>
            ))}
          </div>
        </Section>
      ) : null}

      {contracts.length ? (
        <Section id="contracts" title={t('Contrats liés')}>
          <div className="grid grid--wide">
            {contracts.map((m) => (
              <MissionCard key={m.id} m={m} />
            ))}
          </div>
        </Section>
      ) : null}
    </>
  )
}
