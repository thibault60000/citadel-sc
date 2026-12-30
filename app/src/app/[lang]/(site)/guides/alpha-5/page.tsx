import { TelemetryCta } from '@/components/telemetry-cta'
import Link from '@/components/link'
import { GuideHero } from '@/components/guide-hero'
import { NYX_SITES, PROOF, SECTIONS, SOURCES, TIMELINE, type Proof } from '@/lib/guides/alpha5-content'
import { ProofBadge as Badge } from '@/components/alpha5'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { num } from '@/lib/ui'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import '@/styles/page-guides-alpha5.css'

export const revalidate = false

export const generateMetadata = staticMeta(() => ({
  title: t('Alpha 5.0 en LIVE : Nyx I, Genesis, guildes et nouveaux vaisseaux'),
  description: t(
    'Tout sur l’Alpha 5.0 de SC, en LIVE depuis le 18 décembre 2026 : la planète Nyx I et la technologie Genesis, les lieux Starchitect, les halls de guilde et tableaux de missions, le M60 et les nouveaux véhicules, le rééquilibrage du combat et les datamines, chaque info avec sa source.',
  ),
  path: '/guides/alpha-5',
}))

export default async function Alpha5Page() {
  await initLang()
  const fmt = new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const today = new Date().toISOString().slice(0, 10)
  const max = Math.max(...NYX_SITES.map(([, n]) => n))
  const total = NYX_SITES.reduce((s, [, n]) => s + n, 0)
  return (
    <>
      <WidePage />
      <Link className="back" href="/guides">
        ← {t('Guides')}
      </Link>
      <GuideHero
        art="alpha5"
        eyebrow={t('En LIVE depuis le 18 décembre 2026')}
        title={t('Alpha 5.0 : ce qui change')}
        points={[
          { label: t('Genesis'), text: t('La nouvelle technologie des planètes'), tone: 'green' },
          { label: t('Nyx I'), text: t('Huit biomes et près de 2 000 lieux'), tone: 'violet' },
          { label: t('Guildes'), text: t('Halls physiques et tableaux de missions'), tone: 'amber' },
          { label: t('Server meshing'), text: t('Plusieurs serveurs sur une même planète') },
        ]}
      >
        {t(
          'La plus grosse mise à jour de l’année est en LIVE : une planète entière construite avec une nouvelle technologie, des colonies générées par centaines, cinq nouveaux vaisseaux et véhicules, et une autre façon de trouver du travail, au hall de ta guilde plutôt que dans le mobiGlas. Voici tout ce qu’elle change, des notes officielles aux fichiers fouillés par la communauté.',
        )}
      </GuideHero>

      <div className="panel a5-legend">
        <b>{t('D’où vient chaque info')}</b>
        <ul>
          {(Object.keys(PROOF) as Proof[]).map((p) => (
            <li key={p}>
              <Badge p={p} />
              <span className="muted">{t(PROOF[p].hint)}</span>
            </li>
          ))}
        </ul>
      </div>

      <nav className="emi-toc" aria-label={t('Sommaire')}>
        <a href="#calendar" className="chip">
          {t('Calendrier')}
        </a>
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="chip">
            {t(s.toc)}
          </a>
        ))}
        <a href="#sources" className="chip">
          {t('Sources')}
        </a>
      </nav>

      <Section id="calendar" title={t('Du test à la sortie')}>
        <ol className="a5-time">
          {TIMELINE.map((e) => (
            <li key={e.date + e.label} className={e.date > today ? 'a5-time-next' : undefined}>
              <time dateTime={e.date}>{fmt.format(new Date(`${e.date}T12:00:00Z`))}</time>
              <span>{t(e.label)}</span>
              <Badge p={e.proof} />
            </li>
          ))}
        </ol>
      </Section>

      <TelemetryCta
        from="alpha-5"
        title={t('La 5.0 ouvre la télémétrie du jeu')}
        lead={t(
          'Un service local que Citadelle lit déjà : widgets, voyants et touches pour piloter ton vaisseau, par-dessus le jeu et sur tes écrans. Il s’active dans les options du jeu, rubrique FOIP, avec sa phrase de passe.',
        )}
      />

      {SECTIONS.map((s) => (
        <Section key={s.id} id={s.id} className="a5-sec" eyebrow={t(s.kicker)} title={t(s.title)}>
          <p className="a5-intro">{t(s.intro)}</p>
          {s.figures ? (
            <div className="a5-figs">
              {s.figures.map((f) => (
                <div key={f.label} className="a5-fig">
                  <b>{f.value}</b>
                  <span>{t(f.label)}</span>
                </div>
              ))}
            </div>
          ) : null}
          <ul className="a5-points">
            {s.points.map((p) => (
              <li key={p.text}>
                <Badge p={p.proof} />
                <span>{t(p.text)}</span>
              </li>
            ))}
          </ul>
          {s.id === 'starchitect' ? (
            <figure className="panel a5-bars">
              <figcaption>
                <b>{t('Les lieux de Nyx I par type')}</b>
                <span className="muted">{t('{n} lieux relevés dans les fichiers du PTU (build du 21 novembre)', { n: num(total) })}</span>
              </figcaption>
              <ul>
                {NYX_SITES.map(([label, n]) => (
                  <li key={label}>
                    <span className="a5-bar-label">{t(label)}</span>
                    <span className="a5-bar" style={{ '--w': `${(n / max) * 100}%` }} />
                    <span className="a5-bar-n">{num(n)}</span>
                  </li>
                ))}
              </ul>
            </figure>
          ) : null}
        </Section>
      ))}

      <Section id="sources" title={t('Sources')}>
        <div className="panel emi-sources a5-sources">
          {SOURCES.map((s) =>
            s.href ? (
              <span key={s.label}>
                <a href={s.href} rel="noopener">
                  {t(s.label)}
                </a>{' '}
                · {t(s.note)}
              </span>
            ) : (
              <span key={s.label}>
                <b>{t(s.label)}</b> · {t(s.note)}
              </span>
            ),
          )}
        </div>
        <p className="muted a5-note">
          {t('Page suivie depuis les premiers builds du PTU jusqu’à la sortie en LIVE du 18 décembre 2026.')}{' '}
          <Link href="/patch-notes">{t('Toutes les versions précédentes')} →</Link>
        </p>
      </Section>
    </>
  )
}
