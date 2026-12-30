// plate leading to the telemetry guide from other pages, with the app's own speed widget, live on its demo
import { OneWidget } from '@/components/companion/cockpit'
import { TelemetryLink } from '@/components/telemetry-link'
import { t } from '@/i18n/runtime'
import '@/styles/telemetry-cta.css'

export function TelemetryCta({ from, title, lead, compact = false }: { from: string; title?: string; lead?: string; compact?: boolean }) {
  return (
    <aside className={compact ? 'tlmc tlmc--compact' : 'tlmc'} aria-label={t('La télémétrie de SC')}>
      <div className="tlmc-dial" aria-hidden="true">
        <OneWidget id="speed" />
      </div>
      <div className="tlmc-text">
        <p className="eyebrow">
          <span className="tlmc-live">{t('En direct')}</span> {t('Télémétrie officielle · App de bureau gratuite')}
        </p>
        <p className="tlmc-title">{title ?? t('Ton vaisseau en direct, par-dessus le jeu et sur tes écrans')}</p>
        <p className="tlmc-lead">
          {lead ?? t('Vitesse, cap, altitude, réservoirs, boucliers et voyants lus dans le jeu, en widgets et en 3D, avec des touches pour le piloter.')}
        </p>
      </div>
      <TelemetryLink className="btn tlmc-btn" from={from}>
        {t('Découvrir la télémétrie')} <span aria-hidden="true">→</span>
      </TelemetryLink>
    </aside>
  )
}
