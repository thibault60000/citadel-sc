'use client'

import { currentLang } from '@/i18n/runtime'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DASH_KINDS, DASH_MODULES, dashModule, PART_SEP, plainText, SHIP_PARTS, type DashEntity, type DashKind, type DashPart } from '@/lib/dashboard/kinds'
import type { DashWidth } from '@/lib/dashboard/model'
import { customTimers } from '@/lib/timers/custom'
import { useT } from '@/i18n/client'
import { nb } from '@/lib/ui'
import { Icon } from '../icon'
import { Pic } from '../pic'
import { Row } from './builder-row'
import { loadIndex, search } from './builder-search'

// browse module → block → subject, or type anything and the search finds the block and its subject at once
// (« prix or », « plan checkmate », « routes hull c », « événements »)

export interface Pick {
  kind: string
  id?: string
  // its starting width; `cols` sets it in columns instead (a ready-made layout)
  w: DashWidth
  cols?: number
}

// what the board already holds, for the builder to tick it: `kind|id` of each block
export type OnBoard = Map<string, number>
export const boardKey = (kind: string, id?: string) => `${kind}|${id ?? ''}`

export function DashBuilder({
  onToggle,
  onClose,
  count,
  onBoard,
}: {
  // adds the block, or takes it off when it is already there
  onToggle: (p: Pick) => void
  onClose: () => void
  count: number
  onBoard: OnBoard
}) {
  const t = useT()
  const [entities, setEntities] = useState<DashEntity[] | null>(null)
  const [q, setQ] = useState('')
  const [mod, setMod] = useState(DASH_MODULES[0].id)
  const [kind, setKind] = useState<DashKind | null>(null)
  const [sub, setSub] = useState('')
  // a ship picked: its parts to choose, one block each
  const [shipSel, setShipSel] = useState<DashEntity | null>(null)
  const [shipHas, setShipHas] = useState<string[] | null>(null)
  useEffect(() => {
    if (!shipSel) return
    let live = true
    setShipHas(null)
    fetch(`/api/${currentLang()}/dashboard/${shipSel.id}`)
      .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
      .catch(() => [] as string[])
      .then((ids) => live && setShipHas(ids))
    return () => {
      live = false
    }
  }, [shipSel])
  // what the last click did, said at the foot and on the row (its key, to replay the pop)
  const [said, setSaid] = useState<{ on: boolean; text: string; row: string; n: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const input = useRef<HTMLInputElement>(null)

  // the board draws again at each click: the latest close, without opening the window anew
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    // the player's own timers live in this browser: they join the server's list here
    loadIndex().then((list) =>
      setEntities([...customTimers.get().map((x) => ({ kind: 'timer', id: x.id, title: x.name, sub: x.where ?? t('Mon minuteur'), image: null })), ...list]),
    )
    input.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    document.addEventListener('keydown', esc)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = prev
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the window opens (`t` is a new function at every render)
  }, [])

  const hits = useMemo(() => (q.trim() && entities ? search(q, entities) : []), [q, entities])
  const pickList = useMemo(() => {
    if (!kind?.pick || !entities) return []
    const terms = plainText(sub).split(/\s+/).filter(Boolean)
    const first = terms.join(' ')
    // the names that start with what is typed first (« or » : Or before Savrilium)
    const rank = (e: DashEntity) => {
      const name = plainText(e.title)
      return !first ? 0 : name === first ? 0 : name.startsWith(first) ? 1 : new RegExp(`(^|[^a-z0-9])${terms[0].replace(/[^a-z0-9]/g, '')}`).test(name) ? 2 : 3
    }
    return entities
      .filter((e) => e.kind === kind.kind && terms.every((w) => plainText(`${e.title} ${e.alias ?? ''} ${e.sub}`).includes(w)))
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 60)
  }, [kind, sub, entities])

  const idOf = (e?: DashEntity, part?: DashPart) => (e && part ? `${e.id}${PART_SEP}${part.id}` : e?.id)
  const add = (k: DashKind, e?: DashEntity, part?: DashPart) => {
    const id = idOf(e, part)
    const on = !onBoard.has(boardKey(k.kind, id))
    onToggle({ kind: k.kind, id, w: part?.w ?? k.w })
    setSaid({
      on,
      text: part && e ? `${e.title} · ${t(part.label)}` : `${e ? `${e.title} · ` : ''}${t(k.label)}`,
      row: boardKey(k.kind, id),
      n: Date.now(),
    })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setSaid(null), 2600)
  }
  // a ship (no part yet): its parts are the next step
  const openShip = (k: DashKind, e: DashEntity) => {
    setQ('')
    setMod(k.module)
    setKind(k)
    setShipSel(e)
  }
  const shipCount = (e: DashEntity) => [...onBoard.keys()].filter((key) => key.startsWith(`ship|${e.id}${PART_SEP}`)).length
  // a block about many things (« Où miner un minerai »): how many of it sit on the board
  const kindCount = (k: DashKind) => [...onBoard].filter(([key]) => key.startsWith(`${k.kind}|`)).reduce((sum, [, n]) => sum + n, 0)
  const row = (k: DashKind, e: DashEntity | undefined, plain?: boolean, part?: DashPart) => {
    const key = boardKey(k.kind, idOf(e, part))
    const next = Boolean(k.parts && e && !part)
    return (
      <Row
        key={key}
        n={said?.row === key ? said.n : 0}
        k={k}
        e={e}
        part={part}
        on={!next && onBoard.has(key)}
        next={next ? shipCount(e!) : undefined}
        pop={said?.row === key}
        onClick={() => (next ? openShip(k, e!) : add(k, e, part))}
        plain={plain}
      />
    )
  }
  const m = dashModule(mod)!

  return (
    <div className="dsb" role="dialog" aria-modal="true" aria-label={t('Ajouter un bloc au tableau de bord')}>
      <div className="dsb-veil" onClick={onClose} aria-hidden="true" />
      <div className="dsb-panel">
        <header className="dsb-head">
          <div>
            <p className="eyebrow">{t('Construire')}</p>
            <h2>{t('Ajouter un bloc')}</h2>
          </div>
          <button type="button" className="dsb-x" onClick={onClose} aria-label={t('Fermer')}>
            ×
          </button>
        </header>
        <label className="dsb-search">
          <Icon name="i-search" size={16} />
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              const h = hits[0]
              if (e.key !== 'Enter' || !h) return
              if (h.kind.parts && h.entity && !h.part) openShip(h.kind, h.entity)
              else add(h.kind, h.entity, h.part)
            }}
            placeholder={t('« prix laranite », « plan checkmate », « routes hull c », « or »…')}
            aria-label={t('Chercher un bloc ou un sujet')}
          />
        </label>

        {q.trim() ? (
          <div className="dsb-results">
            {!entities ? <p className="muted dsb-note">{t('Chargement du catalogue…')}</p> : null}
            {entities && !hits.length ? (
              <p className="muted dsb-note">{t('Rien ne répond à « {q} ». Essaie un nom de minerai, de zone, de vaisseau…', { q: q.trim() })}</p>
            ) : null}
            <ul className="dsb-list">
              {hits.map((h) => (
                <li key={`${h.kind.kind}-${h.entity?.id ?? ''}-${h.part?.id ?? ''}`}>{row(h.kind, h.entity, false, h.part)}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="dsb-browse">
            <nav className="dsb-mods" aria-label={t('Modules')}>
              {DASH_MODULES.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  className={mod === x.id ? 'is-on' : ''}
                  style={{ '--tone': `var(--${x.tone})` }}
                  onClick={() => {
                    setMod(x.id)
                    setKind(null)
                    setShipSel(null)
                    setSub('')
                  }}
                >
                  <Icon name={x.icon} size={16} />
                  {t(x.label)}
                </button>
              ))}
            </nav>
            <div className="dsb-pane" style={{ '--tone': `var(--${m.tone})` }}>
              {kind?.parts && shipSel ? (
                <>
                  <button type="button" className="dsb-back" onClick={() => setShipSel(null)}>
                    ← {t(kind.label)}
                  </button>
                  <div className="dsb-ship">
                    <span className="dsb-row-pic">{shipSel.image ? <Pic src={shipSel.image} alt="" icon="i-ship" width={120} /> : null}</span>
                    <p className="dsb-step">
                      <b>{shipSel.title}</b> : {t('quelles parties de sa fiche ? Chacune devient un bloc.')}
                    </p>
                  </div>
                  <ul className="dsb-list">
                    {!shipHas ? <li className="muted dsb-note">{t('Lecture de la fiche…')}</li> : null}
                    {(shipHas ? SHIP_PARTS.filter((p) => shipHas.includes(p.id)) : []).map((p) => (
                      <li key={p.id}>{row(kind, shipSel, true, p)}</li>
                    ))}
                  </ul>
                </>
              ) : kind?.pick ? (
                <>
                  <button type="button" className="dsb-back" onClick={() => setKind(null)}>
                    ← {t(m.label)}
                  </button>
                  <p className="dsb-step">
                    <b>{t(kind.label)}</b> : {t(`choisis ${kind.pick.one === 'zone' || kind.pick.one === 'marchandise' ? 'la' : 'le'} ${kind.pick.one}`)}
                  </p>
                  <label className="dsb-search dsb-search--sub">
                    <Icon name="i-search" size={14} />
                    <input type="search" value={sub} autoFocus onChange={(e) => setSub(e.target.value)} placeholder={t(kind.pick.placeholder)} />
                  </label>
                  <ul className="dsb-list">
                    {pickList.map((e) => (
                      <li key={e.id}>{row(kind, e, true)}</li>
                    ))}
                    {entities && !pickList.length ? <li className="muted dsb-note">{t('Aucun résultat.')}</li> : null}
                  </ul>
                </>
              ) : (
                <ul className="dsb-kinds">
                  {DASH_KINDS.filter((k) => k.module === mod).map((k) => {
                    const n = kindCount(k)
                    const on = !k.pick && n > 0
                    return (
                      <li key={k.kind}>
                        <button
                          type="button"
                          className={`${on ? 'is-on' : ''}${said?.row === boardKey(k.kind) ? ' is-pop' : ''}`}
                          aria-pressed={k.pick ? undefined : on}
                          onClick={() => (k.pick ? (setKind(k), setShipSel(null), setSub('')) : add(k))}
                        >
                          <span className="dsb-kind-ico">
                            <Icon name={k.icon} size={18} />
                          </span>
                          <span className="dsb-kind-text">
                            <b>{t(k.label)}</b>
                            <small>{t(k.hint)}</small>
                          </span>
                          {k.pick && n ? <span className="dsb-kind-n">{t('{n} sur ton tableau', { n })}</span> : null}
                          <span className="dsb-kind-go">
                            {k.pick ? (
                              t(`Choisir ${k.pick.one === 'arme ou armure' ? '' : `${/^[aeiou]/.test(k.pick.one) ? 'l’' : 'le '}`}${k.pick.one} →`)
                            ) : on ? (
                              <span className="dsb-on">
                                <span className="dsb-on-yes">
                                  <Icon name="i-check" size={12} /> {t('Sur ton tableau')}
                                </span>
                                <span className="dsb-on-no">{t('Retirer')}</span>
                              </span>
                            ) : (
                              t('Ajouter')
                            )}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
        <footer className="dsb-foot">
          <span className="muted">{t('{blocks} sur ton tableau', { blocks: nb(count, 'bloc') })}</span>
          <span className={`dsb-said${said ? (said.on ? ' is-on' : ' is-off') : ''}`} role="status" key={said?.n}>
            {said ? (
              <>
                <Icon name={said.on ? 'i-check' : 'i-trash'} size={13} /> {said.on ? t('Ajouté') : t('Retiré')} : {said.text}
                {said.on ? <small> · {t('reclique pour le retirer')}</small> : null}
              </>
            ) : null}
          </span>
          <button type="button" className="btn" onClick={onClose}>
            {t('Voir mon tableau')}
          </button>
        </footer>
      </div>
    </div>
  )
}
