'use client'

import Link from '@/components/link'
import { useEffect, useState } from 'react'
import { DASH_PATH, readDashCookie } from '@/lib/dashboard/model'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import '@/styles/dash-promo.css'

// the home page's plate for « Mon tableau de bord »: an invitation to build it, then, once built, the way back to it
// (same size either way, so nothing jumps when the browser reads the cookie)
export function DashPromo() {
  const t = useT()
  const [n, setN] = useState(0)
  useEffect(() => setN(readDashCookie().length), [])
  return (
    <aside className={`dpromo${n ? ' is-built' : ''}`} aria-labelledby="dpromo-title">
      <Link className="dpromo-art" href={DASH_PATH} tabIndex={-1} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </Link>
      <div className="dpromo-text">
        <p className="eyebrow">{n ? t('Ton espace perso') : t('Nouveau sur La Citadelle ? Commence par là')}</p>
        <p className="dpromo-title" id="dpromo-title">
          {t('Ton tableau de bord perso')}
        </p>
        <p className="dpromo-lead">
          {n
            ? t('{n} blocs, disposés comme tu veux. Tu peux en faire ta page de démarrage.', { n })
            : t('Tes événements, tes prix, tes chronos et ta flotte sur une seule page, disposés comme tu veux. Et si tu veux, La Citadelle s’ouvre dessus.')}
        </p>
      </div>
      <Link className="btn dpromo-btn" href={DASH_PATH}>
        <Icon name="i-grid" size={17} /> {n ? t('Ouvrir mon tableau') : t('Créer mon tableau de bord')}
      </Link>
    </aside>
  )
}
