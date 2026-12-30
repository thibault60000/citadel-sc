'use client'

import { useEffect, useRef, useState } from 'react'
import { track } from '@/lib/analytics/client'
import { useT } from '@/i18n/client'

// install as an app from a footer row, never over the page; chromium browsers hand us their install prompt,
// safari installs from its own menus, so we explain where; firefox has nothing to offer
interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
type How = 'prompt' | 'ios' | 'mac' | null

export function InstallApp() {
  const t = useT()
  const [how, setHow] = useState<How>(null)
  const [help, setHelp] = useState(false)
  const event = useRef<InstallEvent | null>(null)

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => null)
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone
    if (standalone) return
    const ua = navigator.userAgent
    const safari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Firefox/.test(ua)
    if (/iPhone|iPad|iPod/.test(ua) && safari) setHow('ios')
    else if (safari && /Macintosh/.test(ua) && Number(ua.match(/Version\/(\d+)/)?.[1] ?? 0) >= 17) setHow('mac')
    const onPrompt = (e: Event) => {
      e.preventDefault()
      event.current = e as InstallEvent
      setHow('prompt')
    }
    const onInstalled = () => {
      track('app_installed')
      setHow(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (how === 'prompt' && event.current) {
      await event.current.prompt()
      const { outcome } = await event.current.userChoice
      if (outcome === 'accepted') setHow(null)
      event.current = null
    } else setHelp((h) => !h)
  }

  if (!how) return null
  return (
    <div className="wrap ftr-mode">
      <div>
        <b>{t('La Citadelle, en application')}</b>
        <p>
          {how === 'prompt'
            ? t(
                'Installe le site sur ton ordinateur ou ton téléphone : il s’ouvre dans sa propre fenêtre, sans onglet, avec son icône, comme une vraie application.',
              )
            : how === 'ios'
              ? t('Ajoute le site à ton écran d’accueil : il s’ouvre en plein écran, avec son icône, comme une vraie application.')
              : t('Ajoute le site au Dock : il s’ouvre dans sa propre fenêtre, avec son icône, comme une vraie application.')}
        </p>
      </div>
      <span className="ia">
        <button type="button" className="btn btn--ghost" onClick={install}>
          {t('Installer')}
        </button>
        {help ? (
          <span className="ia-help panel" role="dialog">
            {how === 'ios' ? (
              <>
                {t('Dans Safari, touche')} <b>{t('Partager')}</b> {t('(le carré avec une flèche), puis')} <b>{t('Sur l’écran d’accueil')}</b>.
              </>
            ) : (
              <>
                {t('Dans Safari, ouvre le menu')} <b>{t('Fichier')}</b>
                {t(', puis')} <b>{t('Ajouter au Dock')}</b>.
              </>
            )}
            <button type="button" onClick={() => setHelp(false)}>
              OK
            </button>
          </span>
        ) : null}
      </span>
    </div>
  )
}
