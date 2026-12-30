'use client'

import { useEffect } from 'react'

// on a phone the floating buttons (comparator, cart, bug report) step aside while scrolling down, back on the first
// move up; <html data-scroll="down"> lets the CSS hide them (narrow screens only)
export function ScrollHide() {
  useEffect(() => {
    const root = document.documentElement
    let last = -1
    let frame = 0
    const read = () => {
      frame = 0
      const y = window.scrollY
      if (last < 0) last = y
      const d = y - last
      // near the top, or a small move up: back; a move down past the first screenful: away
      if (y < 60 || d < -4) delete root.dataset.scroll
      else if (d > 4) root.dataset.scroll = 'down'
      if (Math.abs(d) > 4) last = y
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
      delete root.dataset.scroll
    }
  }, [])
  return null
}
