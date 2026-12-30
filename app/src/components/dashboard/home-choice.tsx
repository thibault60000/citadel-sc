'use client'

import Link from '@/components/link'
import { useEffect, useState } from 'react'
import { readDashHome, setDashHome, SITE_HOME } from '@/lib/dashboard/model'
import { useHref, useT } from '@/i18n/client'
import { Icon } from '../icon'

// what La Citadelle opens on ("/", the logo, the Home button): the site's home or this board, said as a choice of
// two rather than a switch whose « on » nobody could guess

const SAID = 'lc-accueil-dit'

export function HomeChoice({ home: atFirst }: { home: boolean }) {
  const t = useT()
  const href = useHref()
  const [home, setHome] = useState(atFirst)
  // what the choice just did, said for a moment after the page loads again
  const [said, setSaid] = useState(false)
  // the cookie decides, since this page may come from the browser's memory (back button, router cache) with the old
  // choice
  useEffect(() => {
    const read = () => setHome(readDashHome())
    read()
    window.addEventListener('pageshow', read)
    return () => window.removeEventListener('pageshow', read)
  }, [atFirst])
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SAID)) setSaid(true)
      sessionStorage.removeItem(SAID)
    } catch {
      // private mode
    }
  }, [])
  useEffect(() => {
    if (!said) return
    const timer = setTimeout(() => setSaid(false), 6000)
    return () => clearTimeout(timer)
  }, [said])
  // the pages the browser already holds keep the old "/": a fresh load drops them. Chosen, the board opens at "/" at
  // once; given up, this page loads again. Either way the word that says it waits in the session
  const choose = (next: boolean) => {
    if (next === readDashHome()) return
    setDashHome(next)
    setHome(next)
    try {
      sessionStorage.setItem(SAID, '1')
    } catch {
      // private mode: no word, the choice still holds
    }
    if (next) window.location.assign(href('/'))
    else window.location.reload()
  }

  return (
    <section className={`dash-start${home ? ' is-on' : ''}${said ? ' is-said' : ''}`} aria-labelledby="dash-start-title">
      <span className="dash-start-ico" aria-hidden="true">
        <Icon name="i-home" size={18} />
      </span>
      <div className="dash-start-text">
        <h2 id="dash-start-title">{t('Page de démarrage')}</h2>
        <p>
          {said && home ? (
            <>
              <Icon name="i-check" size={13} /> {t('C’est fait : La Citadelle s’ouvre maintenant sur ton tableau.')}{' '}
            </>
          ) : said ? (
            <>
              <Icon name="i-check" size={13} /> {t('C’est fait : La Citadelle s’ouvre de nouveau sur l’accueil du site.')}{' '}
            </>
          ) : null}
          {home ? (
            <>
              {t('L’adresse du site, le logo et le bouton Accueil mènent ici.')} <Link href={SITE_HOME}>{t('Voir l’accueil du site')}</Link>
            </>
          ) : (
            t('Quand tu ouvres La Citadelle, tu arrives sur l’accueil du site. Choisis ton tableau pour arriver directement ici.')
          )}
        </p>
      </div>
      <div className="dash-start-pick" role="radiogroup" aria-labelledby="dash-start-title">
        <button type="button" role="radio" aria-checked={!home} className={home ? '' : 'is-on'} onClick={() => choose(false)}>
          <Icon name="i-logo" size={15} /> {t('Accueil du site')}
        </button>
        <button type="button" role="radio" aria-checked={home} className={home ? 'is-on' : ''} onClick={() => choose(true)}>
          <Icon name="i-grid" size={15} /> {t('Mon tableau de bord')}
        </button>
      </div>
    </section>
  )
}
