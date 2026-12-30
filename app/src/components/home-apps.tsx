// the home's site tour (the nine categories, a few pages of each, the panel for the rest), so a visitor who skipped
// the guide sees what the site does

import Link from '@/components/link'
import { APPS, appsOf, SECTORS } from '@/lib/apps'
import { t } from '@/i18n/runtime'
import { Icon } from './icon'
import { OpenApps } from './open-apps'
import { Section } from '@/components/section'
import '@/styles/home-apps.css'

export function HomeApps() {
  return (
    <Section
      aria-labelledby="home-apps-title"
      className="home-apps"
      titleId="home-apps-title"
      eyebrow={t('Bienvenue dans la Citadelle')}
      title={t('Ce que tu peux faire ici')}
      intro={t('{n} pages pour préparer tes sessions, choisir tes vaisseaux et faire des aUEC.', { n: APPS.length })}
      aside={
        <OpenApps className="link-more home-apps-all">
          <Icon name="i-grid" size={15} /> {t('Voir les {n} pages', { n: APPS.length })}
        </OpenApps>
      }
    >
      <div className="home-apps-grid">
        {SECTORS.map((s) => {
          const apps = appsOf(s)
          const picks = s.home.map((href) => apps.find((a) => a.href === href)).filter((a) => a !== undefined)
          const rest = apps.length - picks.length
          return (
            <article key={s.id} className="happ" style={{ '--tone': `var(--${s.tone})` }}>
              {/* the category as in the rail; on a phone the plate is this button alone */}
              <h3>
                <OpenApps className="happ-open" sector={s.id}>
                  <span className="happ-ico">
                    <Icon name={s.icon} size={22} />
                  </span>
                  {t(s.label)}
                </OpenApps>
              </h3>
              <p>{t(s.pitch)}</p>
              <ul>
                {picks.map((a) => (
                  <li key={a.href}>
                    <Link href={a.href}>
                      <Icon name={a.icon} size={16} />
                      {t(a.label)}
                    </Link>
                  </li>
                ))}
              </ul>
              {rest > 0 ? (
                <OpenApps className="happ-more" sector={s.id}>
                  {rest === 1 ? t('+ 1 autre') : t('+ {n} autres', { n: rest })}
                </OpenApps>
              ) : null}
            </article>
          )
        })}
      </div>
    </Section>
  )
}
