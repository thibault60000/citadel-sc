'use client'
// picks a game thing (ship, gear, place, ore, blueprint, event…) with the site search and keeps its kind, name,
// page and picture. A combobox; unknown text can be kept as plain text where the form allows it
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useLang, useT } from '@/i18n/client'
import { CATS, KIND, type CatId, type Entry } from '@/lib/search/match'
import { sized } from '@/lib/images/key'
import type { GameLink } from '@/lib/orgs/model'
import { Icon } from '@/components/icon'
import { helpId } from './form-kit'

// folding one character at a time keeps the name's positions, so the match can be marked in it
const foldChar = (c: string) => c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase() || c
const fold = (s: string) => [...s].map(foldChar).join('')

function Marked({ text, q }: { text: string; q: string }) {
  const chars = [...text]
  const at = fold(text).indexOf(fold(q.trim()))
  if (!q.trim() || at < 0 || fold(text).length !== chars.length) return <>{text}</>
  const end = at + [...q.trim()].length
  return (
    <>
      {chars.slice(0, at).join('')}
      <mark>{chars.slice(at, end).join('')}</mark>
      {chars.slice(end).join('')}
    </>
  )
}

export function GameLinkPicker({
  value,
  onChange,
  label,
  placeholder,
  only,
  hint,
  optional,
  freeText,
}: {
  value: GameLink | null
  onChange: (l: GameLink | null) => void
  label: ReactNode
  placeholder?: string
  // search categories to look in (all by default)
  only?: CatId
  hint?: ReactNode
  optional?: boolean
  // text found nowhere, kept as is: the line offered and what it does
  freeText?: { label: (q: string) => string; onUse: (q: string) => void }
}) {
  const t = useT()
  const lang = useLang()
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Entry[]>([])
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const query = q.trim()

  useEffect(() => {
    if (query.length < 2) {
      setHits([])
      setState('idle')
      return
    }
    // only the answer to the current text counts; an older, slower one is dropped
    const ctl = new AbortController()
    setState('loading')
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/${lang}/search?q=${encodeURIComponent(query)}${only ? `&t=${only}` : ''}`, { signal: ctl.signal })
        const out = (await res.json()) as { hits: { e: Entry }[] }
        setHits(out.hits.map((h) => h.e).slice(0, 12))
        setActive(0)
        setState('done')
      } catch {
        if (!ctl.signal.aborted) setState('error')
      }
    }, 160)
    return () => {
      clearTimeout(timer)
      ctl.abort()
    }
  }, [query, lang, only])

  const take = (e: Entry) => {
    onChange({ k: e[0], t: e[1], h: e[3], i: e[4] })
    setQ('')
    setHits([])
    setOpen(false)
  }
  const keepText = () => {
    if (!freeText || !query) return
    freeText.onUse(query)
    setQ('')
    setOpen(false)
  }
  const rows = hits.length + (freeText && query.length >= 2 && state === 'done' ? 1 : 0)

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      if (!rows) return
      setActive((a) => (e.key === 'ArrowDown' ? (a + 1) % rows : (a - 1 + rows) % rows))
    } else if (e.key === 'Enter') {
      // Enter takes the line under the cursor; it never sends the form from here
      if (open && (hits.length || freeText)) e.preventDefault()
      // the lines shown answer an older search, wait for the new ones
      if (!open || state === 'loading') return
      if (active >= 0 && active < hits.length) take(hits[active])
      else if (active === hits.length) keepText()
    } else if (e.key === 'Escape') {
      if (open) e.preventDefault()
      setOpen(false)
    }
  }

  if (value)
    return (
      <div className="of">
        <div className="of-head">
          <span className="of-label">{label}</span>
        </div>
        <div className="org-picked">
          {value.i ? <img src={sized(value.i, 160)} alt="" /> : <span className="org-game-dot" aria-hidden="true" />}
          <span className="org-picked-text">
            <b>{value.t}</b>
            <small>
              {t(KIND[value.k]?.label ?? 'Page')} ·{' '}
              <a href={value.h} target="_blank" rel="noopener">
                {t('Voir la fiche')} <Icon name="i-external" size={11} />
              </a>
            </small>
          </span>
          <button
            type="button"
            className="org-text-btn"
            onClick={() => {
              onChange(null)
              setTimeout(() => input.current?.focus(), 0)
            }}
          >
            {t('Changer')}
          </button>
          <button type="button" className="org-icon-btn" onClick={() => onChange(null)} aria-label={t('Retirer {name}', { name: value.t })}>
            <Icon name="i-trash" size={16} />
          </button>
        </div>
        {hint ? <p className="of-hint">{hint}</p> : null}
      </div>
    )

  const listId = `${id}-list`
  const optId = (i: number) => `${id}-o${i}`
  const showList = open && query.length >= 2
  return (
    <div className="of org-picker">
      <div className="of-head">
        <label className="of-label" htmlFor={id}>
          {label}
        </label>
        {optional ? <span className="of-opt">{t('facultatif')}</span> : null}
      </div>
      <div className="org-picker-box">
        <Icon name="i-search" size={15} />
        <input
          ref={input}
          id={id}
          className="org-input"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKey}
          placeholder={placeholder ?? t('Vaisseau, objet, lieu, minerai, plan…')}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 && active < rows ? optId(active) : undefined}
          aria-describedby={hint ? helpId(id) : undefined}
        />
        {state === 'loading' ? <span className="org-picker-spin" aria-hidden="true" /> : null}
        {q ? (
          <button
            type="button"
            className="org-icon-btn org-picker-clear"
            aria-label={t('Effacer')}
            onClick={() => {
              setQ('')
              input.current?.focus()
            }}
          >
            ×
          </button>
        ) : null}
      </div>
      {showList ? (
        <ul className="org-picker-list" id={listId} role="listbox" aria-label={typeof label === 'string' ? label : undefined}>
          {hits.map((e, i) => {
            const cat = CATS.find((c) => c.id === KIND[e[0]].cat)
            return (
              <li
                key={`${e[0]}${e[3]}`}
                id={optId(i)}
                role="option"
                aria-selected={i === active}
                onMouseDown={(ev) => ev.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => take(e)}
              >
                {e[4] ? <img src={sized(e[4], 160)} alt="" loading="lazy" /> : <span className="org-game-dot" aria-hidden="true" />}
                <span>
                  <b>
                    <Marked text={e[1]} q={query} />
                  </b>
                  <small>
                    <span style={{ color: cat?.color }}>{t(KIND[e[0]].label)}</span>
                    {e[2] ? ` · ${e[2]}` : ''}
                  </small>
                </span>
              </li>
            )
          })}
          {state === 'loading' && !hits.length ? <li className="org-picker-note">{t('Recherche…')}</li> : null}
          {state === 'error' ? <li className="org-picker-note">{t('La recherche ne répond pas. Réessaie dans un instant.')}</li> : null}
          {state === 'done' && !hits.length ? <li className="org-picker-note">{t('Rien trouvé pour « {q} ».', { q: query })}</li> : null}
          {freeText && state === 'done' ? (
            <li
              id={optId(hits.length)}
              role="option"
              aria-selected={active === hits.length}
              className="org-picker-free"
              onMouseDown={(ev) => ev.preventDefault()}
              onMouseEnter={() => setActive(hits.length)}
              onClick={keepText}
            >
              <Icon name="i-news" size={16} />
              <span>{freeText.label(query)}</span>
            </li>
          ) : null}
        </ul>
      ) : open && q && query.length < 2 ? (
        <p className="of-hint">{t('Tape au moins 2 lettres.')}</p>
      ) : hint ? (
        <p className="of-hint" id={helpId(id)}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}
