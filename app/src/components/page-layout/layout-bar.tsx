'use client'

import { usePathname } from 'next/navigation'
import { useContext, useEffect, useRef, useState } from 'react'
import { readLayout } from '@/lib/layout'
import { useT } from '@/i18n/client'
import { nb } from '@/lib/ui'
import { Icon } from '../icon'
import { LayoutCtx } from './context'

// how long the button calls for attention on a sheet never arranged (the CSS animation runs the same time)
const CALL_MS = 5000

// the « Personnaliser » button, hidden blocks to bring back, and in edit mode the bar that ends it
// `inline` is a second copy inside a page header (CSS shows one of the two); the edit bar stays the other's
export function LayoutBar({ inline = false }: { inline?: boolean }) {
  const t = useT()
  const ctx = useContext(LayoutCtx)
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  // on a sheet nobody arranged yet the button breathes for a few seconds, a hint that the page can be shaped
  const path = usePathname()
  const id = ctx?.id
  const [calling, setCalling] = useState(false)
  useEffect(() => {
    if (!id) return
    const p = readLayout(id)
    if (p.order.length || p.hidden.length) return
    setCalling(true)
    const timer = setTimeout(() => setCalling(false), CALL_MS)
    return () => {
      clearTimeout(timer)
      setCalling(false)
    }
  }, [id, path])
  useEffect(() => {
    if (!open) return
    const off = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menu.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', off)
    return () => {
      document.removeEventListener('pointerdown', off)
      document.removeEventListener('keydown', off)
    }
  }, [open])
  if (!ctx) return null
  const hidden = ctx.blocks.filter((b) => ctx.prefs.hidden.includes(b.id))
  const custom = ctx.prefs.order.length > 0 || ctx.prefs.hidden.length > 0 || Boolean(ctx.prefs.compact)
  const what = t(ctx.label)
  const masked = nb(hidden.length, 'masqué')

  if (ctx.editing && inline) return null
  if (ctx.editing)
    return (
      <div className="lay-bar is-editing" role="toolbar" aria-label={t('Personnaliser la page')}>
        <span className="lay-bar-icon" aria-hidden="true">
          <Icon name="i-layout" size={18} />
        </span>
        <span className="lay-bar-text">
          <b>{t('Personnaliser {what}', { what })}</b>
          <span>
            {ctx.reorder ? (
              <>
                <Icon name="i-grip" size={12} /> {t('glisse pour déplacer,')} <Icon name="i-eye" size={12} /> {t('pour masquer.')}{' '}
              </>
            ) : (
              <>
                <Icon name="i-eye" size={12} /> {t('pour masquer, l’ordre de ces pages reste fixe.')}{' '}
              </>
            )}
            {t('Vaut pour {what}, sur cet appareil.', { what })}
          </span>
        </span>
        <span className="lay-bar-actions">
          {hidden.length ? <span className="lay-count">{masked}</span> : null}
          {ctx.compactable ? (
            <button
              type="button"
              className={`lay-btn lay-btn--compact${ctx.prefs.compact ? ' is-on' : ''}`}
              onClick={() => ctx.setCompact(!ctx.prefs.compact)}
              aria-pressed={Boolean(ctx.prefs.compact)}
              title={t('L’en-tête devient une carte comme les autres, et tous les blocs se resserrent')}
            >
              <Icon name="i-grid" size={14} /> {t('Ultra compact')}
            </button>
          ) : null}
          <button type="button" className="lay-btn" onClick={ctx.reset} disabled={!custom} title={t('Revenir à la disposition d’origine')}>
            <Icon name="i-undo" size={14} /> {t('Réinitialiser')}
          </button>
          <button type="button" className="lay-btn lay-btn--done" onClick={() => ctx.setEditing(false)}>
            <Icon name="i-check" size={14} /> {t('Terminé')}
          </button>
        </span>
      </div>
    )

  return (
    <div className={`lay-bar${inline ? ' lay-bar--inline' : ''}`}>
      {hidden.length ? (
        <div className="lay-hidden" ref={menu}>
          <button type="button" className="lay-btn lay-btn--hidden" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon name="i-eye-off" size={14} />
            {masked}
            <Icon name="i-chevron" size={12} />
          </button>
          {open ? (
            <div className="lay-menu" role="menu">
              <p>{t('Masqués sur {what}', { what })}</p>
              <ul>
                {hidden.map((b) => (
                  <li key={b.id}>
                    <span>{t(b.label)}</span>
                    <button type="button" role="menuitem" onClick={() => ctx.toggle(b.id)}>
                      <Icon name="i-eye" size={13} /> {t('Afficher')}
                    </button>
                  </li>
                ))}
              </ul>
              {hidden.length > 1 ? (
                <button
                  type="button"
                  className="lay-menu-all"
                  onClick={() => {
                    ctx.showAll()
                    setOpen(false)
                  }}
                >
                  {t('Tout afficher')}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
      <button
        type="button"
        className={`lay-btn${calling ? ' is-calling' : ''}`}
        onClick={() => {
          setCalling(false)
          ctx.setEditing(true)
        }}
        title={t('Déplacer et masquer les blocs de {what}', { what })}
      >
        <Icon name="i-layout" size={14} /> {t('Personnaliser')}
      </button>
    </div>
  )
}
