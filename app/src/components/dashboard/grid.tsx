'use client'

import Link from '@/components/link'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as RKey, type PointerEvent as RPointer, type ReactNode } from 'react'
import { arrange, bottomOf, DASH_COLS, DASH_MAX_H, DASH_MIN_H, DASH_MIN_W, moveTo, resizeTo, spanOf, step } from '@/lib/dashboard/layout'
import { isWide, type DashBlock } from '@/lib/dashboard/model'
import { dashKind, dashModule } from '@/lib/dashboard/kinds'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'

export interface BoardBlock {
  b: DashBlock
  title: string
  href: string | null
  node: ReactNode
  // its thing left the game data (a renamed ore): kept in its place, with a word
  gone: boolean
}

// a row and the gap between blocks, in px: kept in phase with .dash-grid in dash-grid.css
const ROW = 14
const GAP = 18
const STEP = ROW + GAP
// under these widths of the board the grid gives way (dash-grid.css, @container dash): two columns, then one, each
// block as high as what it shows
const WIDE = 900
const NARROW = 600
type Mode = 'grid' | 'pairs' | 'stack'

type Handle = 'move' | 'e' | 's' | 'se'
interface Gesture {
  key: string
  handle: Handle
  // the board when the gesture began: the others are placed from it, not from where they glide to
  from: DashBlock[]
  lead: DashBlock
  node: HTMLElement
  // where it began, in page px, and the pointer now, in the window
  px: number
  py: number
  cx: number
  cy: number
  // the block's px size at the start, a column's step
  w0: number
  h0: number
  col: number
  live: boolean
  preview: DashBlock[]
}

