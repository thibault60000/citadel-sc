'use client'

import { useEffect, useState } from 'react'
import { track } from '@/lib/analytics/client'
import { Icon } from '../icon'
import { switchLang } from '../lang-switch'
import { Flag } from '../flag'
import { LANGS, LANG_INFO, pickLang, type Lang } from '@/i18n/config'
import { useLang, useT } from '@/i18n/client'

// the first card picks the site language, offering the browser's first when the page is in another
export function LangPick() {
  const t = useT()
  const lang = useLang()
  // read after mount, the server knows nothing of the browser
  const [offer, setOffer] = useState<Lang | null>(null)
  useEffect(() => {
    const best = pickLang(navigator.languages?.join(',') || navigator.language)
    setOffer(best && best !== lang ? best : null)
  }, [lang])
  const go = (l: Lang) => {
    if (l === lang) return
    track('site_guide', { action: 'lang', step: 1 })
    switchLang(l, location.pathname, location.search)
  }
  return (
    <div className="gt-lang">
      {offer ? (
        <div className="gt-lang-offer">
          <Icon name="i-globe" size={16} />
          <span>{t('Ton navigateur est en {name} : afficher le site dans cette langue ?', { name: LANG_INFO[offer].native })}</span>
          <button type="button" lang={offer} onClick={() => go(offer)}>
            <Flag lang={offer} className="gt-flag" />
            {LANG_INFO[offer].native}
          </button>
        </div>
      ) : null}
      <div className="gt-lang-row" role="group" aria-label={t('Langue du site')}>
        <span className="gt-lang-label">{t('Langue du site')}</span>
        <span className="gt-lang-pills">
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              lang={l}
              aria-pressed={l === lang}
              aria-label={LANG_INFO[l].native}
              title={LANG_INFO[l].native}
              className={l === lang ? 'is-on' : undefined}
              onClick={() => go(l)}
            >
              <Flag lang={l} className="gt-flag" />
              <b>{LANG_INFO[l].short}</b>
            </button>
          ))}
        </span>
      </div>
    </div>
  )
}
