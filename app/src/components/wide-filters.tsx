'use client'

import { useEffect, useRef } from 'react'
import { WIDE_EVENT, WIDE_MEDIA, readWide } from '@/lib/wide'

// keeps <ListSplit> filter panels open while they have their own column (wide screen, extended display)
// at standard width they fold back as they were
export function WideFilters() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const side = ref.current?.closest('.lst-side')
    if (!side) return
    const mq = window.matchMedia(WIDE_MEDIA)
    const was = new WeakMap<HTMLDetailsElement, boolean>()
    const sync = () => {
      const on = mq.matches && readWide()
      side.querySelectorAll<HTMLDetailsElement>('details.sf-panel').forEach((d) => {
        if (on) {
          if (!was.has(d)) was.set(d, d.open)
          d.open = true
        } else if (was.has(d)) {
          d.open = was.get(d)!
          was.delete(d)
        }
      })
    }
    sync()
    mq.addEventListener('change', sync)
    window.addEventListener(WIDE_EVENT, sync)
    return () => {
      mq.removeEventListener('change', sync)
      window.removeEventListener(WIDE_EVENT, sync)
    }
  }, [])
  return <span ref={ref} hidden />
}
