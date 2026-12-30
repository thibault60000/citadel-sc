'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { LEGACY_ANCHORS } from '@/lib/legacy-urls'
import { LANDING_MS, SECTION_KEY, easeInOutQuart, glideMs } from '@/lib/section-scroll'

// the target of an address (#hold): a sheet block first (components/page-layout/), else any element with that id
// anchors from before the addresses went English (#soute) find their new name
function find(hash: string): HTMLElement | null {
  let id = hash.replace(/^#/, '')
  try {
    id = decodeURIComponent(id)
  } catch {
    // a broken escape: the raw text
  }
  if (!id) return null
  id = LEGACY_ANCHORS[id] ?? id
  const el = document.querySelector<HTMLElement>(`[data-block="${CSS.escape(id)}"]`) ?? document.getElementById(id)
  // a block the visitor hid, a folded part: nowhere to go
  return el && el.getClientRects().length ? el : null
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// landing spot under the sticky header, with some air (or its own scroll-margin-top)
function goal(el: HTMLElement) {
  const header = document.querySelector('.hdr')?.getBoundingClientRect().height ?? 0
  const margin = Math.max(parseFloat(getComputedStyle(el).scrollMarginTop) || 0, header + 18)
  const max = document.documentElement.scrollHeight - window.innerHeight
  return Math.max(0, Math.min(el.getBoundingClientRect().top + window.scrollY - margin, max))
}

// corner marks close in and a light sweeps across (styles/section-scroll.css)
function land(el: HTMLElement) {
  const still = getComputedStyle(el).position === 'static'
  el.classList.remove('sec-land')
  // the animation starts over when the same part is asked again
  void el.offsetWidth
  el.classList.add('sec-land')
  if (still) el.classList.add('sec-land--pos')
  window.setTimeout(() => el.classList.remove('sec-land', 'sec-land--pos'), LANDING_MS)
}

// the visitor's own wheel, finger or key stops the ride where it is
let stopRide = () => {}

// follows the target if the page still moves (pictures arriving), then lights it up
function glide(el: HTMLElement, done?: () => void) {
  stopRide()
  if (reduced()) {
    window.scrollTo({ top: goal(el), behavior: 'instant' })
    land(el)
    done?.()
    return
  }
  const from = window.scrollY
  const ms = glideMs(Math.abs(goal(el) - from))
  const start = performance.now()
  let frame = 0
  const stop = () => {
    cancelAnimationFrame(frame)
    for (const e of INTERRUPT) window.removeEventListener(e, stop)
    stopRide = () => {}
  }
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / ms)
    window.scrollTo({ top: from + (goal(el) - from) * easeInOutQuart(p), behavior: 'instant' })
    if (p < 1) frame = requestAnimationFrame(step)
    else {
      stop()
      land(el)
      done?.()
    }
  }
  for (const e of INTERRUPT) window.addEventListener(e, stop, { passive: true })
  stopRide = stop
  frame = requestAnimationFrame(step)
}
const INTERRUPT = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const

export function SectionScroll() {
  const path = usePathname()

  // on arrival with an anchor (set aside by the boot script in src/lib/section-scroll.ts, or from an in-site navigation)
  // the target may still be streaming in, so look for it a few seconds
  useEffect(() => {
    const w = window as unknown as Record<string, string | undefined>
    const kept = w[SECTION_KEY]
    delete w[SECTION_KEY]
    const hash = kept ?? window.location.hash.slice(1)
    if (!hash) return
    const back = () => {
      if (kept && !window.location.hash) history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}#${kept}`)
    }
    let tries = 0
    let timer = 0
    const look = () => {
      // in a background tab the ride waits for the visitor to come and watch
      if (document.visibilityState !== 'visible') {
        document.addEventListener('visibilitychange', look, { once: true })
        return
      }
      const el = find(hash)
      // let the page settle first (fonts, first pictures) so the glide lands where it aims
      if (el && (document.readyState === 'complete' || tries > 6)) glide(el, back)
      else if (tries++ < 40) timer = window.setTimeout(look, 90)
      else back()
    }
    timer = window.setTimeout(look, kept ? 160 : 60)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', look)
      back()
    }
  }, [path])

  // same-page links (a summary, « Voir la soute ») glide instead of jumping
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]')
      if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
      const url = new URL(a.href, window.location.href)
      if (!url.hash || url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search !== window.location.search) return
      const el = find(url.hash)
      if (!el) return
      e.preventDefault()
      if (url.hash !== window.location.hash) history.pushState(history.state, '', url.hash)
      glide(el)
    }
    // the address changed by hand, or by the back button between two parts
    const onHash = () => {
      const el = find(window.location.hash)
      if (el) glide(el)
    }
    document.addEventListener('click', onClick)
    window.addEventListener('hashchange', onHash)
    return () => {
      document.removeEventListener('click', onClick)
      window.removeEventListener('hashchange', onHash)
      stopRide()
    }
  }, [])

  return null
}
