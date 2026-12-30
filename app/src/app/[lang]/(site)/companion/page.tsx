import { headers } from 'next/headers'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { DownloadLink } from '@/components/companion-client'
import { Cockpit, LiveScreen, WidgetsTitle, WidgetWall } from '@/components/companion/cockpit'
import { TelemetryLink } from '@/components/telemetry-link'
import { Breadcrumbs, JsonLd } from '@/components/json-ld'
import { DeviceStage, ThemeStage } from '@/components/companion/devices'
import { FeatureHighlights } from '@/components/companion/highlights'
import { ArrivalShowcase } from '@/components/companion/arrival'
import { arrivalCard } from 'citadelle-app/core/lib/arrival'
import { desktopPlaces, desktopShip } from '@/lib/desktop/bundle'
import { starPlace } from '@/lib/data'
import { setup, type Os, type Setup } from '@/lib/desktop/setup'
import { initLang } from '@/i18n/server'
import { currentLang, t } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'
import { SITE_URL, clip } from '@/lib/seo'
import { staticMeta } from '@/lib/static-meta'
import { Section } from '@/components/section'
import { Download, href, OS_NAME } from './download-button'
import { Install } from './install'

import '@/styles/companion.css'
import '@/styles/companion-home.css'

// dynamic: installers change with each app build, and the visitor's system picks the first button
export const dynamic = 'force-dynamic'

export const generateMetadata = staticMeta(() => ({
  title: t('Citadelle MFD : la télémétrie de SC en direct, sur tous tes écrans'),
  description: DESCRIPTION(),
  path: '/companion',
}))

const DESCRIPTION = () =>
  t(
    'L’app gratuite qui lit la télémétrie officielle de SC : carte stellaire 3D, poste 4 MFD, mode véhicule terrestre, suivi multi-contrats, notifications et alertes en direct, sur tous tes écrans.',
  )

const DEMO_SHIP = 'AEGS_Avenger_Titan'
const FLYING = 18
const ARRIVAL = 'everus-harbor'

