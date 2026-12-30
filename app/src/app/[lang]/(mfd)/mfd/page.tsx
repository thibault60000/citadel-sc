import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { Icon } from '@/components/icon'
import { DownloadLink } from '@/components/companion-client'
import { Cockpit, LiveScreen, WidgetsTitle, WidgetWall } from '@/components/companion/cockpit'
import { HeroStage, MfdKpis } from '@/components/companion/hero-stage'
import { AdaptiveShowcase } from '@/components/companion/adaptive-showcase'
import { DeviceStage, ThemeStage } from '@/components/companion/devices'
import { FeatureHighlights } from '@/components/companion/highlights'
import { ArrivalShowcase } from '@/components/companion/arrival'
import { MfdFooter, MfdHeader } from '@/components/companion/mfd-chrome'
import { PatchNotes, type PatchRelease } from '@/components/companion/patch-notes'
import { TelemetryLink } from '@/components/telemetry-link'
import { JsonLd } from '@/components/json-ld'
import { KIND_LABEL, mfdChangelog, releaseVersion } from '@/lib/changelog'
import { arrivalCard } from 'citadelle-app/core/lib/arrival'
import { desktopPlaces, desktopShip } from '@/lib/desktop/bundle'
import { starPlace } from '@/lib/data'
import { setup, type Os, type Setup } from '@/lib/desktop/setup'
import { initLang } from '@/i18n/server'
import { currentLang, intlLocale, t } from '@/i18n/runtime'
import { DEFAULT_LANG, LANGS, LANG_INFO, type Lang } from '@/i18n/config'
import { clip, shareImage } from '@/lib/seo'
import { Download, href, OS_NAME } from '../../(site)/companion/download-button'
import { Install } from '../../(site)/companion/install'

export const dynamic = 'force-dynamic'

const MFD_ORIGIN = `https://${(process.env.MFD_HOST ?? 'mfd.citadelsc.com').toLowerCase()}`
const DEMO_SHIP = 'AEGS_Avenger_Titan'
const FLYING = 18
const ARRIVAL = 'everus-harbor'

const mfdUrl = (lang: Lang) => (lang === DEFAULT_LANG ? MFD_ORIGIN : `${MFD_ORIGIN}/${lang}`)

function mfdPatchLink(rawHref: string, lang: Lang): string | null {
  if (rawHref === '/companion') return null
  if (rawHref === '/companion#ecrans') return '#hardware'
  if (rawHref.startsWith('/companion#')) return rawHref.slice('/companion'.length)
  if (rawHref.startsWith('/companion/telemetry')) return lang === DEFAULT_LANG ? rawHref : `/${lang}${rawHref}`
  return rawHref
}

