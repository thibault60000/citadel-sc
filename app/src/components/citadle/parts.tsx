'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { Pic } from '@/components/pic'
import { useT } from '@/i18n/client'
import { msg } from '@/i18n/runtime'
import { COLUMNS, searchShips, type Cell, type CitadleShip, type Column } from '@/lib/citadle/game'
import { career, num, shipSize } from '@/lib/ui'

// column names and values are in the player's language

const COLUMN_LABEL: Record<Column, string> = {
  maker: msg('Constructeur'),
  kind: msg('Type'),
  career: msg('Carrière'),
  role: msg('Rôle'),
  size: msg('Taille'),
  crew: msg('Équipage'),
  cargo: msg('Soute'),
  length: msg('Longueur'),
}
const KIND_LABEL: Record<CitadleShip['kind'], string> = { ship: msg('Vaisseau'), ground: msg('Terrestre'), gravlev: msg('Gravlev') }

export function useColumnValue() {
  const t = useT()
  return (col: Column, s: CitadleShip): string => {
    switch (col) {
      case 'maker':
        return s.maker === 'Constructeur inconnu' ? t(s.maker) : (s.maker ?? '?')
      case 'kind':
        return t(KIND_LABEL[s.kind])
      case 'career':
        return career(s.career) ?? '?'
      case 'role':
        return s.role ? t(s.role) : '?'
      case 'size':
        return shipSize(s.size) ?? '?'
      case 'crew':
        return s.crew == null ? '?' : num(s.crew)
      case 'cargo':
        // the comparison reads the exact hold: 1,5 and 2 SCU must not both show « 2 SCU »
        return s.cargo == null ? '?' : `${num(s.cargo, 1)} SCU`
      case 'length':
        return s.length == null ? '?' : `${num(Math.round(s.length))} m`
    }
  }
}

// a tile per column turns over one after the other when the guess is new
export function GuessRow({ ship, cells, fresh, won }: { ship: CitadleShip; cells: Cell[]; fresh: boolean; won: boolean }) {
  const t = useT()
  const value = useColumnValue()
  return (
    <li className={`ctd-row${fresh ? ' ctd-row--fresh' : ''}${won ? ' ctd-row--won' : ''}`}>
      <div className="ctd-row-ship">
        <span className="ctd-thumb">
          <Pic src={ship.image} alt="" icon="i-ship" width={88} />
        </span>
        <b>{ship.name}</b>
      </div>
      <ol className="ctd-tiles">
        {COLUMNS.map((col, i) => {
          const c = cells[i]
          const word = c.s === 'hit' ? t('Juste') : c.s === 'near' ? t('Proche') : t('Faux')
          const way = c.d === 'up' ? t('plus haut') : c.d === 'down' ? t('plus bas') : ''
          return (
            <li
              key={col}
              className={`ctd-tile ctd-tile--${c.s}`}
              style={{ '--i': i }}
              aria-label={`${t(COLUMN_LABEL[col])} : ${value(col, ship)}, ${word}${way ? `, ${way}` : ''}`}
            >
              <span className="ctd-tile-in">
                <small aria-hidden="true">{t(COLUMN_LABEL[col])}</small>
                <span className="ctd-tile-line" aria-hidden="true">
                  <span className="ctd-tile-value">{value(col, ship)}</span>
                  {c.d ? (
                    <span className="ctd-way">
                      <Icon name={c.d === 'up' ? 'i-arrow-up' : 'i-arrow-down'} size={13} />
                    </span>
                  ) : null}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </li>
  )
}

// type a few letters, pick the ship in the list (arrows and Enter too); « Fragment » reuses it for ships and FPS gear
interface Pickable {
  slug: string
  name: string
  maker: string | null
  image: string | null
  alias?: string
  // the line under the name, when it is not the maker
  sub?: string
}
export function GuessInput<T extends Pickable>({
  ships,
  skip,
  busy,
  onPick,
  icon = 'i-ship',
  label,
  placeholder,
  none,
  thumbs = true,
}: {
  ships: T[]
  skip: Set<string>
  busy: boolean
  onPick: (s: T) => void
  icon?: IconName
  label?: string
  placeholder?: string
  none?: string
  // Fragment hides them: a thumbnail would show the very picture to find
  thumbs?: boolean
}) {
  const t = useT()
  const id = useId()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useMemo(() => searchShips(ships, q, skip, 8), [ships, q, skip])
  useEffect(() => setActive(0), [q])
  useEffect(() => {
    if (!busy) input.current?.focus({ preventScroll: true })
  }, [busy])
  const pick = (s: T | undefined) => {
    if (!s || busy) return
    onPick(s)
    setQ('')
    setOpen(false)
  }
  const shown = open && list.length > 0
  return (
    <div className="ctd-guess">
      <div className="ctd-field">
        <Icon name="i-search" size={18} />
        <input
          ref={input}
          role="combobox"
          aria-expanded={shown}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={shown ? `${id}-${active}` : undefined}
          aria-label={label ?? t('Propose un vaisseau ou un véhicule')}
          placeholder={placeholder ?? t('Tape le nom d’un vaisseau ou d’un véhicule…')}
          value={q}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => (setQ(e.target.value), setOpen(true))}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setOpen(true)
              setActive((a) => Math.min(a + 1, list.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              pick(list[active])
            } else if (e.key === 'Escape') setOpen(false)
          }}
        />
        <button type="button" className="ctd-go" disabled={busy || !list.length} onClick={() => pick(list[active])}>
          {busy ? <span className="ctd-spin" aria-hidden="true" /> : <Icon name="i-target" size={16} />}
          <span>{t('Lancer')}</span>
        </button>
      </div>
      {shown ? (
        <ul id={`${id}-list`} role="listbox" className="ctd-options">
          {list.map((s, i) => (
            <li
              key={s.slug}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'is-active' : undefined}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => (e.preventDefault(), pick(s))}
            >
              {thumbs ? (
                <span className="ctd-thumb ctd-thumb--sm">
                  <Pic src={s.image} alt="" icon={icon} width={64} />
                </span>
              ) : null}
              <span className="ctd-option-name">
                <b>{s.name}</b>
                <small>{s.sub ?? s.maker}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : open && q.trim() && !list.length ? (
        <p className="ctd-options ctd-options--none">{none ?? t('Aucun vaisseau ne porte ce nom (ou tu l’as déjà proposé).')}</p>
      ) : null}
    </div>
  )
}

export function Legend() {
  const t = useT()
  return (
    <ul className="ctd-legend">
      <li>
        <i className="ctd-dot ctd-dot--hit" /> {t('Juste')}
      </li>
      <li>
        <i className="ctd-dot ctd-dot--near" /> {t('Proche')}
      </li>
      <li>
        <i className="ctd-dot ctd-dot--miss" /> {t('Faux')}
      </li>
      <li>
        <Icon name="i-arrow-up" size={13} /> {t('la réponse est plus grande')}
      </li>
      <li>
        <Icon name="i-arrow-down" size={13} /> {t('plus petite')}
      </li>
    </ul>
  )
}

// hh:mm:ss until the next ship
export function Countdown({ ms }: { ms: number }) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <span className="ctd-count">
      {pad(Math.floor(s / 3600))}:{pad(Math.floor((s % 3600) / 60))}:{pad(s % 60)}
    </span>
  )
}
