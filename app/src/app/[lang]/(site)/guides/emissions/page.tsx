import Link from '@/components/link'
import { GuideHero } from '@/components/guide-hero'
import { PartClasses, ShipRanking, SortieTimeline } from '@/components/emission-charts'
import { EmissionLab } from '@/components/emission-lab'
import { EmissionQuiz, ScanWalkthrough } from '@/components/emission-scan'
import { Icon } from '@/components/icon'
import { STAT_ICON } from '@/components/stat-glyph'
import { CHECKLIST, COUNTERS, MYTHS, QUIZ, SCAN_STEPS, SIG_CARDS, SOURCES } from '@/lib/guides/emissions-content'
import { SIG } from '@/lib/guides/emissions'
import { partAverages, sigShips } from '@/lib/guides/emissions-data'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import '@/styles/page-guides-emissions.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Émissions et scan : signatures EM, IR et CS expliquées'),
  description: t(
    'Guide SC complet sur les signatures EM, IR et section radar : ce qui les crée, à quelle distance on te voit, le ping, le scan, les missiles, les leurres et comment voler à froid.',
  ),
  path: '/guides/emissions',
}))

const TOC = [
  ['three', 'Les trois signatures'],
  ['lab', 'Labo 3D'],
  ['timing', 'Au fil du temps'],
  ['scan', 'Scanner pas à pas'],
  ['missiles', 'Missiles et leurres'],
  ['components', 'Composants'],
  ['ranking', 'Vaisseaux'],
  ['cold', 'Voler à froid'],
  ['quiz', 'Quiz'],
] as const

// EM radiates, IR glows, CS is what the sweep bounces off
function CardAnim({ k }: { k: 'em' | 'ir' | 'cs' }) {
  if (k === 'em')
    return (
      <svg viewBox="0 0 64 64" className="emi-card-anim" aria-hidden="true">
        <circle className="emi-wave" cx="32" cy="32" r="28" />
        <circle className="emi-wave" cx="32" cy="32" r="28" />
        <circle className="emi-wave" cx="32" cy="32" r="28" />
        <path d={STAT_ICON.em} transform="translate(20 20)" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    )
  if (k === 'ir')
    return (
      <svg viewBox="0 0 64 64" className="emi-card-anim" aria-hidden="true">
        <defs>
          <radialGradient id="emi-ir-glow">
            <stop offset="0" stopColor={SIG.ir.color} stopOpacity="0.9" />
            <stop offset="1" stopColor={SIG.ir.color} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle className="emi-heat" cx="32" cy="34" r="28" fill="url(#emi-ir-glow)" />
        <path d={STAT_ICON.ir} transform="translate(20 20)" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    )
  return (
    <svg viewBox="0 0 64 64" className="emi-card-anim" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="none" stroke="var(--line-2)" />
      <path className="emi-sweep" d="M32 32 L60 32 A28 28 0 0 0 56.2 18 Z" fill={SIG.cs.color} opacity="0.5" />
      <path d="M24 38 L32 22 L40 38 L32 34 Z" fill="var(--ink)" />
    </svg>
  )
}

