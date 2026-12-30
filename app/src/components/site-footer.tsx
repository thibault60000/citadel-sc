import Link from '@/components/link'
import { Icon } from './icon'
import { TelemetryLink } from './telemetry-link'
import { FanNotice } from './fan-notice'
import { ServerStatus } from './server-status'
import { ThemeSwitch } from './theme-switch'
import { WideSwitch } from './wide-switch'
import { GuideButton } from './site-guide'
import { InstallApp } from './install-app'
import { LangSwitch } from './lang-switch'
import { DataBackup } from './data-backup'
import { ALL_GROUPS } from '@/lib/backup'
import { LATEST } from '@/lib/changelog'
import { WhatsNewDot } from './whats-new'
import { t } from '@/i18n/runtime'
import { accountsConfigured } from '@/lib/account/config'
import { trapPaths } from '@/lib/guard'

export function SiteFooter() {
  return (
    <footer className="ftr">
      <div className="wrap ftr-mode">
        <div>
          <b>{t('Thème')}</b>
          <p>{t('Sombre par défaut, pensé pour jouer à côté. Clair pour la lumière du jour.')}</p>
        </div>
        <ThemeSwitch />
      </div>
      <div className="wrap ftr-mode ftr-wide">
        <div>
          <b>{t('Largeur des pages')}</b>
          <p>
            <em>{t('Étendue')}</em>{' '}
            {t(
              'profite d’un grand écran : chaque page se répartit sur toute la largeur, filtres des listes à côté des résultats, fiches sur deux ou trois colonnes.',
            )}{' '}
            <em>{t('Standard')}</em> {t('garde la largeur habituelle.')}
          </p>
        </div>
        <WideSwitch />
      </div>
      <div className="wrap ftr-mode">
        <div>
          <b>{t('Langue')}</b>
          <p>{t('Le site suit la langue de ton navigateur. Les noms du jeu restent ceux de la version que tu joues.')}</p>
        </div>
        <LangSwitch variant="footer" />
      </div>
      <InstallApp />
      <div className="wrap ftr-mode">
        <div>
          <b>{t('App de bureau')}</b>
          <p>
            {t(
              'Citadelle MFD pour Windows et Linux : ton vaisseau en direct, en widgets et en 3D, par-dessus le jeu et sur jusqu’à 4 écrans en plus, et la recherche du site.',
            )}{' '}
            <TelemetryLink from="footer">{t('Le guide de la télémétrie')} →</TelemetryLink>
          </p>
        </div>
        <Link className="btn btn--ghost" href="/companion">
          <Icon name="i-download" size={15} /> {t('Télécharger')}
        </Link>
      </div>
      <div className="wrap ftr-mode">
        <div>
          <b>{t('Mes données')}</b>
          <p>
            {accountsConfigured()
              ? t(
                  'Tout reste dans ce navigateur, sur cet appareil. Garde-le dans un fichier pour le conserver ou le retrouver ailleurs, ou connecte-toi pour le retrouver sur tous tes appareils.',
                )
              : t('Tout reste dans ce navigateur, sur cet appareil. Garde-le dans un fichier pour le conserver ou le retrouver ailleurs.')}
          </p>
        </div>
        <DataBackup groups={ALL_GROUPS} bare />
      </div>
      <div className="wrap">
        <FanNotice />
      </div>
      <div className="wrap ftr-inner">
        <span>
          {t('La Citadelle — compagnon de jeu non officiel, fait par des fans, sans lien avec l’éditeur du jeu.')}
          {/* analytics disclosure (src/lib/analytics), shown to every visitor */}
          <small className="ftr-privacy">{t('Mesure d’audience sans cookie ni profil, données hébergées en Europe.')}</small>
        </span>
        <ServerStatus />
        <span className="ftr-links">
          <GuideButton />
          <Link href="/changelog">
            {t('Nouveautés')}
            <WhatsNewDot id={LATEST.id} />
          </Link>
          <Link href="/credits">{t('Remerciements')}</Link>
          <Link href="/legal">{t('Mentions légales')}</Link>
          <Link href="/privacy">{t('Confidentialité')}</Link>
          <Link href="/terms">{t('Conditions')}</Link>
        </span>
      </div>
      {/* the crawler trap (src/lib/guard.ts): out of sight and out of reach of the keyboard and screen readers, and
          a plain link, never prefetched by the router */}
      <a href={trapPaths()[0]} className="ftr-trap" rel="nofollow" tabIndex={-1} aria-hidden="true">
        export
      </a>
    </footer>
  )
}
