import { COMMUNITY_LOGOS, FAN_NOTICE, OFFICIAL_SITE, TRADEMARK_NOTICE } from '@/lib/fan'
import { t } from '@/i18n/runtime'

// footer of every page, so everyone sees this is a fan site
export function FanNotice() {
  return (
    <div className="ftr-fan">
      <span className="ftr-fan-badge">
        <img className="ftr-fan-logo ftr-fan-logo--dark" src={COMMUNITY_LOGOS.dark} alt="Made by the Community" width={72} height={72} loading="lazy" />
        <img className="ftr-fan-logo ftr-fan-logo--light" src={COMMUNITY_LOGOS.light} alt="Made by the Community" width={72} height={72} loading="lazy" />
      </span>
      <div className="ftr-fan-text">
        <p lang="en">{FAN_NOTICE}</p>
        <p lang="en">{TRADEMARK_NOTICE}.</p>
        <p>
          {t('Les noms, logos et images du jeu appartiennent à leurs propriétaires.')}{' '}
          <a href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
            {t('Site officiel du jeu')}
          </a>
        </p>
      </div>
    </div>
  )
}
