'use client'

import { useState, type DragEvent } from 'react'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { toneVar } from './page-row'
import { movePin, resetPins, shiftPin, togglePin, type PlacedApp } from './pins'

// the favourites' order: drag a row, or its arrows
export function FavOrder({ favs }: { favs: PlacedApp[] }) {
  const t = useT()
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const stop = () => {
    setDragging(null)
    setOver(null)
  }
  const drag = (href: string) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => {
      setDragging(href)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', href)
    },
    onDragOver: (e: DragEvent) => {
      if (!dragging || dragging === href) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      if (over !== href) setOver(href)
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      if (dragging) movePin(dragging, href)
      stop()
    },
    onDragEnd: stop,
  })
  return (
    <>
      <ul className="nv-fav-list">
        {favs.map((a, i) => {
          const name = t(a.label)
          return (
            <li
              key={a.href}
              className={`nv-fav${dragging === a.href ? ' is-drag' : ''}${over === a.href ? ' is-over' : ''}`}
              style={toneVar(a.sector.tone)}
              {...drag(a.href)}
            >
              <Icon name="i-grip" size={13} className="nv-grip" />
              <span>{name}</span>
              <button type="button" disabled={i === 0} onClick={() => shiftPin(a.href, -1)} aria-label={t('Monter {name}', { name })} title={t('Monter')}>
                <Icon name="i-arrow-up" size={14} />
              </button>
              <button
                type="button"
                disabled={i === favs.length - 1}
                onClick={() => shiftPin(a.href, 1)}
                aria-label={t('Descendre {name}', { name })}
                title={t('Descendre')}
              >
                <Icon name="i-arrow-down" size={14} />
              </button>
              <button type="button" onClick={() => togglePin(a.href)} aria-label={t('Retirer {name} des favoris', { name })} title={t('Retirer des favoris')}>
                ×
              </button>
            </li>
          )
        })}
      </ul>
      <button type="button" className="nv-reset" onClick={resetPins}>
        <Icon name="i-undo" size={14} />
        {t('Réinitialiser l’ordre')}
      </button>
    </>
  )
}
