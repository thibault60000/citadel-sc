import { FaqLd } from '@/components/json-ld'
import Link from '@/components/link'
import { GuideHero } from '@/components/guide-hero'
import { Icon, type IconName } from '@/components/icon'
import { PledgeCalc } from '@/components/pledge-calc'
import { CCU_STEPS, CCU_TIPS, COMPARE, FAQ, JOURNEY, PLEDGE_CHECKED, SOURCES, TERMS, TOC, TRAPS, WARBOND_CONS, WARBOND_PROS } from '@/lib/guides/pledge-content'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import '@/styles/page-guides-pledges.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Pledge, Warbond et upgrades : le guide du débutant'),
  description: t(
    'Guide Star Citizen pour débutants : ce qu’est un pledge, la différence entre Warbond et promotion normale, comment marchent les upgrades (CCU), la fonte, le crédit boutique et les pièges à éviter.',
  ),
  path: '/guides/pledges',
}))

const yesNo = (v: string) => (v === 'Oui' ? 'plg-yes' : v === 'Non' ? 'plg-no' : '')

export default async function PledgeGuidePage() {
  await initLang()
  return (
    <>
      <WidePage />
      <Link className="back" href="/guides">
        ← {t('Guides')}
      </Link>
      <GuideHero
        art="pledges"
        eyebrow={t('Guide débutant · boutique RSI')}
        title={t('Pledge, Warbond et upgrades')}
        points={[
          { label: t('Pledge'), text: t('Un achat en argent réel dans la boutique RSI'), tone: 'violet' },
          { label: t('Warbond'), text: t('Moins cher, mais payé en argent réel uniquement'), tone: 'amber' },
          { label: t('Upgrade (CCU)'), text: t('Tu ne paies que la différence entre deux vaisseaux'), tone: 'green' },
        ]}
      >
        {t(
          'La boutique de RSI a son propre jargon : pledge, Warbond, CCU, fonte, LTI. Voici tout ce qu’il faut savoir avant de dépenser un euro, expliqué simplement.',
        )}
      </GuideHero>

      <nav className="emi-toc" aria-label={t('Sommaire')}>
        {TOC.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="chip">
            {t(label)}
          </a>
        ))}
      </nav>
      <p className="plg-stamp">
        <Icon name="i-check" size={14} /> {t('Vérifié le {d}', { d: t(PLEDGE_CHECKED) })}
      </p>

      <Section id="glossary" title={t('Le vocabulaire de la boutique')}>
        <div className="plg-terms">
          {TERMS.map((x) => (
            <article key={x.id} className={`plg-term${x.tone ? ` plg-term--${x.tone}` : ''}`}>
              <div className="plg-term-head">
                <span className="plg-term-ico">
                  <Icon name={x.icon as IconName} size={20} />
                </span>
                <h3>
                  {t(x.name)}
                  <small>{t(x.short)}</small>
                </h3>
              </div>
              <p>{t(x.text)}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section id="warbond" title={t('Warbond ou offre normale ?')}>
        <p className="muted">{t('Un Warbond est une version réduite d’un pledge, payable uniquement en argent réel. Voilà ce qui change.')}</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="plg-compare">
            <thead>
              <tr>
                <th />
                <th>{t('Pack de jeu')}</th>
                <th>{t('Vaisseau seul')}</th>
                <th className="plg-wb">{t('Warbond')}</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((r) => (
                <tr key={r.label}>
                  <td>{t(r.label)}</td>
                  <td className={yesNo(r.game)}>{t(r.game)}</td>
                  <td className={yesNo(r.standalone)}>{t(r.standalone)}</td>
                  <td className={`plg-wb ${yesNo(r.warbond)}`}>{t(r.warbond)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="plg-procon">
          <div className="panel plg-pro">
            <h3>{t('Les avantages')}</h3>
            <ul>
              {WARBOND_PROS.map((x) => (
                <li key={x}>{t(x)}</li>
              ))}
            </ul>
          </div>
          <div className="panel plg-con">
            <h3>{t('Les limites')}</h3>
            <ul>
              {WARBOND_CONS.map((x) => (
                <li key={x}>{t(x)}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="ccu" title={t('Les upgrades (CCU)')}>
        <p className="muted">{t('Un upgrade change un vaisseau en un autre sans repartir de zéro. C’est la façon la plus économe de monter en gamme.')}</p>
        <div className="plg-chain">
          {CCU_STEPS.map((s) => (
            <div key={s.title}>
              <b>{t(s.title)}</b>
              <span>{t(s.text)}</span>
            </div>
          ))}
        </div>
        <div className="panel" style={{ padding: '16px 18px' }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>{t('Pour bien enchaîner')}</h3>
          <ul className="plg-tips">
            {CCU_TIPS.map((x) => (
              <li key={x}>{t(x)}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="calculator" title={t('Calcule ton upgrade')}>
        <PledgeCalc />
      </Section>

      <Section id="path" title={t('Le parcours conseillé, pas à pas')}>
        <ol className="plg-steps">
          {JOURNEY.map((s) => (
            <li key={s.title}>
              <b>{t(s.title)}</b>
              <span>{t(s.text)}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="pitfalls" title={t('Les pièges à éviter')}>
        <div className="plg-traps">
          {TRAPS.map((x) => (
            <div key={x.title} className={`plg-trap plg-trap--${x.tone}`}>
              <b>{t(x.title)}</b>
              <p>{t(x.text)}</p>
            </div>
          ))}
        </div>
      </Section>

      <section className="section">
        <Link href="/trade/promos" className="plg-cta">
          <Icon name="i-star" size={26} />
          <div>
            <b>{t('Promotions en cours et historique')}</b>
            <span>{t('Les offres de vaisseaux, Warbond ou non, avec leur début, leur fin et leur durée.')}</span>
          </div>
          <span className="link-more">{t('Ouvrir')} →</span>
        </Link>
      </section>

      <Section
        title={
          <>
            <Icon name="i-compass" size={18} /> {t('Aller plus loin')}
          </>
        }
      >
        <div className="guide-links">
          <Link href="/ships" className="btn btn--ghost">
            {t('Vaisseaux')} →
          </Link>
          <Link href="/rental" className="btn btn--ghost">
            {t('Louer pour essayer')} →
          </Link>
          <Link href="/compare" className="btn btn--ghost">
            {t('Comparer des vaisseaux')} →
          </Link>
        </div>
      </Section>

      <FaqLd items={FAQ.map((f) => ({ q: t(f.q), a: t(f.a) }))} />
      <Section id="faq" className="plg-faq" title={t('Questions fréquentes')}>
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{t(f.q)}</summary>
            <p>{t(f.a)}</p>
          </details>
        ))}
      </Section>

      <section className="section">
        <p className="muted">
          {t('Sources :')}{' '}
          {SOURCES.map(([label, href], i) => (
            <span key={href}>
              {i ? ' · ' : ''}
              <a href={href} target="_blank" rel="noopener noreferrer">
                {t(label)}
              </a>
            </span>
          ))}
        </p>
        <p className="muted">{t('Les règles de la boutique changent : en cas de doute, la FAQ officielle de RSI fait foi.')}</p>
      </section>
    </>
  )
}