export default async function EmissionsGuidePage() {
  await initLang()
  const ships = sigShips()
  const parts = partAverages()
  // client components get their texts already translated
  const steps = SCAN_STEPS.map((s) => ({ ...s, title: t(s.title), text: s.text.map((x) => t(x)), tip: t(s.tip) ?? undefined }))
  const quiz = QUIZ.map((x) => ({ ...x, q: t(x.q), options: x.options.map((o) => t(o)), why: t(x.why) }))
  return (
    <>
      <WidePage />
      <Link className="back" href="/guides">
        ← {t('Guides')}
      </Link>
      <GuideHero
        art="emissions"
        eyebrow={t('Guide avancé · radar, scan et furtivité')}
        title={t('Émissions et scan')}
        points={[
          { label: t('EM · électromagnétique'), text: t('L’énergie que tu consommes'), tone: 'violet' },
          { label: t('IR · infrarouge'), text: t('La chaleur que tu dégages'), tone: 'amber' },
          { label: t('CS · section radar'), text: t('La taille de ta coque') },
          { label: t('La règle d’or'), text: t('On te voit par ta plus forte signature'), tone: 'red' },
        ]}
      >
        {t(
          'Tout ce que ton vaisseau trahit de lui : l’électromagnétique, l’infrarouge et la section radar. Comprends ce qui les fait monter, à quelle distance on te repère, comment scanner les autres sans te montrer, et quel missile ou leurre choisir. Chaque schéma se manipule.',
        )}
      </GuideHero>

      <nav className="emi-toc" aria-label={t('Sommaire')}>
        {TOC.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="chip">
            {t(label)}
          </a>
        ))}
      </nav>

      <Section id="three" title={t('Les trois signatures')}>
        <div className="emi-trio">
          {SIG_CARDS.map((c) => (
            <article key={c.key} className="emi-card" style={{ '--sig': SIG[c.key].color }}>
              <div className="emi-card-head">
                <CardAnim k={c.key} />
                <h3>
                  {SIG[c.key].label} <small>{t(SIG[c.key].name)}</small>
                </h3>
              </div>
              <p className="emi-card-big">{t(c.what)}</p>
              <dl>
                <dt>{t('Ce qui la fait monter')}</dt>
                <dd>{t(c.raises)}</dd>
                <dt>{t('Comment la baisser')}</dt>
                <dd>{t(c.lowers)}</dd>
                <dt>{t('Qui s’en sert contre toi')}</dt>
                <dd>{t(c.hunter)}</dd>
                <dt>{t('Ordre de grandeur')}</dt>
                <dd>{t(c.scale)}</dd>
              </dl>
            </article>
          ))}
        </div>
      </Section>

      <Section id="lab" title={t('Labo 3D : jusqu’où on te voit')}>
        <p className="muted" style={{ marginTop: -6, marginBottom: 14, maxWidth: 820 }}>
          {t(
            'Choisis ton vaisseau, coupe ou allume ses systèmes : chaque bulle est la distance à laquelle un radar te capte par cette signature, et c’est la plus grande qui compte. Signatures d’usine (version 4.10), portée selon la règle des joueurs : plus forte signature × sensibilité du radar, en mètres, hors bruit ambiant. La section radar n’apparaît que si l’autre pingue. Ce n’est pas la formule officielle, qui n’est pas publique : fie-toi aux écarts.',
          )}
        </p>
        <EmissionLab ships={ships} />
      </Section>

      <Section id="timing" title={t('Au fil du temps : l’EM réagit, l’IR traîne')}>
        <p className="muted" style={{ marginTop: -6, marginBottom: 14, maxWidth: 820 }}>
          {t(
            'Couper l’alimentation fait tomber l’EM presque aussitôt. La chaleur, elle, doit être évacuée par les refroidisseurs : ton infrarouge reste haut de longues secondes après le combat. La section radar ne bouge pas, c’est ta coque.',
          )}
        </p>
        <SortieTimeline />
      </Section>

      <Section id="scan" title={t('Scanner pas à pas')}>
        <ScanWalkthrough steps={steps} />
      </Section>

      <Section id="missiles" title={t('Missiles et contre-mesures')}>
        <div className="panel emi-matrix-wrap">
          <table className="emi-matrix">
            <thead>
              <tr>
                <th>{t('Guidage')}</th>
                <th>{t('Il suit')}</th>
                <th>{t('Modèles')}</th>
                <th>{t('Tire-le sur')}</th>
                <th>{t('Pour t’en défaire')}</th>
              </tr>
            </thead>
            <tbody>
              {COUNTERS.map((c) => (
                <tr key={c.key}>
                  <th>
                    <span>
                      <i className="emi-swatch" style={{ '--sig': SIG[c.key].color }} /> {t(c.name)}
                    </span>
                  </th>
                  <td>{t(c.tracks)}</td>
                  <td>{c.models}</td>
                  <td>{t(c.useOn)}</td>
                  <td>{t(c.defeat)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="components" title={t('Ce que coûtent tes composants')}>
        <p className="muted" style={{ marginTop: -6, marginBottom: 14, maxWidth: 820 }}>
          {t(
            'Le moteur quantique allumé est le plus bruyant en EM, puis le générateur ; les refroidisseurs dictent l’IR. Les pièces furtives divisent ces chiffres par deux ou trois, au prix d’un peu de performance. Moyennes calculées sur les composants vendus en jeu.',
          )}
        </p>
        <PartClasses parts={parts} />
      </Section>

      <Section id="ranking" title={t('Les vaisseaux les plus discrets')}>
        <ShipRanking ships={ships} />
      </Section>

      <Section id="cold" title={t('Voler à froid : la check-list')}>
        <div className="emi-check">
          {CHECKLIST.map((c) => (
            <label key={c.title} className="panel emi-check-item">
              <input type="checkbox" />
              <b>{t(c.title)}</b>
              <span>{t(c.text)}</span>
            </label>
          ))}
        </div>
        <h3 className="guide-h2" style={{ marginTop: 28 }}>
          {t('Idées reçues')}
        </h3>
        <div className="emi-myths">
          {MYTHS.map((m) => (
            <div key={m.myth} className="panel emi-myth">
              <b>{t(m.myth)}</b>
              <p>{t(m.truth)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="quiz" title={t('Teste-toi')}>
        <EmissionQuiz items={quiz} />
      </Section>

      <Section
        title={
          <>
            <Icon name="i-compass" size={18} /> {t('Aller plus loin')}
          </>
        }
      >
        <div className="guide-links">
          <Link href="/components" className="btn btn--ghost">
            {t('Composants')} →
          </Link>
          <Link href="/ships" className="btn btn--ghost">
            {t('Vaisseaux')} →
          </Link>
          <Link href="/compare" className="btn btn--ghost">
            {t('Comparer des vaisseaux')} →
          </Link>
          <Link href="/guides/armor" className="btn btn--ghost">
            {t('Boucliers et blindage')} →
          </Link>
        </div>
      </Section>

      <Section
        title={
          <>
            <Icon name="i-bookmark" size={18} /> {t('Limites')}
          </>
        }
      >
        <div className="panel emi-sources">
          {SOURCES.map((s) =>
            s.href ? (
              <span key={s.label}>
                <a href={s.href}>{t(s.label)}</a> · {t(s.note)}
              </span>
            ) : (
              <span key={s.label}>
                <b>{t(s.label)}</b> · {t(s.note)}
              </span>
            ),
          )}
        </div>
      </Section>
    </>
  )
}