export default async function CompanionPage() {
  await initLang()
  const lang = currentLang()
  const win = setup('windows')
  const linux = setup('linux')
  const ua = (await headers()).get('user-agent') ?? ''
  const first: Os = /Linux|X11|CrOS/.test(ua) && !/Android/.test(ua) ? 'linux' : 'windows'
  const second: Os = first === 'linux' ? 'windows' : 'linux'
  const sets: Record<Os, Setup | null> = { windows: win, linux }
  const main = sets[first] ?? sets[second]
  const mainOs: Os = sets[first] ? first : second
  const otherOs: Os = mainOs === 'windows' ? 'linux' : 'windows'
  const other = main ? sets[otherOs] : null
  const appName = t('Citadelle MFD')
  const ship = desktopShip(DEMO_SHIP)
  const port = desktopPlaces().find((p) => p.slug === ARRIVAL)

  return (
    <div className="cmp cmh">
      <Breadcrumbs trail={[[appName, '/companion']]} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: appName,
          url: `${SITE_URL}${localePath(lang, '/companion')}`,
          applicationCategory: 'GameApplication',
          operatingSystem: 'Windows 10, Windows 11, Linux',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
          ...(main ? { softwareVersion: main.version } : {}),
          description: clip(DESCRIPTION(), 300),
          featureList: [
            t('Overlay sans bordure par-dessus le jeu'),
            t('Carte stellaire 3D temps réel & routes Quantum'),
            t('Mode véhicule terrestre dédié'),
            t('Notifications sociales & alertes tactiques'),
            t('Suivi multi-contrats & Com-Links'),
            t('Jusqu’à 4 écrans, Xeneon Edge, USB boîtier, tablette & mobile'),
          ].join(', '),
          subjectOf: {
            '@type': 'TechArticle',
            name: t('La télémétrie de SC dans Citadelle : le guide'),
            url: `${SITE_URL}${localePath(lang, '/companion/telemetry')}`,
          },
        }}
      />

      {/* 1. Hero + Real Hardware Showcase */}
      <section className="cmh-hero">
        <div className="cmh-hero-title">
          <p className="eyebrow">
            {appName} · {t('App de bureau · Windows et Linux · Gratuite')}
          </p>
          <h1>
            {t('Ton cockpit SC,')} <span className="cmh-hi">{t('sur de vrais écrans.')}</span>
          </h1>
        </div>
        <div className="cmh-hero-text">
          <p className="cmh-lead">
            {t(
              'Carte stellaire 3D, 4 MFD, mode véhicule terrestre, multi-contrats et notifications temps réel — posés proprement en overlay sur le jeu, sur un bandeau Xeneon Edge, un écran de boîtier USB ou ta tablette.',
            )}
          </p>
          <div className="cmp-cta">
            {main ? (
              <>
                <Download os={mainOs} s={main} from="hero" />
                <a className="btn btn--ghost cmp-btn" href="#features">
                  {t('Explorer les fonctions')} <span aria-hidden="true">↓</span>
                </a>
              </>
            ) : (
              <a className="btn btn--ghost cmp-btn" href="#install">
                {t('Comment l’installer')}
              </a>
            )}
          </div>
          <p className="cmp-meta">
            {main ? <span>{t('Version {v}', { v: main.version })}</span> : <span>{t('Les installateurs arrivent très bientôt')}</span>}
            {other ? (
              <DownloadLink className="cmp-meta-os" href={href(otherOs)} os={otherOs} from="hero-meta">
                {t('Aussi pour {os}', { os: OS_NAME[otherOs] })}
              </DownloadLink>
            ) : null}
            <span>{t('Sans compte')}</span>
            <span>{t('5 langues')}</span>
          </p>
        </div>
        <div className="cmh-rig">
          <DeviceStage ship={ship} />
        </div>
      </section>

      {/* 2. Curated Best-of Live Feature Showcases */}
      <Section
        id="features"
        className="cmh-features"
        aria-labelledby="cmh-features"
        titleId="cmh-features"
        eyebrow={t('L’essentiel en direct')}
        title={t('Les meilleurs modules, prêts à l’emploi')}
        intro={t(
          'Pas de gadgets inutiles : quatre modules conçus pour servir en pleine session — navigation 3D, alertes & notifications, contrats & Com-Links, et pilotage de véhicules terrestres.',
        )}
      >
        <FeatureHighlights ship={ship} />
      </Section>

      {/* 3. Themes + Borderless Floating HUD */}
      <Section
        id="themes"
        className="cmh-themes"
        aria-labelledby="cmh-themes"
        titleId="cmh-themes"
        eyebrow={t('10 thèmes & HUD flottant')}
        title={t('Ton style, avec ou sans bordures')}
        intro={t(
          'Dix thèmes complets (du HUD militaire au terminal phosphore, laiton ou néon), plus un mode HUD flottant sans bordure et la teinte auto par constructeur.',
        )}
      >
        <Cockpit ship={ship} t0={FLYING}>
          <ThemeStage />
        </Cockpit>
      </Section>

      {/* 4. Quantum Arrival Title */}
      {port && (
        <section id="arrival" className="section cmh-arrival" aria-labelledby="cmh-arrival">
          <div className="section-head">
            <div>
              <p className="eyebrow">{t('Annonce d’arrivée')}</p>
              <h2 id="cmh-arrival">{t('Chaque sortie de Quantum se remarque')}</h2>
              <p>
                {t(
                  'À la fin d’un saut, le nom du lieu s’affiche en surimpression avec ses services disponibles (soin, carburant, réparation, boutique), puis disparaît de lui-même.',
                )}
              </p>
            </div>
          </div>
          <ArrivalShowcase card={arrivalCard({ loc: { id: port.slug, name: port.name }, above: [], place: port })} image={starPlace(ARRIVAL)?.image ?? null} />
        </section>
      )}

      {/* 5. Curated Widget Explorer */}
      <Section
        id="widgets"
        className="cmh-widgets"
        aria-labelledby="cmh-widgets"
        titleId="cmh-widgets"
        eyebrow={t('Les widgets')}
        title={<WidgetsTitle />}
        intro={t(
          'Parcours notre sélection des incontournables ou filtre par famille. Chaque widget s’adapte automatiquement à la taille de sa case sans jamais déborder.',
        )}
      >
        <WidgetWall ship={ship} />
      </Section>

      {/* 6. Live On-Screen Editor */}
      <section className="section cmh-edit" aria-labelledby="cmh-edit">
        <Cockpit ship={ship} t0={FLYING} className="cmh-edit-stage">
          <LiveScreen kind="display" w={1920} h={1080} template="mfdQuad" skin="hud" edit noBody />
        </Cockpit>
        <div className="cmh-edit-text">
          <p className="eyebrow">{t('Éditeur temps réel')}</p>
          <h2 id="cmh-edit">{t('Tu composes ton écran directement dessus')}</h2>
          <ul className="cmh-points">
            <li>
              <b>{t('Vaisseau, Véhicule, À pied')}</b>{' '}
              {t('Place tes widgets par contexte : ils basculent tout seuls dès que tu montes dans un vaisseau, un Cyclone ou que tu sors à pied.')}
            </li>
            <li>
              <b>{t('Tiroir Ajouter par catégories')}</b>{' '}
              {t('Trouve un widget en deux clics avec recherche instantanée, mode compact et modèles prêts à l’emploi.')}
            </li>
            <li>
              <b>{t('Plein écran bord à bord (0 px)')}</b>{' '}
              {t('Masque les bordures, les titres ou les boutons widget par widget, règle la taille des chiffres et sauvegarde tes profils.')}
            </li>
          </ul>
        </div>
      </section>

      {/* 7. Quick Start + Security + Install */}
      <section className="section cmh-steps" aria-labelledby="cmh-steps">
        <div className="section-head">
          <div>
            <p className="eyebrow">{t('En 2 minutes')}</p>
            <h2 id="cmh-steps">{t('Trois étapes, la passphrase d’abord')}</h2>
          </div>
        </div>
        <ol className="cmh-step-list">
          <li className="cmh-step">
            <span className="cmh-step-n">1</span>
            <Icon name="i-key" size={22} />
            <h3>{t('La passphrase')}</h3>
            <p>{t('Copie la phrase secrète dans les options du jeu, puis colle-la dans l’app pour autoriser le flux local.')}</p>
            <p className="cmh-path" aria-label={t('Où la trouver dans le jeu')}>
              <span>Options</span>
              <b aria-hidden="true">›</b>
              <span>FOIP</span>
              <b aria-hidden="true">›</b>
              <span>Game Telemetry Passphrase</span>
            </p>
          </li>
          <li className="cmh-step">
            <span className="cmh-step-n">2</span>
            <Icon name="i-eye" size={22} />
            <h3>{t('Overlay ou écrans dédiés')}</h3>
            <p>{t('Active l’overlay sur ton moniteur principal et ajoute jusqu’à 4 écrans en plus (moniteur, Xeneon Edge, USB).')}</p>
          </li>
          <li className="cmh-step">
            <span className="cmh-step-n">3</span>
            <Icon name="i-layout" size={22} />
            <h3>{t('Un modèle, puis à ta main')}</h3>
            <p>{t('Choisis Poste 4 MFD, Carte 3D ou Véhicule terrestre, puis ajuste chaque widget à la souris ou au doigt.')}</p>
          </li>
        </ol>
      </section>

      <section className="section cmp-safe" aria-labelledby="cmp-safe">
        <span className="cmp-safe-icon">
          <Icon name="i-shield" size={28} />
        </span>
        <div>
          <h2 id="cmp-safe">{t('Zéro injection, 100 % télémétrie officielle')}</h2>
          <p>
            {t(
              'L’app ne touche jamais au processus ni à la mémoire du jeu. Elle lit uniquement le flux de télémétrie officiel ouvert par le jeu sur ton PC avec ta passphrase, et ne déclenche une action que lorsque tu appuies sur un bouton.',
            )}
          </p>
        </div>
      </section>

      <Install win={win} linux={linux} />

      <section className="section cmp-end">
        <div>
          <h2>{t('Ta prochaine session, avec Citadelle MFD')}</h2>
          <p>{t('Gratuite, sans compte, Windows et Linux, faite par des joueurs.')}</p>
        </div>
        <div className="cmp-cta">
          {main ? (
            <>
              <Download os={mainOs} s={main} from="end" />
              <Download os={otherOs} s={other} from="end" ghost />
            </>
          ) : null}
          <TelemetryLink className="btn btn--ghost cmp-btn" from="companion-end">
            {t('Le guide de la télémétrie')}
          </TelemetryLink>
          {main ? null : (
            <Link className="btn btn--ghost cmp-btn" href="/ships">
              {t('Voir les vaisseaux sur le site')}
            </Link>
          )}
        </div>
      </section>
    </div>
  )
}
