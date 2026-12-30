'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '@/i18n/client'
import { Pic } from './pic'
import '@/styles/ship-modules.css'

// every ship's block is server-drawn and stays in the page (hidden) for search engines and visitors without scripts
// the address keeps the ship (#modules-<id>), as sheet links and search expect

export interface HangarCard {
  id: string
  name: string
  maker: string
  // an angled render, else a photo (cover, it fills the frame)
  picture: string | null
  cover: boolean
  // in the game today
  live: boolean
  // e.g. "5 modules", "Annoncé"
  meta: string
  // the next patch changes its modules
  patch?: string
}

export function ModuleHangar({ cards, panels }: { cards: HangarCard[]; panels: Record<string, ReactNode> }) {
  const t = useT()
  const [sel, setSel] = useState(cards[0].id)
  const stage = useRef<HTMLDivElement>(null)

  const reveal = (always: boolean) =>
    requestAnimationFrame(() => {
      const el = stage.current
      if (!el) return
      // a pick from the hangar only scrolls when the ship's block is out of sight (a phone, mostly)
      if (!always && el.getBoundingClientRect().top < window.innerHeight * 0.55) return
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    })

  useEffect(() => {
    const read = () => {
      const id = window.location.hash.replace(/^#modules-/, '')
      if (!cards.some((c) => c.id === id)) return
      setSel(id)
      reveal(true)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [cards])

  const pick = (id: string) => {
    setSel(id)
    window.history.replaceState(null, '', `#modules-${id}`)
    reveal(false)
  }

  const group = (live: boolean) => (
    <div className={`mods-cards${live ? ' mods-cards--live' : ''}`}>
      {cards
        .filter((c) => c.live === live)
        .map((c) => (
          <button key={c.id} type="button" className={`mods-card${sel === c.id ? ' is-on' : ''}`} aria-pressed={sel === c.id} onClick={() => pick(c.id)}>
            <span className={`mods-card-pic${c.cover ? ' mods-card-pic--cover' : ''}`}>
              <Pic src={c.picture} alt="" icon="i-ship" width={live ? 420 : 240} />
            </span>
            <span className="mods-card-body">
              {live ? <small>{c.maker}</small> : null}
              <b>
                {c.name}
                {c.patch ? <span className="mb-badge">{c.patch}</span> : null}
              </b>
              <span>{c.meta}</span>
            </span>
          </button>
        ))}
    </div>
  )

  return (
    <>
      <nav className="mods-hangar" aria-label={t('Vaisseaux modulaires')}>
        <div className="mods-group">
          <p className="mods-group-head">
            <span className="mods-flag mods-flag--live">{t('En jeu')}</span>
            {t('Ces modules se montent dans le jeu, aujourd’hui.')}
          </p>
          {group(true)}
        </div>
        <div className="mods-group">
          <p className="mods-group-head">
            <span className="mods-flag mods-flag--soon">{t('Pas encore en jeu')}</span>
            {t('En boutique, en production ou seulement annoncés : un aperçu, pas une promesse.')}
          </p>
          {group(false)}
        </div>
      </nav>

      <div className="mods-stage" ref={stage}>
        {cards.map((c) => (
          <div key={c.id} className="mods-panel" hidden={c.id !== sel}>
            {panels[c.id]}
          </div>
        ))}
      </div>
    </>
  )
}