const DESCRIPTION = () =>
  t(
    'Citadelle MFD : cockpit temps réel officiel pour Star Citizen. 7 onglets swipables, carte stellaire 3D (Stanton, Pyro, Nyx), mode Quantum 3D, personnage 3D équipé, mode véhicule terrestre, multi-contrats & notifications, sur tous tes écrans.',
  )

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  const lang = currentLang()
  const title = t('Citadelle MFD — Ton cockpit Star Citizen en direct sur tous tes écrans')
  const description = clip(DESCRIPTION(), 155)
  const languages: Record<string, string> = {}
  for (const l of LANGS) languages[LANG_INFO[l].intl] = mfdUrl(l)
  languages['x-default'] = MFD_ORIGIN
  const image = shareImage('site', lang, title)

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: mfdUrl(lang), languages },
    openGraph: {
      title,
      description,
      url: mfdUrl(lang),
      siteName: t('Citadelle MFD'),
      locale: LANG_INFO[lang].og,
      alternateLocale: LANGS.filter((l) => l !== lang).map((l) => LANG_INFO[l].og),
      type: 'website',
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

export default async function MfdLandingPage() {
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
  const port = desktopPlaces().find((p) => p.slug === ARRIVAL) ?? desktopPlaces()[0]
  const dateFmt = new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const patchReleases: PatchRelease[] = mfdChangelog().map((r) => ({
    id: r.id,
    date: r.date,
    dateLabel: dateFmt.format(new Date(`${r.date}T12:00:00Z`)),
    version: releaseVersion(r.title),
    title: t(r.title),
    items: r.changes.map(([kind, text, link]) => {
      const resolvedHref = link ? mfdPatchLink(link.href, lang) : null
      return {
        kind,
        kindLabel: t(KIND_LABEL[kind]),
        text: t(text),
        ...(resolvedHref && link ? { link: { href: resolvedHref, label: t(link.label) } } : {}),
      }
    }),
  }))

  return (
    <>
      <MfdHeader version={main?.version ?? null} downloadHref={main ? href(mainOs) : null} os={mainOs} />

      <main id="top" className="mfd-main">
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: appName,
            url: mfdUrl(lang),
            applicationCategory: 'GameApplication',
            operatingSystem: 'Windows 10, Windows 11, Linux',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
            ...(main ? { softwareVersion: main.version } : {}),
            description: clip(DESCRIPTION(), 300),
            featureList: [
              t('7 onglets cockpit par défaut + swipe plein écran'),
              t('Carte stellaire 3D temps réel & routes Quantum (Stanton, Pyro, Nyx)'),
              t('298 vaisseaux 3D, mode Quantum 3D & personnage 3D équipé'),
              t('Mode véhicule terrestre dédié & métiers Salvage/Minage adaptatifs'),
              t('Notifications sociales, alertes vocales & suivi multi-contrats'),
              t('18 formats d’écrans, Xeneon Edge, USB boîtier, tablette & mobile'),
            ].join(', '),
          }}
        />

        {/* 1. Cinema Hero + Live Interactive 7-Tab Cockpit */}
        <section className="mfd-hero">
          <div className="mfd-hero-bg" aria-hidden="true" />
          <div className="mfd-wrap">
            <div className="mfd-hero-head">
              <p className="mfd-kicker">
                <span className="mfd-kicker-dot" aria-hidden="true" />
                {t('Télémétrie officielle Star Citizen · Windows & Linux · Gratuite')}
              </p>
              <h1>
                {t('Ton cockpit SC,')} <span className="mfd-hi">{t('vivant sur chaque écran.')}</span>
              </h1>
              <p className="mfd-lead">
                {t(
                  '7 onglets swipables, carte stellaire 3D, saut Quantum, personnage 3D équipé, mode véhicule terrestre, Salvage & Minage adaptatifs — en overlay sans bordure, sur Xeneon Edge, écran USB boîtier ou tablette.',
                )}
              </p>
              <div className="mfd-hero-cta">
                {main ? (
                  <>
                    <Download os={mainOs} s={main} from="mfd-hero" />
                    <a className="btn btn--ghost cmp-btn" href="#adaptive">
                      {t('Découvrir en direct')} <span aria-hidden="true">↓</span>
                    </a>
                  </>
                ) : (
                  <a className="btn btn--ghost cmp-btn" href="#install">
                    {t('Comment l’installer')}
                  </a>
                )}
              </div>
              <p className="mfd-hero-meta">
                {main ? (
                  <a className="mfd-meta-link" href="#patch-notes">
                    {t('Version {v}', { v: main.version })} · {t('Patch notes')}
                  </a>
                ) : null}
                {other ? (
                  <DownloadLink className="mfd-meta-link" href={href(otherOs)} os={otherOs} from="mfd-hero-meta">
                    {t('Aussi pour {os}', { os: OS_NAME[otherOs] })}
                  </DownloadLink>
                ) : null}
                <span>{t('Sans compte')}</span>
                <span>{t('Zéro injection')}</span>
                <span>{t('5 langues')}</span>
              </p>
            </div>

            <div className="mfd-hero-stage">
              <HeroStage ship={ship} />
            </div>

            <MfdKpis />
          </div>
        </section>

        {/* 2. Adaptive Real-Time Magic: 3D Quantum, 3D Modular Pilot, Contextual Salvage/Mining */}
        <section id="adaptive" className="mfd-sec" aria-labelledby="mfd-adaptive-h">
          <div className="mfd-wrap">
            <header className="mfd-sec-head">
              <p className="eyebrow">{t('Réactif à chaque instant')}</p>
              <h2 id="mfd-adaptive-h">{t('Le cockpit suit ta session sans que tu touches à rien')}</h2>
              <p>
                {t(
                  'Passage en Quantum, sortie à pied, montée en Cyclone ou en ROC : les hologrammes 3D et les couches conditionnelles s’ajustent instantanément.',
                )}
              </p>
            </header>
            <AdaptiveShowcase ship={ship} />
          </div>
        </section>

        {/* 3. Curated Live Feature Showcases: 3D StarMap, Notifications & Alerts, Contracts & Com-Links, Ground Vehicle */}
        <section id="features" className="mfd-sec mfd-sec--alt" aria-labelledby="mfd-features-h">
          <div className="mfd-wrap">
            <header className="mfd-sec-head">
              <p className="eyebrow">{t('L’essentiel en direct')}</p>
              <h2 id="mfd-features-h">{t('Carte 3D, alertes, contrats et véhicules terrestres')}</h2>
              <p>
                {t(
                  'Chaque panneau ci-dessous est le vrai widget de l’application en direct : clique, explore la carte 3D, teste les alertes tactiques ou la console ROC.',
                )}
              </p>
            </header>
            <FeatureHighlights ship={ship} />
          </div>
        </section>

        {/* 4. Real Hardware Ecosystem + 18 Presets */}
        <section id="hardware" className="mfd-sec" aria-labelledby="mfd-hardware-h">
          <div className="mfd-wrap">
            <header className="mfd-sec-head">
              <p className="eyebrow">{t('Tous tes écrans')}</p>
              <h2 id="mfd-hardware-h">{t('Overlay, Xeneon Edge, boîtier USB, Raspberry Pi, tablette & mobile')}</h2>
              <p>
                {t(
                  'Jusqu’à 4 écrans dédiés en plus de l’overlay, un mode fenêtre libre redimensionnable, le swipe tactile ou souris d’un onglet à l’autre, et l’affichage réseau en plein écran sur tablette, téléphone ou Raspberry Pi (Chromium kiosque, sans charger le PC de jeu).',
                )}
              </p>
            </header>
            <DeviceStage ship={ship} />
          </div>
        </section>

        {/* 5. 10 Themes + Borderless 0px + Manufacturer Auto-Accent */}
        <section id="themes" className="mfd-sec mfd-sec--alt" aria-labelledby="mfd-themes-h">
          <div className="mfd-wrap">
            <header className="mfd-sec-head">
              <p className="eyebrow">{t('10 thèmes, 0 px & constructeurs')}</p>
              <h2 id="mfd-themes-h">{t('Ton style, avec ou sans bordures')}</h2>
              <p>
                {t(
                  'Change de thème en un clic, active la teinte automatique selon le constructeur de ton vaisseau, ou passe en HUD flottant sans cadre bord à bord.',
                )}
              </p>
            </header>
            <Cockpit ship={ship} t0={FLYING}>
              <ThemeStage />
            </Cockpit>
          </div>
        </section>

        {/* 6. Quantum Arrival Title */}
        {port && (
          <section id="arrival" className="mfd-sec" aria-labelledby="mfd-arrival-h">
            <div className="mfd-wrap">
              <header className="mfd-sec-head">
                <p className="eyebrow">{t('Annonce d’arrivée')}</p>
                <h2 id="mfd-arrival-h">{t('Chaque sortie de Quantum se remarque')}</h2>
                <p>
                  {t(
                    'À la fin d’un saut, le nom du lieu s’affiche en surimpression avec ses services disponibles (soin, carburant, réparation, boutique), puis disparaît de lui-même.',
                  )}
                </p>
              </header>
              <ArrivalShowcase
                card={arrivalCard({ loc: { id: port.slug, name: port.name }, above: [], place: port })}
                image={starPlace(ARRIVAL)?.image ?? null}
              />
            </div>
          </section>
        )}

        {/* 7. Curated Widget Explorer */}
        <section id="widgets" className="mfd-sec mfd-sec--alt" aria-labelledby="mfd-widgets-h">
          <div className="mfd-wrap">
            <header className="mfd-sec-head">
              <p className="eyebrow">{t('Les widgets')}</p>
              <h2 id="mfd-widgets-h">
                <WidgetsTitle />
              </h2>
              <p>
                {t(
                  'Parcours notre sélection des incontournables ou filtre par famille. Chaque widget s’adapte automatiquement à la taille de sa case sans jamais déborder.',
                )}
              </p>
            </header>
            <WidgetWall ship={ship} />
          </div>
        </section>

        {/* 8. Live On-Screen Editor */}
        <section className="mfd-sec" aria-labelledby="mfd-edit-h">
          <div className="mfd-wrap">
            <div className="cmh-edit">
              <Cockpit ship={ship} t0={FLYING} className="cmh-edit-stage">
                <LiveScreen kind="display" w={1920} h={1080} template="mfdQuad" skin="hud" edit noBody />
              </Cockpit>
              <div className="cmh-edit-text">
                <p className="eyebrow">{t('Éditeur temps réel')}</p>
                <h2 id="mfd-edit-h">{t('Tu composes ton écran directement dessus')}</h2>
                <ul className="cmh-points">
                  <li>
                    <b>{t('Jusqu’à 12 onglets renommables')}</b>{' '}
                    {t('Crée tes propres pages (Combat, Cargo, Salvage, Minage, Social), renomme-les et glisse d’un onglet à l’autre sur tout l’écran.')}
                  </li>
                  <li>
                    <b>{t('Couches Vaisseau, Véhicule, À pied')}</b>{' '}
                    {t('Superpose des widgets conditionnels au même endroit : ils permutent automatiquement selon ton siège ou ta sortie EVA.')}
                  </li>
                  <li>
                    <b>{t('Plein écran bord à bord (0 px)')}</b>{' '}
                    {t('Masque bordures, titres ou boutons widget par widget, règle l’échelle des chiffres et sauvegarde tes profils.')}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 9. Patch Notes (Changelog) */}
        <section id="patch-notes" className="mfd-sec mfd-sec--alt" aria-labelledby="mfd-patch-h">
          <div className="mfd-wrap">
            <header className="mfd-sec-head">
              <p className="eyebrow">{t('Patch notes')}</p>
              <h2 id="mfd-patch-h">{t('Les dernières modifications de Citadelle MFD')}</h2>
              <p>{t('Toutes les nouveautés, améliorations et corrections apportées à l’app desktop, version après version.')}</p>
            </header>
            <PatchNotes releases={patchReleases} />
          </div>
        </section>

        {/* 10. 3-Step Quickstart + Zero-Injection + Install + Final CTA */}
        <section className="mfd-sec" aria-labelledby="mfd-steps-h">
          <div className="mfd-wrap mfd-stack">
            <header className="mfd-sec-head">
              <p className="eyebrow">{t('En 2 minutes')}</p>
              <h2 id="mfd-steps-h">{t('Trois étapes, la passphrase d’abord')}</h2>
            </header>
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
                <p>{t('Active l’overlay sur ton moniteur principal et ajoute jusqu’à 4 écrans en plus (moniteur, Xeneon Edge, USB, fenêtre libre).')}</p>
              </li>
              <li className="cmh-step">
                <span className="cmh-step-n">3</span>
                <Icon name="i-layout" size={22} />
                <h3>{t('7 onglets prêts à voler')}</h3>
                <p>{t('Démarre avec les 7 onglets complets, swipe entre eux au doigt ou à la souris, puis ajuste chaque widget à ta main.')}</p>
              </li>
            </ol>

            <section className="cmp-safe" aria-labelledby="cmp-safe">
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

            <section className="cmp-end">
              <div>
                <h2>{t('Ta prochaine session, avec Citadelle MFD')}</h2>
                <p>{t('Gratuite, sans compte, Windows et Linux, faite par des joueurs.')}</p>
              </div>
              <div className="cmp-cta">
                {main ? (
                  <>
                    <Download os={mainOs} s={main} from="mfd-end" />
                    <Download os={otherOs} s={other} from="mfd-end" ghost />
                  </>
                ) : null}
                <TelemetryLink className="btn btn--ghost cmp-btn" from="mfd-end">
                  {t('Le guide de la télémétrie')}
                </TelemetryLink>
              </div>
            </section>
          </div>
        </section>
      </main>

      <MfdFooter version={main?.version ?? null} />
    </>
  )
}
