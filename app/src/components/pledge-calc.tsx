'use client'

import { useState } from 'react'
import { useT } from '@/i18n/client'
import { num } from '@/lib/ui'
import '@/styles/page-guides-pledges.css'

const clamp = (v: number) => (Number.isFinite(v) ? Math.min(Math.max(Math.round(v), 0), 5000) : 0)

// price of an upgrade between two ships, and what a warbond saves on it
export function PledgeCalc() {
  const t = useT()
  const [from, setFrom] = useState(60)
  const [to, setTo] = useState(300)
  const [off, setOff] = useState(10)
  const gap = Math.max(to - from, 0)
  // an upgrade costs the new ship's price minus the held one's value; a warbond lowers that price
  const warbond = Math.max(Math.round(to * (1 - off / 100)) - from, 0)
  const saved = gap - warbond
  const down = to < from

  return (
    <div className="plg-calc panel">
      <div className="plg-calc-fields">
        <label>
          <span>{t('Valeur de ton vaisseau ($)')}</span>
          <input type="number" inputMode="numeric" min={0} max={5000} value={from} onChange={(e) => setFrom(clamp(e.target.valueAsNumber))} />
        </label>
        <label>
          <span>{t('Le vaisseau visé ($)')}</span>
          <input type="number" inputMode="numeric" min={0} max={5000} value={to} onChange={(e) => setTo(clamp(e.target.valueAsNumber))} />
        </label>
        <label>
          <span>{t('Remise Warbond sur le vaisseau visé (%)')}</span>
          <input type="range" min={0} max={40} step={5} value={off} onChange={(e) => setOff(Number(e.target.value))} />
          <b>{off} %</b>
        </label>
      </div>
      {down ? (
        <p className="plg-calc-warn">{t('Un upgrade ne descend pas en gamme : le vaisseau visé doit coûter au moins autant.')}</p>
      ) : (
        <div className="plg-calc-out" aria-live="polite">
          <div>
            <span>{t('Upgrade standard')}</span>
            <b>${num(gap)}</b>
          </div>
          <div className="plg-calc-win">
            <span>{t('Upgrade Warbond')}</span>
            <b>${num(warbond)}</b>
          </div>
          <div>
            <span>{t('Tu économises')}</span>
            <b>${num(saved)}</b>
          </div>
        </div>
      )}
      <p className="muted plg-calc-note">
        {t('Estimation : un upgrade coûte le prix du vaisseau visé moins la valeur du tien, et le Warbond baisse ce prix. Vérifie dans le panier RSI.')}
      </p>
    </div>
  )
}
