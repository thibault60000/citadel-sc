// slim plate above the event on the home page, linking /companion and /companion/telemetry; always shown. Its picture
// is the app's own drawing of a screen, live on its demo (without the 3D, to keep the home page light)
import Link from '@/components/link'
import { Cockpit, LiveScreen } from '@/components/companion/cockpit'
import { TelemetryLink } from '@/components/telemetry-link'
import { t } from '@/i18n/runtime'
import { Icon } from './icon'
import '@/styles/companion-band.css'

export function CompanionBand() {
  return (
    <aside className="cmpb" aria-label={t('Citadelle MFD')}>
      <Link className="cmpb-shot" href="/companion" tabIndex={-1} aria-hidden="true">
        <Cockpit ship={null} t0={18}>
          <LiveScreen kind="display" w={1600} h={450} light />
        </Cockpit>
      </Link>
      <div className="cmpb-text">
        <p className="eyebrow">{t('La télémétrie officielle de SC · App de bureau Windows et Linux')}</p>
        <p className="cmpb-title">{t('Citadelle MFD')}</p>
        <p className="cmpb-lead">
          {t('Ton vaisseau en direct, en widgets et en 3D, par-dessus le jeu et sur jusqu’à 4 écrans en plus. Gratuite, sans compte.')}
        </p>
      </div>
      <div className="cmpb-ctas">
        <Link className="btn cmpb-btn" href="/companion">
          <Icon name="i-download" size={17} /> {t('Découvrir l’app')}
        </Link>
        <TelemetryLink className="btn btn--ghost cmpb-btn" from="home">
          <Icon name="i-compass" size={17} /> {t('La télémétrie')}
        </TelemetryLink>
      </div>
    </aside>
  )
}
