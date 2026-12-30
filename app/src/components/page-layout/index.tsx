'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { applyLayout, LAYOUT_EVENT, LAYOUT_KEY, mergeOrder, readLayout, writeLayout, type LayoutPrefs } from '@/lib/layout'
import { EMPTY, LayoutCtx, reduced, scan, type BlockInfo, type Ctx } from './context'
import '@/styles/page-layout.css'

export { Block } from './block'
export { LayoutBar } from './layout-bar'

// a sheet the visitor arranges: <PageLayout> around the page, <Zone> around blocks that trade places (a flex
// column), <Block> around each and <LayoutBar> for the « Personnaliser » button. The sheet header stays out;
// src/lib/layout.ts holds the arrangement and its CSS

export function PageLayout({
  id,
  label,
  reorder = true,
  compact = false,
  children,
}: {
  // one arrangement per kind of page (« ship », « ore »…)
  id: string
  // e.g. « les fiches vaisseau »
  label: string
  // false where order means something (a recipe, a path): blocks can be hidden, not moved
  reorder?: boolean
  // offers the « ultra compact » look
  compact?: boolean
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const [prefs, setPrefs] = useState<LayoutPrefs>(EMPTY)
  const [blocks, setBlocks] = useState<BlockInfo[]>([])
  const [editing, setEditingState] = useState(false)
  const pending = useRef(0)

  const bump = useCallback(() => {
    cancelAnimationFrame(pending.current)
    pending.current = requestAnimationFrame(() => setBlocks(scan(root.current)))
  }, [])

  // this browser's arrangement, refreshed when another tab or part of the page changes it
  useEffect(() => {
    const load = () => setPrefs(readLayout(id))
    load()
    const onEvent = (e: Event) => (e as CustomEvent<string>).detail === id && load()
    const onStorage = (e: StorageEvent) => {
      if (e.key !== LAYOUT_KEY + id) return
      const p = readLayout(id)
      applyLayout(id, p)
      setPrefs(p)
    }
    window.addEventListener(LAYOUT_EVENT, onEvent)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(LAYOUT_EVENT, onEvent)
      window.removeEventListener('storage', onStorage)
    }
  }, [id])

  // apply the saved arrangement's CSS (the boot script wrote it, a navigation may have dropped it)
  // and slot in blocks the arrangement does not know yet
  useEffect(() => {
    const p = readLayout(id)
    applyLayout(id, p)
    if (!p.order.length || !blocks.length) return
    const merged = mergeOrder(
      p.order,
      blocks.map((b) => b.id),
    )
    if (merged.length !== p.order.length) writeLayout(id, { ...p, order: merged })
  }, [id, blocks])

  const save = useCallback(
    (p: LayoutPrefs) => {
      writeLayout(id, p)
      setPrefs(p)
    },
    [id],
  )

  // order as drawn now
  const current = useCallback(
    () =>
      mergeOrder(
        prefs.order,
        scan(root.current).map((b) => b.id),
      ),
    [prefs.order],
  )

  // blocks that can trade places with this one: same zone, between the same pinned blocks
  const segment = useCallback(
    (blockId: string) => {
      const all = scan(root.current)
      const me = all.find((b) => b.id === blockId)
      if (!me) return []
      const order = current()
      const zone = all.filter((b) => b.zone === me.zone).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
      const at = zone.findIndex((b) => b.id === blockId)
      let from = at
      while (from > 0 && !zone[from - 1].pinned) from--
      let to = at
      while (to < zone.length - 1 && !zone[to + 1].pinned) to++
      return zone.slice(from, to + 1).map((b) => b.id)
    },
    [current],
  )

  const elOf = (blockId: string) => root.current?.querySelector<HTMLElement>(`[data-block="${CSS.escape(blockId)}"]`) ?? null

  // new order for a segment, blocks sliding to their new place
  const place = useCallback(
    (seg: string[], next: string[], measured?: () => void) => {
      const order = current()
      const slots = seg.map((x) => order.indexOf(x)).sort((a, b) => a - b)
      const out = [...order]
      slots.forEach((slot, i) => (out[slot] = next[i]))
      const els = seg.map(elOf).filter((x): x is HTMLElement => Boolean(x))
      const first = new Map(els.map((el) => [el, el.getBoundingClientRect()]))
      // a dragged block lets go of the pointer once its starting point is taken
      measured?.()
      save({ ...prefs, order: out })
      if (reduced()) return
      for (const el of els) {
        const a = first.get(el)!
        const b = el.getBoundingClientRect()
        const dx = a.left - b.left
        const dy = a.top - b.top
        if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.7,.3,1)' })
      }
    },
    [current, prefs, save],
  )

  const move = useCallback(
    (blockId: string, delta: number) => {
      const seg = segment(blockId)
      const at = seg.indexOf(blockId)
      const to = at + delta
      if (at < 0 || to < 0 || to >= seg.length) return
      const next = [...seg]
      next.splice(at, 1)
      next.splice(to, 0, blockId)
      place(seg, next)
      requestAnimationFrame(() => elOf(blockId)?.querySelector<HTMLElement>('.lay-grip')?.focus())
    },
    [segment, place],
  )

  // drag by the grip: the block follows the pointer, a line shows where it lands, the page scrolls at the edges
  const drag = useCallback(
    (e: React.PointerEvent, blockId: string) => {
      if (e.button !== 0) return
      const el = elOf(blockId)
      const seg = segment(blockId)
      if (!el || seg.length < 2) return
      e.preventDefault()
      const grip = e.currentTarget as HTMLElement
      grip.setPointerCapture(e.pointerId)
      const startY = e.clientY
      const startScroll = window.scrollY
      let y = e.clientY
      let target = seg.indexOf(blockId)
      let raf = 0
      const others = seg.filter((x) => x !== blockId).map((x) => [x, elOf(x)] as const)
      el.classList.add('is-dragging')
      root.current?.classList.add('is-dragging')

      const mark = () => {
        el.style.transform = `translateY(${y - startY + window.scrollY - startScroll}px)`
        // where it lands: after every block whose middle is above the pointer
        let i = 0
        for (const [, o] of others) if (o && o.getBoundingClientRect().top + o.offsetHeight / 2 < y) i++
        target = i
        others.forEach(([, o], k) => {
          if (!o) return
          const before = k === i && i !== seg.indexOf(blockId)
          const after = k === i - 1 && i === others.length && i !== seg.indexOf(blockId)
          o.dataset.drop = before ? 'before' : after ? 'after' : ''
        })
      }
      const scroll = () => {
        const edge = 80
        const v = y < edge ? -Math.ceil((edge - y) / 6) : y > window.innerHeight - edge ? Math.ceil((y - window.innerHeight + edge) / 6) : 0
        if (v) {
          window.scrollBy(0, v)
          mark()
        }
        raf = requestAnimationFrame(scroll)
      }
      raf = requestAnimationFrame(scroll)
      mark()

      const end = (drop: boolean) => {
        cancelAnimationFrame(raf)
        grip.removeEventListener('pointermove', onMove)
        grip.removeEventListener('pointerup', onUp)
        grip.removeEventListener('pointercancel', onCancel)
        window.removeEventListener('keydown', onKey)
        others.forEach(([, o]) => o && delete o.dataset.drop)
        root.current?.classList.remove('is-dragging')
        const from = seg.indexOf(blockId)
        const release = () => {
          el.style.transform = ''
          el.classList.remove('is-dragging')
        }
        if (drop && target !== from) {
          const next = seg.filter((x) => x !== blockId)
          next.splice(target, 0, blockId)
          // measured where it was dropped, so it slides from there to its place
          place(seg, next, release)
        } else if (!reduced() && el.style.transform) {
          // back where it came from
          const t = el.style.transform
          release()
          el.animate([{ transform: t }, { transform: 'none' }], { duration: 180, easing: 'ease-out' })
        } else release()
      }
      const onMove = (ev: PointerEvent) => {
        y = ev.clientY
        mark()
      }
      const onUp = () => end(true)
      const onCancel = () => end(false)
      const onKey = (ev: KeyboardEvent) => ev.key === 'Escape' && end(false)
      grip.addEventListener('pointermove', onMove)
      grip.addEventListener('pointerup', onUp)
      grip.addEventListener('pointercancel', onCancel)
      window.addEventListener('keydown', onKey)
    },
    [segment, place],
  )

  // edit mode folds or unfolds every block; the bar stays where it was on screen
  const setEditing = useCallback((on: boolean) => {
    // a page can draw a second bar in its header (<LayoutBar inline>); one of the two is hidden
    const bar = () => [...(root.current?.querySelectorAll<HTMLElement>('.lay-bar') ?? [])].find((el) => el.getClientRects().length)
    const from = bar()
    const before = from?.getBoundingClientRect().top
    setEditingState(on)
    requestAnimationFrame(() => {
      // from the header button the edit bar opens right under it, nothing to hold in place
      if (from?.classList.contains('lay-bar--inline')) return
      const after = bar()?.getBoundingClientRect().top
      if (before != null && after != null && Math.abs(after - before) > 1) window.scrollBy(0, after - before)
    })
  }, [])

  // the edit bar sticks right under the site header, whatever its height (one or two rows, the phone drawer)
  useEffect(() => {
    if (!editing) return
    const place = () => {
      const h = document.querySelector('.hdr')?.getBoundingClientRect().height ?? 64
      root.current?.style.setProperty('--lay-top', `${Math.round(h) + 8}px`)
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [editing])

  useEffect(() => {
    if (!editing) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !root.current?.classList.contains('is-dragging') && setEditing(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editing, setEditing])

  const value = useMemo<Ctx>(
    () => ({
      id,
      label,
      reorder,
      compactable: compact,
      setCompact: (on: boolean) => save({ ...prefs, compact: on || undefined }),
      editing,
      prefs,
      blocks,
      setEditing,
      toggle: (b) => save({ ...prefs, hidden: prefs.hidden.includes(b) ? prefs.hidden.filter((x) => x !== b) : [...prefs.hidden, b] }),
      showAll: () => save({ ...prefs, hidden: prefs.hidden.filter((x) => !blocks.some((b) => b.id === x)) }),
      reset: () => {
        const els = scan(root.current)
          .map((b) => elOf(b.id))
          .filter((x): x is HTMLElement => Boolean(x))
        const first = new Map(els.map((el) => [el, el.getBoundingClientRect()]))
        save(EMPTY)
        if (reduced()) return
        for (const el of els) {
          const a = first.get(el)!
          const b = el.getBoundingClientRect()
          if (a.top !== b.top) el.animate([{ transform: `translateY(${a.top - b.top}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' })
        }
      },
      move,
      can: (b, delta) => {
        const seg = segment(b)
        const at = seg.indexOf(b)
        return at >= 0 && at + delta >= 0 && at + delta < seg.length
      },
      drag,
      bump,
    }),
    [id, label, reorder, compact, editing, prefs, blocks, setEditing, save, move, segment, drag, bump],
  )

  return (
    <LayoutCtx.Provider value={value}>
      <div ref={root} className={`lay-root${editing ? ' is-editing' : ''}`} data-lay={id}>
        {children}
      </div>
    </LayoutCtx.Provider>
  )
}

// blocks that trade places among themselves: a flex column, or an existing one given by its class
export function Zone({ id, className = 'lay-zone', children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <div className={className} data-zone={id}>
      {children}
    </div>
  )
}
