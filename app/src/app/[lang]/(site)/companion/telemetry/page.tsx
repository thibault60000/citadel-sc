import { headers } from 'next/headers'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { DownloadLink } from '@/components/companion-client'
import { Cockpit, LiveScreen, WidgetWall } from '@/components/companion/cockpit'
import { Glyph } from '@/components/telemetry/glyph'
import { DataCatalog } from '@/components/telemetry/catalog'
import { DATA_GROUPS, NOT_SENT } from '@/lib/desktop/telemetry-guide'
import { desktopShip } from '@/lib/desktop/bundle'
import { setup, type Os } from '@/lib/desktop/setup'
import { initLang } from '@/i18n/server'
import { currentLang, msg, t } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'
import { SITE_NAME, SITE_URL, clip } from '@/lib/seo'
import { staticMeta } from '@/lib/static-meta'
import { Breadcrumbs, FaqLd, JsonLd } from '@/components/json-ld'
import { FAQS } from './faqs'
import { Faq, Head, Node } from './parts'
import { Troubleshooting } from './troubleshooting'

import '@/styles/companion.css'
import '@/styles/companion-telemetry.css'

// dynamic: the visitor's system picks the download button
// source: the app's own screens
export const dynamic = 'force-dynamic'

export const generateMetadata = staticMeta(() => ({
  title: t('Télémétrie officielle de Star Citizen : ton vaisseau en direct, par-dessus le jeu et sur tes écrans'),
  description: DESCRIPTION(),
  path: '/companion/telemetry',
}))

const DESCRIPTION = () =>
  t(
    'Allumer la télémétrie officielle de Star Citizen (options du jeu et passphrase) et voir ton vaisseau en direct : vitesse, cap, altitude, boucliers, voyants, en widgets par-dessus le jeu et sur jusqu’à 4 écrans en plus.',
  )

// the app's first launch, in order (src/screens/Setup.tsx in citadelle-app)
const STEPS: [string, string][] = [
  [
    msg('Dans le jeu'),
    msg(
      'Options › FOIP, tout en bas : allume Game Telemetry, Game Telemetry Actions (les touches) et Game Telemetry Debug Info (les perfs). Laisse Local Services Access sur Local Only.',
    ),
  ],
  [
    msg('La passphrase'),
    msg('Toujours dans FOIP, copie Game Telemetry Passphrase et colle-la dans l’app, sur son premier écran. Sans elle, l’app ne va pas plus loin.'),
  ],
  [
    msg('L’overlay'),
    msg('Dis oui ou non à l’overlay, et choisis son moniteur s’il y en a plusieurs. Joue en fenêtré sans bordure pour le garder par-dessus le jeu.'),
  ],
  [msg('Tes écrans'), msg('Ajoute de 0 à 4 écrans en plus et choisis le moniteur de chacun : « Identifier » affiche un numéro sur chaque écran.')],
  [msg('Dans l’univers'), msg('Rejoins l’univers : les widgets s’allument, le vaisseau apparaît dès que tu es aux commandes.')],
]

const TOC: [string, string][] = [
  ['how', 'Le principe'],
  ['setup', 'Ta configuration'],
  ['widgets', 'Les widgets'],
  ['data', 'Toutes les données'],
  ['fix', 'Si ça ne marche pas'],
  ['faq', 'Questions'],
]

