'use client'

// the site's select: a button showing the choice that opens a list drawn like the language menu, with groups,
// notes, second lines and a search box once long. Replaces the native <select>, whose list cannot be styled
// or given pictures. Styles in styles/select.css
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '@/i18n/client'
import { Icon, type IconName } from './icon'
import '@/styles/select.css'

export type SelectTone = 'cyan' | 'amber' | 'violet' | 'green' | 'red'

export interface SelectOption<V extends string = string> {
  value: V
  label: string
  icon?: IconName
  tone?: SelectTone
  // short note on the right (a bonus, a size, « conseillée »)
  hint?: string
  // second line under the label
  desc?: string
  disabled?: boolean
  // heading the line sits under; a group's lines follow each other
  group?: string
}

interface SelectProps<V extends string> {
  value: V
  options: SelectOption<V>[]
  onChange: (value: V) => void
  // shown on the button while the value matches no line
  placeholder?: string
  'aria-label'?: string
  title?: string
  // md is a form field, sm a toolbar pill, chip a small chip tinted by the chosen line
  size?: 'md' | 'sm' | 'chip'
  // when the chosen line has no picture
  icon?: IconName
  // muted word before the choice (« Trier »)
  prefix?: string
  className?: string
  disabled?: boolean
  // by default once the list is long
  search?: boolean
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const GAP = 6
const EDGE = 8

// under the button, or above it when there is more room there
interface Place {
  left: number
  width: number
  top?: number
  bottom?: number
  maxHeight: number
}

export function Select<V extends string>({
  value,
  options,
  onChange,
  placeholder,
  title,
  size = 'md',
  icon,
  prefix,
  className,
  disabled,
  search,
  'aria-label': ariaLabel,
}: SelectProps<V>) {
  const t = useT()
  const id = useId()
  const btn = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const typed = useRef({ s: '', at: 0 })
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(-1)
  const [place, setPlace] = useState<Place | null>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)