const sig = (list: DashBlock[]) => list.map((b) => `${b.key}${b.x},${b.y},${b.w},${b.h}`).join('|')
const byPlace = (a: DashBlock, b: DashBlock) => a.y - b.y || a.x - b.x
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function DashGrid({
  list,
  drawn,
  editing,
  pending,
  fresh,
  onChange,
  onRemove,
  onCompact,
}: {
  list: DashBlock[]
  drawn: Map<string, BoardBlock>
  editing: boolean
  // the server is drawing blocks again: nothing is measured meanwhile
  pending: boolean
  fresh: string[]
  // `redraw`: a block crossed the wide line and shows more or less
  onChange: (next: DashBlock[], redraw: boolean) => void
  onRemove: (key: string) => void
  onCompact: (key: string, c: boolean) => void
}) {
  const t = useT()
  const grid = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<Mode | null>(null)
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const read = () => setMode(el.clientWidth >= WIDE ? 'grid' : el.clientWidth >= NARROW ? 'pairs' : 'stack')
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const arranging = editing && mode === 'grid'

  // the gesture lives in a ref (pointer moves do not render); what the board shows of it lives in state
  const gesture = useRef<Gesture | null>(null)
  const [active, setActive] = useState<{ key: string; handle: Handle; lead: DashBlock } | null>(null)
  const [preview, setPreview] = useState<DashBlock[] | null>(null)
  // what the keyboard just did, for screen readers
  const [said, setSaid] = useState('')
  const [focusKey, setFocusKey] = useState<string | null>(null)

  const nameOf = (b: DashBlock) => {
    const k = dashKind(b.kind)
    return drawn.get(b.key)?.title || (k ? t(k.label) : t('Bloc'))
  }
  const tell = (next: DashBlock[], key: string) => {
    const order = [...next].sort(byPlace)
    const b = order.find((x) => x.key === key)
    if (!b) return
    setSaid(
      t('{name} : {w} colonnes sur 12, à partir de la colonne {x}, bloc {n} sur {total}', {
        name: nameOf(b),
        w: b.w,
        x: b.x + 1,
        n: order.indexOf(b) + 1,
        total: order.length,
      }),
    )
  }
  const commit = (next: DashBlock[], key: string) => {
    const was = list.find((b) => b.key === key)
    const now = next.find((b) => b.key === key)
    if (sig(next) === sig(list)) return false
    onChange(next, Boolean(was && now && isWide(was) !== isWide(now)))
    return true
  }

  // pointer: a 5px nudge before a move starts, so a click stays a click; the page scrolls near the window's edges
  const track = () => {
    const g = gesture.current
    if (!g) return
    const dx = g.cx + window.scrollX - g.px
    const dy = g.cy + window.scrollY - g.py
    if (!g.live) {
      if (g.handle === 'move' && Math.hypot(dx, dy) < 5) return
      g.live = true
      setActive({ key: g.key, handle: g.handle, lead: g.lead })
    }
    let next: DashBlock[]
    if (g.handle === 'move') {
      g.node.style.transform = `translate(${dx}px, ${dy}px)`
      next = moveTo(g.from, g.key, g.lead.x + Math.round(dx / g.col), g.lead.y + Math.round(dy / STEP))
    } else {
      const wpx = clamp(g.w0 + (g.handle === 's' ? 0 : dx), DASH_MIN_W * g.col - GAP, (DASH_COLS - g.lead.x) * g.col - GAP)
      const hpx = clamp(g.h0 + (g.handle === 'e' ? 0 : dy), DASH_MIN_H * STEP - GAP, DASH_MAX_H * STEP - GAP)
      g.node.style.width = `${wpx}px`
      g.node.style.height = `${hpx}px`
      next = resizeTo(g.from, g.key, Math.round((wpx + GAP) / g.col), Math.round((hpx + GAP) / STEP))
    }
    if (sig(next) !== sig(g.preview)) {
      g.preview = next
      setPreview(next)
    }
  }
  const frame = useRef(0)
  const scroll = () => {
    const g = gesture.current
    if (!g) return
    if (g.live) {
      const edge = 72
      const by = g.cy < edge ? -(edge - g.cy) / 3 : g.cy > window.innerHeight - edge ? (g.cy - window.innerHeight + edge) / 3 : 0
      if (by) {
        window.scrollBy(0, by)
        track()
      }
    }
    frame.current = requestAnimationFrame(scroll)
  }
  const onMove = (e: PointerEvent) => {
    const g = gesture.current
    if (!g) return
    g.cx = e.clientX
    g.cy = e.clientY
    track()
  }
  const end = (keep: boolean) => {
    const g = gesture.current
    gesture.current = null
    cancelAnimationFrame(frame.current)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onCancel)
    window.removeEventListener('keydown', onEsc)
    document.documentElement.classList.remove('dash-dragging')
    if (!g?.live) return
    // the block glides from where it was let go to its place (the FLIP below starts from here)
    const r = g.node.getBoundingClientRect()
    seen.current.set(g.node.id, { x: r.left + window.scrollX, y: r.top + window.scrollY })
    g.node.style.transform = ''
    g.node.style.width = ''
    g.node.style.height = ''
    setActive(null)
    setPreview(null)
    if (keep) {
      commit(g.preview, g.key)
      tell(g.preview, g.key)
    }
  }
  const onUp = () => end(true)
  const onCancel = () => end(false)
  const onEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape') end(false)
  }
  useEffect(() => () => end(false), []) // eslint-disable-line react-hooks/exhaustive-deps -- on leaving only

  const down = (e: RPointer<HTMLElement>, b: DashBlock, handle: Handle) => {
    if (!arranging || e.button !== 0 || gesture.current) return
    const target = e.target as HTMLElement
    if (handle === 'move') {
      if (target.closest('button:not(.dash-grip), a, input, .dash-resize')) return
      // a finger drags by the title bar only, so the page still scrolls under it
      if (e.pointerType !== 'mouse' && !target.closest('.dash-head')) return
    }
    const node = document.getElementById(`dash-${b.key}`)
    const el = grid.current
    if (!node || !el) return
    e.preventDefault()
    e.stopPropagation()
    gesture.current = {
      key: b.key,
      handle,
      from: list,
      lead: b,
      node,
      px: e.clientX + window.scrollX,
      py: e.clientY + window.scrollY,
      cx: e.clientX,
      cy: e.clientY,
      w0: node.offsetWidth,
      h0: node.offsetHeight,
      col: (el.clientWidth + GAP) / DASH_COLS,
      live: false,
      preview: list,
    }
    document.documentElement.classList.add('dash-dragging')
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('keydown', onEsc)
    frame.current = requestAnimationFrame(scroll)
    if (handle !== 'move') track()
  }

  // back to the height of what it shows: measured again below
  const fit = (key: string) => onChange(arrange(list.map((x) => (x.key === key ? { ...x, h: 0 } : x))), false)

  // keyboard, on a block's grip: arrows move it, Shift + arrows resize it
  const onKey = (e: RKey, b: DashBlock) => {
    const sh = e.shiftKey
    const h = spanOf(b)
    const next =
      e.key === 'ArrowLeft'
        ? sh
          ? resizeTo(list, b.key, b.w - 1, h)
          : moveTo(list, b.key, b.x - 1, b.y)
        : e.key === 'ArrowRight'
          ? sh
            ? resizeTo(list, b.key, b.w + 1, h)
            : moveTo(list, b.key, b.x + 1, b.y)
          : e.key === 'ArrowUp'
            ? sh
              ? resizeTo(list, b.key, b.w, h - 1)
              : step(list, b.key, -1)
            : e.key === 'ArrowDown'
              ? sh
                ? resizeTo(list, b.key, b.w, h + 1)
                : step(list, b.key, 1)
              : null
    if (!next) return
    e.preventDefault()
    if (commit(next, b.key)) setFocusKey(b.key)
    tell(next, b.key)
  }
  // the block moved in the page's order: its grip keeps the focus
  useEffect(() => {
    if (!focusKey) return
    const grip = document.querySelector<HTMLElement>(`#dash-${focusKey} .dash-grip`)
    if (grip && document.activeElement !== grip) grip.focus()
    setFocusKey(null)
  }, [focusKey, list])

  // a block with no height yet (just added, made compact, or from before the grid) takes the height of what it shows
  useEffect(() => {
    if (pending || active || mode !== 'grid') return
    const todo = list.filter((b) => !b.h && drawn.has(b.key))
    if (!todo.length) return
    let off = false
    const measure = () => {
      if (off) return
      let next = list
      for (const b of todo) {
        const node = document.getElementById(`dash-${b.key}`)
        const body = node?.querySelector<HTMLElement>('.dash-body')
        const inner = body?.firstElementChild as HTMLElement | null | undefined
        if (!node || !body || !inner) continue
        const need = node.offsetHeight - body.clientHeight + inner.offsetHeight
        const h = clamp(Math.ceil((need + GAP) / STEP), DASH_MIN_H, DASH_MAX_H)
        next = next.map((x) => (x.key === b.key ? { ...x, h } : x))
      }
      if (next !== list) onChange(arrange(next), false)
    }
    // once the fonts are there: a title measured in the fallback one is a few pixels off, and the block would scroll
    const timer = setTimeout(() => void document.fonts.ready.then(measure), 150)
    return () => {
      off = true
      clearTimeout(timer)
    }
  }, [list, drawn, mode, pending, active, onChange])

  // every block that changed place glides from where it was (FLIP), unless the visitor asked for less motion; the
  // block in hand follows the pointer, and a change of screen width jumps
  const seen = useRef(new Map<string, { x: number; y: number }>())
  const lastMode = useRef(mode)
  useLayoutEffect(() => {
    const el = grid.current
    if (!el) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || lastMode.current !== mode
    lastMode.current = mode
    const next = new Map<string, { x: number; y: number }>()
    for (const node of el.querySelectorAll<HTMLElement>(':scope > .dash-block')) {
      // in the page's own coordinates: a scroll between two renders is no move
      const rect = node.getBoundingClientRect()
      const at = { x: rect.left + window.scrollX, y: rect.top + window.scrollY }
      next.set(node.id, at)
      const was = seen.current.get(node.id)
      if (calm || !was || node.id === `dash-${active?.key}`) continue
      const dx = was.x - at.x
      const dy = was.y - at.y
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.7,.2,1)' })
    }
    seen.current = next
  })

  const shown = preview ?? list
  const at = new Map(shown.map((b) => [b.key, b]))
  // the page's order follows the grid's (phones stack the blocks in it, Tab goes through them in it)
  const order = [...list].sort(byPlace)
  const ghost = active ? at.get(active.key) : undefined
  const rows = bottomOf(shown) + (arranging ? 8 : 0)
  const place = (b: DashBlock) => ({
    '--x': b.x + 1,
    '--y': b.y + 1,
    '--w': b.w,
    '--h': spanOf(b),
    // two columns on a tablet: a wide block keeps the whole width
    '--w2': isWide(b) ? 2 : 1,
  })

  return (
    <>
      {editing ? (
        <p className="dash-arrange-help" role="note">
          <Icon name={mode === 'grid' ? 'i-layout' : 'i-help'} size={15} />
          {mode === 'grid' ? (
            <span>
              {t('Glisse un bloc pour le déplacer, tire son bord ou son coin pour le redimensionner. Double-clic sur le coin : hauteur ajustée au contenu.')}{' '}
              <span className="muted">{t('Au clavier : flèches pour déplacer, Maj + flèches pour redimensionner.')}</span>
            </span>
          ) : (
            <span>
              {t(
                'Sur cet écran, les blocs s’empilent dans l’ordre de ta grille. Pour les déplacer et les redimensionner, ouvre ton tableau sur un écran plus large.',
              )}
            </span>
          )}
        </p>
      ) : null}
      <div ref={wrap} className="dash-wrap">
        <div
          ref={grid}
          className={`dash-grid${arranging ? ' is-arranging' : ''}${editing ? ' is-editing' : ''}${active ? ' is-dragging' : ''}`}
          style={{ '--rows': rows, '--row': `${ROW}px`, '--gap': `${GAP}px` }}
        >
          {order.map((b) => {
            const d = drawn.get(b.key)
            const k = dashKind(b.kind)
            const m = k ? dashModule(k.module) : undefined
            const lead = active?.key === b.key
            const box = lead ? active.lead : (at.get(b.key) ?? b)
            const title = d?.title || (k ? t(k.label) : '') || t('Bloc')
            return (
              <section
                key={b.key}
                id={`dash-${b.key}`}
                className={`panel dash-block${b.c ? ' is-compact' : ''}${fresh.includes(b.key) ? ' is-fresh' : ''}${lead ? ' is-lead' : ''}${b.h ? '' : ' is-auto'}`}
                style={{ '--tone': `var(--${m?.tone ?? 'cyan'})`, ...place(box) }}
                aria-label={title}
                onPointerDown={(e) => down(e, b, 'move')}
              >
                <header className="dash-head">
                  {arranging ? (
                    <button
                      type="button"
                      className="dash-grip"
                      onKeyDown={(e) => onKey(e, b)}
                      aria-label={t('Déplacer ou redimensionner {name} : flèches pour déplacer, Maj + flèches pour redimensionner', { name: title })}
                      title={t('Glisser pour déplacer')}
                    >
                      <Icon name="i-grip" size={14} />
                    </button>
                  ) : (
                    <span className="dash-ico">
                      <Icon name={k?.icon ?? 'i-hex'} size={19} />
                    </span>
                  )}
                  <h2>{title}</h2>
                  {editing ? (
                    <span className="dash-tools">
                      {arranging ? (
                        <span className="dash-cols" title={t('Largeur : {w} colonnes sur 12', { w: b.w })}>
                          {b.w}/12
                        </span>
                      ) : null}
                      <span className="dash-size" role="radiogroup" aria-label={t('Contenu du bloc')}>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={Boolean(b.c)}
                          className={b.c ? 'is-on' : ''}
                          onClick={() => !b.c && onCompact(b.key, true)}
                        >
                          {t('Compact')}
                        </button>
                        <button type="button" role="radio" aria-checked={!b.c} className={b.c ? '' : 'is-on'} onClick={() => b.c && onCompact(b.key, false)}>
                          {t('Complet')}
                        </button>
                      </span>
                      <button
                        type="button"
                        className="dash-del"
                        onClick={() => onRemove(b.key)}
                        aria-label={t('Retirer {name}', { name: title })}
                        title={t('Retirer')}
                      >
                        <Icon name="i-trash" size={14} />
                      </button>
                    </span>
                  ) : d?.href ? (
                    <Link href={d.href} className="dash-open" target={d.href.startsWith('http') ? '_blank' : undefined}>
                      <span>{t('Ouvrir')}</span> <Icon name="i-chevron" size={14} />
                    </Link>
                  ) : null}
                </header>
                <div className="dash-body">
                  <div className="dash-body-in">
                    {d?.gone ? (
                      <p className="muted">{t('Ce bloc ne trouve plus ce qu’il suivait (renommé ou retiré du jeu). Passe en « Disposer » pour le retirer.')}</p>
                    ) : d ? (
                      d.node
                    ) : (
                      <div className="dash-wait" aria-hidden="true" />
                    )}
                  </div>
                </div>
                {arranging ? (
                  <>
                    <span className="dash-resize dash-resize--e" aria-hidden="true" onPointerDown={(e) => down(e, b, 'e')} />
                    <span className="dash-resize dash-resize--s" aria-hidden="true" onPointerDown={(e) => down(e, b, 's')} onDoubleClick={() => fit(b.key)} />
                    <span
                      className="dash-resize dash-resize--se"
                      aria-hidden="true"
                      title={t('Tirer pour redimensionner · double-clic : hauteur ajustée au contenu')}
                      onPointerDown={(e) => down(e, b, 'se')}
                      onDoubleClick={() => fit(b.key)}
                    />
                  </>
                ) : null}
              </section>
            )
          })}
          {ghost ? <div className="dash-ghost" style={place(ghost)} aria-hidden="true" /> : null}
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {said}
      </p>
    </>
  )
}