export default async function TelemetryGuidePage() {
  await initLang()
  const lang = currentLang()
  const ua = (await headers()).get('user-agent') ?? ''
  const os: Os = /Linux|X11|CrOS/.test(ua) && !/Android/.test(ua) ? 'linux' : 'windows'
  const installer = setup(os) ?? setup(os === 'linux' ? 'windows' : 'linux')
  const installerOs: Os = setup(os) ? os : os === 'linux' ? 'windows' : 'linux'
  const points = DATA_GROUPS.reduce((n, g) => n + g.points.length, 0)
  const keys = DATA_GROUPS.reduce((n, g) => n + g.points.filter((p) => p.key).length, 0)
  const url = `${SITE_URL}${localePath(lang, '/companion/telemetry')}`
  const publisher = { '@type': 'Organization', name: SITE_NAME, url: SITE_URL }
  const ship = desktopShip('AEGS_Avenger_Titan')

  return (
    <div className="tlm">
      <Breadcrumbs
        trail={[
          [t('Citadelle MFD'), '/companion'],
          [t('Télémétrie'), '/companion/telemetry'],
        ]}
      />
      <FaqLd items={FAQS.map(([q, a]) => ({ q: t(q), a: t(a) }))} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'TechArticle',
              headline: t('La télémétrie de SC'),
              description: clip(DESCRIPTION()),
              inLanguage: lang,
              mainEntityOfPage: url,
              author: publisher,
              publisher,
              about: { '@type': 'SoftwareApplication', name: t('Citadelle MFD'), url: `${SITE_URL}${localePath(lang, '/companion')}` },
            },
            {
              '@type': 'HowTo',
              name: t('Allumer la télémétrie de SC'),
              description: clip(DESCRIPTION()),
              tool: { '@type': 'HowToTool', name: t('Citadelle MFD') },
              step: STEPS.map(([name, text], i) => ({ '@type': 'HowToStep', position: i + 1, name: t(name), text: t(text), url: `${url}#setup` })),
            },
          ],
        }}
      />
      <nav className="tlm-crumbs" aria-label={t('Fil d’Ariane')}>
        <Link href="/companion">{t('Citadelle MFD')}</Link>
        <span aria-hidden="true">/</span>
        <span>{t('Télémétrie')}</span>
      </nav>

      <section className="tlm-hero">
        <div className="tlm-hero-text">
          <p className="eyebrow">{t('Guide · App de bureau')}</p>
          <h1>{t('La télémétrie de SC')}</h1>
          <p className="tlm-lead">
            {t(
              'Le jeu ouvre sur ton PC un petit service qui donne, en direct, l’état de ton personnage et de ton vaisseau, et qui accepte quelques commandes. Citadelle le lit et en fait des widgets, par-dessus le jeu et sur tes écrans en plus.',
            )}
          </p>
          <div className="tlm-cta">
            <a className="btn cmp-btn" href="#setup">
              {t('Régler mon PC')}
            </a>
            <a className="btn btn--ghost cmp-btn" href="#widgets">
              {t('Voir les widgets')}
            </a>
          </div>
        </div>
        <Cockpit ship={ship} t0={18} className="tlm-hero-screen">
          <LiveScreen kind="display" w={1920} h={1080} />
        </Cockpit>
      </section>

      <ul className="tlm-spec">
        <li>
          <b>127.0.0.1</b>
          <span>{t('Sur ton PC, jamais sur Internet')}</span>
        </li>
        <li>
          <b>{points}</b>
          <span>{t('données suivies en direct')}</span>
        </li>
        <li>
          <b>{keys}</b>
          <span>{t('touches pour piloter')}</span>
        </li>
        <li>
          <b>0</b>
          <span>{t('ligne de code injectée dans le jeu')}</span>
        </li>
      </ul>

      <div className="tlm-body">
        <aside className="tlm-toc">
          <details open>
            <summary>{t('Sommaire')}</summary>
            <ol>
              {TOC.map(([id, label], i) => (
                <li key={id}>
                  <a href={`#${id}`}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {t(label)}
                  </a>
                </li>
              ))}
            </ol>
          </details>
          <Link className="tlm-toc-back" href="/companion">
            <Icon name="i-download" size={15} />
            {t('Tout sur l’app')}
          </Link>
        </aside>

        <div className="tlm-main">
          <section id="how" className="tlm-sec" aria-labelledby="tlm-how-title">
            <Head
              id="how"
              no={1}
              title={t('Le principe')}
              lead={t('Pas de magie, pas de bricolage dans les fichiers du jeu : un service que le jeu ouvre lui-même, et l’app qui l’écoute.')}
            />
            <div className="tlm-flow">
              <Node glyph="g-play" title={t('Le jeu')} sub="LIVE" />
              <div className="tlm-wire">
                <span>127.0.0.1:2942</span>
                <i className="tlm-wire-line" aria-hidden="true" />
                <span className="tlm-wire-back">{t('touches')}</span>
              </div>
              <Node glyph="g-plug" title="Citadelle" sub={t('sur le même PC')} tone="blue" />
              <div className="tlm-wire tlm-wire--fan" aria-hidden="true">
                <i className="tlm-wire-line" />
              </div>
              <div className="tlm-fan">
                <Node glyph="g-hud" title={t('Overlay')} sub={t('par-dessus le jeu')} />
                <Node glyph="g-mode" title={t('Écrans en plus')} sub={t('jusqu’à 4')} />
              </div>
            </div>
            <div className="tlm-facts">
              <div>
                <Glyph name="g-lock" size={20} />
                <h3>{t('Rien ne sort de chez toi')}</h3>
                <p>{t('Le service n’écoute que ton propre PC, et ne répond qu’avec ta passphrase.')}</p>
              </div>
              <div>
                <Glyph name="g-shield" size={20} />
                <h3>{t('Le jeu reste intact')}</h3>
                <p>{t('Pas d’injection, pas de lecture de sa mémoire : seulement le service qu’il ouvre et son Game.log.')}</p>
              </div>
              <div>
                <Glyph name="g-hand" size={20} />
                <h3>{t('Une commande, un clic')}</h3>
                <p>{t('Rien ne part tout seul. Les actions lourdes se maintiennent ; l’autodestruction n’est jamais envoyée.')}</p>
              </div>
            </div>
            <p className="tlm-aside">
              <Icon name="i-alert" size={16} />
              {t(
                'La télémétrie est officielle : le studio l’allume dans les options du jeu et publie sa documentation. Données et actions peuvent évoluer à chaque patch ; l’app le vérifie à chaque lancement.',
              )}
            </p>
          </section>

          <section id="setup" className="tlm-sec" aria-labelledby="tlm-setup-title">
            <Head id="setup" no={2} title={t('Ta configuration')} lead={t('Cinq étapes, dans l’ordre où l’app te les demande à son premier lancement.')} />
            <ol className="tlm-sheet-steps">
              {STEPS.map(([title, text], i) => (
                <li key={title}>
                  <span className="tlm-sheet-glyph" aria-hidden="true">
                    <Glyph name={(['g-play', 'g-key', 'g-hud', 'g-mode', 'g-pulse'] as const)[i]} size={18} />
                  </span>
                  <div className="tlm-sheet-body">
                    <h4>{t(title)}</h4>
                    <p>{t(text)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="widgets" className="tlm-sec" aria-labelledby="tlm-widgets-title">
            <Head
              id="widgets"
              no={3}
              title={t('Les widgets')}
              lead={t('Ce sont exactement ceux de l’app, en direct sur sa démo. Tu les poses, les étires et les règles sur l’écran lui-même.')}
            />
            <Cockpit ship={ship} t0={18}>
              <WidgetWall />
            </Cockpit>
          </section>

          <section id="data" className="tlm-sec" aria-labelledby="tlm-data-title">
            <Head id="data" no={4} title={t('Toutes les données')} lead={t('Rangées par poste. « Touche » : l’app peut aussi l’envoyer au jeu.')} />
            <DataCatalog />
            <div className="tlm-not">
              <h3>{t('Ce que le jeu n’envoie pas')}</h3>
              <p>{t('Aucune app ne peut l’afficher, pas même la nôtre :')}</p>
              <ul>
                {NOT_SENT.map((n) => (
                  <li key={n.label}>
                    <span className="tlm-not-glyph" aria-hidden="true">
                      <Glyph name={n.glyph} size={18} />
                    </span>
                    <span>
                      <b>{t(n.label)}</b>
                      <small>{t(n.detail)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <Troubleshooting />

          <section id="faq" className="tlm-sec" aria-labelledby="tlm-faq-title">
            <Head id="faq" no={6} title={t('Questions')} />
            <div className="tlm-faqs">
              {FAQS.map(([q, a]) => (
                <Faq key={q} q={t(q)}>
                  <p>{t(a)}</p>
                </Faq>
              ))}
            </div>
          </section>

          <section className="tlm-end">
            <div>
              <h2>{t('Prêt pour le décollage')}</h2>
              <p>{t('Gratuite, sans compte, en cinq langues, comme le site.')}</p>
            </div>
            <div className="tlm-cta">
              {installer ? (
                <DownloadLink
                  className="btn cmp-btn"
                  href={localePath(lang, installerOs === 'linux' ? '/companion/download?os=linux' : '/companion/download')}
                  os={installerOs}
                  from="telemetry"
                >
                  <Icon name="i-download" size={18} />
                  {t('Télécharger pour {os}', { os: installerOs === 'linux' ? 'Linux' : 'Windows' })}
                </DownloadLink>
              ) : null}
              <Link className="btn btn--ghost cmp-btn" href="/companion">
                {t('Tout sur l’app')}
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
