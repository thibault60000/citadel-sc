import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { CHANGELOG, KIND_LABEL } from '@/lib/changelog'
import { MarkSeen } from '@/components/whats-new'
import Link from '@/components/link'
import { PageHead } from '@/components/page-head'
import '@/styles/changelog.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Nouveautés du site : notes de version'),
  description: t('Ce qui change sur La Citadelle : les nouveautés, les améliorations et les corrections, version après version.'),
  path: '/changelog',
}))

export default async function ChangelogPage() {
  await initLang()
  const fmt = new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return (
    <>
      <PageHead eyebrow={t('Notes de version')} title={t('Nouveautés')} />
      <div className="clog">
        {CHANGELOG.map((r, i) => (
          <section key={`${r.date}-${r.title}`} className="card clog-rel">
            <p className="eyebrow">{fmt.format(new Date(`${r.date}T12:00:00Z`))}</p>
            <h2>
              {t(r.title)}
              {i === 0 ? <MarkSeen id={r.id} label={t('Nouveau')} /> : null}
            </h2>
            <ul>
              {r.changes.map(([k, text, link]) => (
                <li key={text}>
                  <span className={`chip clog-${k}`}>{t(KIND_LABEL[k])}</span>
                  <span>
                    {t(text)}
                    {link ? (
                      <>
                        {' '}
                        <Link className="clog-link" href={link.href}>
                          {t(link.label)} →
                        </Link>
                      </>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
