'use client'

import { useContext, useEffect, useState, type ReactNode } from 'react'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { LayoutCtx } from './context'

export function Block({
  id,
  label,
  pinned = false,
  children,
}: {
  id: string
  // name in edit mode and in the hidden blocks list
  label: string
  // stays where it is, the others move around it, it can still be hidden
  pinned?: boolean
  children: ReactNode
}) {
  const t = useT()
  const ctx = useContext(LayoutCtx)
  const bump = ctx?.bump
  useEffect(() => {
    bump?.()
    return () => bump?.()
  }, [bump, id])
  const editing = Boolean(ctx?.editing)
  const hidden = Boolean(ctx?.prefs.hidden.includes(id))
  const movable = Boolean(ctx?.reorder) && !pinned
  // computed while editing only, when the page is on screen
  const up = editing && movable && ctx ? ctx.can(id, -1) : false
  const down = editing && movable && ctx ? ctx.can(id, 1) : false
  return (
    <div className={`lay-block${hidden ? ' is-hidden' : ''}`} data-block={id} data-label={label} data-pinned={pinned ? '1' : undefined}>
      {editing && ctx ? (
        <div className="lay-block-bar">
          {movable && (up || down) ? (
            <button
              type="button"
              className="lay-grip"
              aria-label={t('Déplacer « {label} » (flèches haut et bas)', { label: t(label) })}
              title={t('Glisser pour déplacer')}
              onPointerDown={(e) => ctx.drag(e, id)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                  e.preventDefault()
                  ctx.move(id, e.key === 'ArrowUp' ? -1 : 1)
                }
              }}
            >
              <Icon name="i-grip" size={16} />
            </button>
          ) : (
            <span
              className="lay-grip is-off"
              title={pinned ? t('Ce bloc garde sa place') : movable ? t('Seul bloc de sa colonne') : t('L’ordre de ces pages est fixe')}
            >
              <Icon name="i-pin" size={13} />
            </span>
          )}
          <b className="lay-block-name">{t(label)}</b>
          {hidden ? <span className="lay-block-state">{t('Masqué')}</span> : null}
          {movable && (up || down) ? (
            <span className="lay-arrows">
              <button
                type="button"
                onClick={() => ctx.move(id, -1)}
                disabled={!up}
                aria-label={t('Monter « {label} »', { label: t(label) })}
                title={t('Monter')}
              >
                <Icon name="i-arrow-up" size={14} />
              </button>
              <button
                type="button"
                onClick={() => ctx.move(id, 1)}
                disabled={!down}
                aria-label={t('Descendre « {label} »', { label: t(label) })}
                title={t('Descendre')}
              >
                <Icon name="i-arrow-down" size={14} />
              </button>
            </span>
          ) : null}
          <button
            type="button"
            className={`lay-eye${hidden ? ' is-off' : ''}`}
            onClick={() => ctx.toggle(id)}
            aria-pressed={!hidden}
            aria-label={hidden ? t('Afficher « {label} »', { label: t(label) }) : t('Masquer « {label} »', { label: t(label) })}
            title={hidden ? t('Afficher') : t('Masquer')}
          >
            <Icon name={hidden ? 'i-eye-off' : 'i-eye'} size={15} />
            <span>{hidden ? t('Afficher') : t('Masquer')}</span>
          </button>
        </div>
      ) : null}
      {ctx && !editing ? <BlockLink id={id} label={label} /> : null}
      <div className="lay-body" inert={editing}>
        {children}
      </div>
    </div>
  )
}

// copies the block's address (/ships/carrack#hold); opening it glides down to the block
// (components/section-scroll.tsx also glides on click)
function BlockLink({ id, label }: { id: string; label: string }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <a
      className={`lay-anchor${copied ? ' is-copied' : ''}`}
      href={`#${id}`}
      aria-label={t('Copier le lien vers « {label} »', { label: t(label) })}
      title={copied ? t('Lien copié') : t('Copier le lien de ce bloc')}
      onClick={() => {
        const url = `${location.origin}${location.pathname}${location.search}#${id}`
        navigator.clipboard?.writeText(url).then(
          () => setCopied(true),
          () => {},
        )
      }}
    >
      <Icon name={copied ? 'i-check' : 'i-link'} size={12} />
      <span>{t('Lien copié')}</span>
    </a>
  )
}