  const found = options.find((o) => o.value === value)
  // an empty value shows the placeholder, muted, when there is one
  const current = found && !(found.value === '' && placeholder) ? found : undefined
  const searchable = search ?? options.length > 12
  const shown = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean)
    if (!words.length) return options
    return options.filter((o) => words.every((w) => fold(`${o.label} ${o.hint ?? ''} ${o.group ?? ''}`).includes(w)))
  }, [options, q])
  // a column for the pictures only when some line has one
  const lead = options.some((o) => o.icon || o.tone)

  const close = useCallback((focus = true) => {
    setOpen(false)
    setQ('')
    if (focus) btn.current?.focus()
  }, [])

  const show = () => {
    if (disabled) return
    const b = btn.current
    // inside a modal dialog the list goes in it, else the top layer would hide it
    setHost((b?.closest('dialog') as HTMLElement | null) ?? document.body)
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    )
    setOpen(true)
  }

  const pick = (o: SelectOption<V> | undefined) => {
    if (!o || o.disabled) return
    if (o.value !== value) onChange(o.value)
    close()
  }

  // placed on opening, then on every scroll and resize
  const measure = useCallback(() => {
    const b = btn.current
    if (!b || !host) return
    const r = b.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    // a dialog with a transform holds its fixed children: count from its corner
    const cs = host === document.body ? null : getComputedStyle(host)
    const held = cs && (cs.transform !== 'none' || cs.filter !== 'none' || cs.backdropFilter !== 'none')
    const o = held ? host.getBoundingClientRect() : { left: 0, top: 0 }
    const width = Math.min(Math.max(r.width, size === 'md' ? 0 : 260), vw - EDGE * 2)
    const left = Math.min(Math.max(r.left, EDGE), vw - width - EDGE) - o.left
    const below = vh - r.bottom - GAP - EDGE
    const above = r.top - GAP - EDGE
    const up = below < 220 && above > below
    const maxHeight = Math.min(360, up ? above : below)
    setPlace(up ? { left, width, bottom: vh - r.top + GAP + o.top, maxHeight } : { left, width, top: r.bottom + GAP - o.top, maxHeight })
  }, [host, size])

  useLayoutEffect(() => {
    if (!open) return
    measure()
    const onScroll = (e: Event) => {
      if (pop.current?.contains(e.target as Node)) return
      measure()
    }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', measure)
    }
  }, [open, measure])

  // close on a press outside
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => {
      const n = e.target as Node
      if (pop.current?.contains(n) || btn.current?.contains(n)) return
      close(false)
    }
    document.addEventListener('pointerdown', down, true)
    return () => document.removeEventListener('pointerdown', down, true)
  }, [open, close])

  // the focus goes in the list (or its search box, unless a phone keyboard would cover the list)
  useEffect(() => {
    if (!open || !place) return
    if (searchable && window.matchMedia('(pointer: fine)').matches) input.current?.focus()
    else list.current?.focus({ preventScroll: true })
  }, [open, place, searchable])

  // the active line stays in sight
  useEffect(() => {
    if (!open) return
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, place])

  // a new search starts on its first line
  useEffect(() => {
    setActive(shown.findIndex((o) => !o.disabled))
  }, [shown])

  const step = (from: number, by: number) => {
    if (!shown.length) return -1
    let i = from
    for (let n = 0; n < shown.length; n++) {
      i = Math.min(Math.max(i + by, 0), shown.length - 1)
      if (!shown[i].disabled) return i
      if ((by > 0 && i === shown.length - 1) || (by < 0 && i === 0)) break
    }
    return from
  }

  const onListKey = (e: KeyboardEvent) => {
    const k = e.key
    let next: number | null = null
    if (k === 'ArrowDown') next = step(active, 1)
    else if (k === 'ArrowUp') next = step(active, -1)
    else if (k === 'PageDown') next = step(Math.min(active + 7, shown.length - 2), 1)
    else if (k === 'PageUp') next = step(Math.max(active - 7, 1), -1)
    else if (k === 'Home' && !searchable) next = step(-1, 1)
    else if (k === 'End' && !searchable) next = step(shown.length, -1)
    else if (k === 'Enter' || (k === ' ' && !searchable)) {
      e.preventDefault()
      e.stopPropagation()
      pick(shown[active])
      return
    } else if (k === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
      return
    } else if (k === 'Tab') {
      close()
      return
    } else if (!searchable && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // typing a few letters jumps to the line that starts with them
      const now = Date.now()
      const s = now - typed.current.at < 600 ? typed.current.s + fold(k) : fold(k)
      typed.current = { s, at: now }
      const hit = shown.findIndex((o) => !o.disabled && fold(o.label).startsWith(s))
      if (hit >= 0) setActive(hit)
      return
    }
    if (next !== null) {
      e.preventDefault()
      e.stopPropagation()
      setActive(next)
    }
  }

  const onButtonKey = (e: KeyboardEvent) => {
    if (open) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      show()
    }
  }

  const lead1 = current?.icon ?? icon
  const tone = current?.tone
  const style: CSSProperties | undefined = place
    ? { left: place.left, width: place.width, top: place.top, bottom: place.bottom, maxHeight: place.maxHeight }
    : { visibility: 'hidden' }

  let lastGroup: string | undefined
  return (
    <>
      <button
        ref={btn}
        type="button"
        role="combobox"
        data-tone={tone}
        className={`sel sel--${size}${current ? '' : ' is-empty'}${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        onClick={() => (open ? close() : show())}
        onKeyDown={onButtonKey}
      >
        {lead1 ? <Icon name={lead1} size={size === 'md' ? 15 : 13} className="sel-lead" /> : tone ? <i className="sel-dot" aria-hidden="true" /> : null}
        <span className="sel-text">
          {prefix ? <span className="sel-prefix">{prefix}</span> : null}
          {current?.label ?? placeholder ?? ''}
        </span>
        <Icon name="i-chevron" size={size === 'md' ? 12 : 10} className="sel-chev" />
      </button>
      {open && host
        ? createPortal(
            // clicks in the list stay out of the components around the button (a card, a label)
            <div ref={pop} className={`sel-pop${place?.bottom !== undefined ? ' is-up' : ''}`} style={style} onClick={(e) => e.stopPropagation()}>
              {searchable ? (
                <label className="sel-search">
                  <Icon name="i-search" size={14} />
                  <input
                    ref={input}
                    type="search"
                    value={q}
                    placeholder={t('Rechercher…')}
                    aria-label={t('Rechercher dans la liste')}
                    aria-controls={`${id}-list`}
                    aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
                    autoComplete="off"
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={onListKey}
                  />
                </label>
              ) : null}
              <ul
                ref={list}
                id={`${id}-list`}
                className={`sel-list${lead ? '' : ' is-plain'}`}
                role="listbox"
                tabIndex={-1}
                aria-label={ariaLabel}
                aria-activedescendant={!searchable && active >= 0 ? `${id}-${active}` : undefined}
                onKeyDown={onListKey}
              >
                {shown.map((o, i) => {
                  const head = o.group !== lastGroup && o.group ? o.group : null
                  lastGroup = o.group
                  return (
                    <li key={`${o.value}-${i}`} role="presentation" className="sel-li">
                      {head ? (
                        <span className="sel-group" role="presentation">
                          {head}
                        </span>
                      ) : null}
                      <div
                        id={`${id}-${i}`}
                        data-i={i}
                        role="option"
                        aria-selected={o.value === value}
                        aria-disabled={o.disabled || undefined}
                        data-tone={o.tone}
                        className={`sel-opt${i === active ? ' is-active' : ''}${o.value === value ? ' is-on' : ''}${o.disabled ? ' is-off' : ''}`}
                        onPointerMove={() => !o.disabled && i !== active && setActive(i)}
                        onClick={() => pick(o)}
                      >
                        {lead ? (
                          <span className="sel-ico">
                            {o.icon ? <Icon name={o.icon} size={15} /> : o.tone ? <i className="sel-dot" aria-hidden="true" /> : null}
                          </span>
                        ) : null}
                        <span className="sel-label">
                          {o.label}
                          {o.desc ? <small>{o.desc}</small> : null}
                        </span>
                        {o.hint ? <span className="sel-hint">{o.hint}</span> : <span />}
                        <Icon name="i-check" size={13} className="sel-tick" />
                      </div>
                    </li>
                  )
                })}
                {!shown.length ? <li className="sel-none">{t('Aucun résultat')}</li> : null}
              </ul>
            </div>,
            host,
          )
        : null}
    </>
  )
}
