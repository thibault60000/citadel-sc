import { createContext } from 'react'
import type { LayoutPrefs } from '@/lib/layout'

export interface BlockInfo {
  id: string
  label: string
  zone: string
  pinned: boolean
}

export interface Ctx {
  id: string
  label: string
  reorder: boolean
  // « ultra compact » look available (CSS under .lay-compact-<id>)
  compactable: boolean
  setCompact: (on: boolean) => void
  editing: boolean
  prefs: LayoutPrefs
  blocks: BlockInfo[]
  setEditing: (on: boolean) => void
  toggle: (id: string) => void
  showAll: () => void
  reset: () => void
  move: (id: string, delta: number) => void
  // delta is -1 (up) or 1 (down)
  can: (id: string, delta: number) => boolean
  drag: (e: React.PointerEvent, id: string) => void
  // a block came or went, rescan the page
  bump: () => void
}

export const LayoutCtx = createContext<Ctx | null>(null)
export const EMPTY: LayoutPrefs = { order: [], hidden: [] }

// in page source order
export function scan(root: HTMLElement | null): BlockInfo[] {
  if (!root) return []
  return [...root.querySelectorAll<HTMLElement>('[data-block]')].map((el) => ({
    id: el.dataset.block!,
    label: el.dataset.label ?? el.dataset.block!,
    zone: el.closest<HTMLElement>('[data-zone]')?.dataset.zone ?? '',
    pinned: el.dataset.pinned === '1',
  }))
}

export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
