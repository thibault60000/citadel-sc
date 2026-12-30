'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import { arrange, nextSpot } from '@/lib/dashboard/layout'
import { DASH_MAX, newKey, saveDash, startCols, type DashBlock } from '@/lib/dashboard/model'
import { DASH_KINDS, dashKind, dashModule } from '@/lib/dashboard/kinds'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { boardKey, DashBuilder, type OnBoard, type Pick } from './builder'
import { DashGrid, type BoardBlock } from './grid'
import { HomeChoice } from './home-choice'
import '@/styles/dashboard.css'
import '@/styles/dash-grid.css'

// moving, resizing and removing happen here at once (the cookie follows); adding asks the server to draw the block

// a quick start: the blocks most players want first, already laid out
const STARTER: Pick[] = [
  { kind: 'events', w: 'full', cols: 8 },
  { kind: 'servers', w: 'half', cols: 4 },
  { kind: 'wikelo-mine', w: 'half', cols: 6 },
  { kind: 'fleet', w: 'half', cols: 6 },
]

// one-click blocks that need no subject, shown when the board is empty
const IDEAS = ['events', 'servers', 'wikelo-mine', 'refining', 'exec-hangar', 'fleet']

export function DashBoard({ blocks, home }: { blocks: BoardBlock[]; home: boolean }) {
  const t = useT()
  const router = useRouter()
  const [list, setList] = useState(blocks.map((x) => x.b))
  const [editing, setEditing] = useState(false)
  const [building, setBuilding] = useState(false)
  const [pending, start] = useTransition()
  useEffect(() => setList(blocks.map((x) => x.b)), [blocks])
  const drawn = useMemo(() => new Map(blocks.map((x) => [x.b.key, x])), [blocks])

  const save = useCallback(
    (next: DashBlock[], redraw = false) => {
      setList(next)
      saveDash(next)
      if (redraw) start(() => router.refresh())
    },
    [router],
  )
  // the blocks added since the page opened: lit up once drawn
  const [fresh, setFresh] = useState<string[]>([])
  const add = (p: Pick | Pick[]) => {
    let next = list
    const keys: string[] = []
    for (const x of (Array.isArray(p) ? p : [p]).slice(0, DASH_MAX - list.length)) {
      const w = x.cols ?? startCols(x.w)
      const key = newKey()
      keys.push(key)
      next = [...next, { key, kind: x.kind, ...(x.id ? { id: x.id } : {}), ...nextSpot(next, w), w, h: 0 }]
    }
    setFresh((f) => [...f, ...keys])
    save(next, true)
  }
  // from the builder: a second click on the same thing takes it off
  const toggle = (p: Pick) => {
    const k = boardKey(p.kind, p.id)
    if (list.some((b) => boardKey(b.kind, b.id) === k)) save(arrange(list.filter((b) => boardKey(b.kind, b.id) !== k)))
    else add(p)
  }
  const onBoard: OnBoard = new Map()
  for (const b of list) onBoard.set(boardKey(b.kind, b.id), (onBoard.get(boardKey(b.kind, b.id)) ?? 0) + 1)
  // on close, the board lights up the first block the builder brought
  const close = () => {
    setBuilding(false)
    const first = list.find((b) => fresh.includes(b.key))
    if (first) requestAnimationFrame(() => document.getElementById(`dash-${first.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }
  // the light goes after a few seconds
  useEffect(() => {
    if (!fresh.length || building || pending) return
    const timer = setTimeout(() => setFresh([]), 4000)
    return () => clearTimeout(timer)
  }, [fresh, building, pending])
  const remove = (key: string) => save(arrange(list.filter((b) => b.key !== key)))
  // compact or complete: the server draws the block again, which then takes the height of its new content
  const compact = (key: string, c: boolean) =>
    save(
      list.map((b) => (b.key === key ? { ...b, c: c || undefined, h: 0 } : b)),
      true,
    )

  return (
    <>
      <div className="dash-bar">
        <header className="dash-bar-title">
          <p className="eyebrow">{t('Mon espace')}</p>
          <h1 className="sr-only">{t('Mon tableau de bord')}</h1>
          {pending ? <span className="dash-pending muted">{t('mise à jour…')}</span> : null}
        </header>
        {list.length ? (
          <div className="dash-bar-actions">
            <button type="button" className={`btn btn--ghost${editing ? ' is-on' : ''}`} aria-pressed={editing} onClick={() => setEditing((e) => !e)}>
              <Icon name={editing ? 'i-check' : 'i-layout'} size={15} /> {editing ? t('Terminé') : t('Disposer')}
            </button>
            <button type="button" className="btn" onClick={() => setBuilding(true)} disabled={list.length >= DASH_MAX}>
              <Icon name="i-grid" size={15} /> {t('Ajouter un bloc')}
            </button>
          </div>
        ) : null}
      </div>

      {/* also on an empty board that is the start page, so it can be turned off from here */}
      {list.length || home ? <HomeChoice home={home} /> : null}
      {list.length ? (
        <>
          <DashGrid list={list} drawn={drawn} editing={editing} pending={pending} fresh={fresh} onChange={save} onRemove={remove} onCompact={compact} />
        </>
      ) : (
        <div className="panel dash-empty">
          <div className="dash-empty-head">
            <div className="dash-empty-art" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="dash-empty-text">
              <p className="eyebrow">{t('Ton espace perso')}</p>
              <h2>{t('Compose ton tableau de bord')}</h2>
              <p>
                {t(
                  'Rassemble sur une seule page ce que tu regardes à chaque session : événements, prix de tes minerais, tes chronos, ta flotte… Tu le disposes comme tu veux, et La Citadelle peut s’ouvrir dessus.',
                )}
              </p>
            </div>
          </div>
          <ol className="dash-steps">
            <li>
              <b>{t('Choisis tes blocs')}</b>
              <small>{t('{n} sortes de blocs, de tout le site', { n: DASH_KINDS.length })}</small>
            </li>
            <li>
              <b>{t('Dispose-les')}</b>
              <small>{t('Glisse et redimensionne sur une grille de 12 colonnes')}</small>
            </li>
            <li>
              <b>{t('Fais-en ta page de démarrage')}</b>
              <small>{t('Si tu veux : La Citadelle s’ouvre alors sur ton tableau')}</small>
            </li>
          </ol>
          <div className="dash-empty-cta">
            <button type="button" className="btn dash-empty-go" onClick={() => add(STARTER)}>
              <Icon name="i-grid" size={16} /> {t('Démarrer avec l’essentiel')}
            </button>
            <button type="button" className="btn btn--ghost dash-empty-go" onClick={() => setBuilding(true)}>
              <Icon name="i-search" size={16} /> {t('Choisir mes blocs')}
            </button>
          </div>
          <p className="dash-empty-lead">{t('Ou un clic sur une idée, et le bloc arrive :')}</p>
          <ul className="dash-ideas">
            {IDEAS.map((id) => {
              const k = dashKind(id)
              const m = k ? dashModule(k.module) : undefined
              if (!k) return null
              return (
                <li key={id}>
                  <button type="button" className="dash-idea" style={{ '--tone': `var(--${m?.tone ?? 'cyan'})` }} onClick={() => add({ kind: k.kind, w: k.w })}>
                    <span className="dash-idea-ico">
                      <Icon name={k.icon} size={20} />
                    </span>
                    <span className="dash-idea-txt">
                      <b>{t(k.label)}</b>
                      <small>{t(k.hint)}</small>
                    </span>
                    <span className="dash-idea-add" aria-hidden="true">
                      +
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {building ? <DashBuilder onToggle={toggle} onClose={close} count={list.length} onBoard={onBoard} /> : null}
    </>
  )
}
