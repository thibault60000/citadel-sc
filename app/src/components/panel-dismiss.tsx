'use client'

import { useEffect } from 'react'

// an open filter panel folds on an outside click or Escape, except one in its own column on a wide screen
// (<ListSplit>), whose button is hidden
export function PanelDismiss() {
  useEffect(() => {
    const close = (keep: Node | null) => {
      document.querySelectorAll<HTMLDetailsElement>('details.sf-panel[open]').forEach((d) => {
        const summary = d.querySelector('summary')
        if (summary && getComputedStyle(summary).display === 'none') return
        if (!keep || !d.contains(keep)) d.open = false
      })
    }
    const onDown = (e: PointerEvent) => close(e.target as Node | null)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(null)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])
  return null
}
