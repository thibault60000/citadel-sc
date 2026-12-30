// the pages panel beside the rail (components/nav/): docked on a large screen unless folded, over the page below that.
// The choice is kept in this browser and set on <html data-nav="off"> before the first paint (WIDE_BOOT, lib/wide.ts)
import { track } from './analytics/client'
import { applyWide, NAV_KEY } from './wide'

// must match src/styles/side-nav.css
export const DOCK_MEDIA = '(min-width: 1440px)'
export const PHONE_MEDIA = '(max-width: 860px)'
const NAV_EVENT = 'lc-nav-change'

export const readDock = () => typeof document === 'undefined' || document.documentElement.dataset.nav !== 'off'

// `by`: the fold button (or M), or a page picked in the panel
export function writeDock(open: boolean, by: 'button' | 'page' = 'button') {
  if (open === readDock()) return
  if (open) delete document.documentElement.dataset.nav
  else document.documentElement.dataset.nav = 'off'
  try {
    if (open) localStorage.removeItem(NAV_KEY)
    else localStorage.setItem(NAV_KEY, 'off')
  } catch {
    // private mode: the choice lasts for the visit
  }
  // the extended display needs the room the panel takes
  applyWide()
  window.dispatchEvent(new Event(NAV_EVENT))
  track('nav_panel_toggled', { open, by })
}

export const onDock = (cb: () => void) => {
  window.addEventListener(NAV_EVENT, cb)
  return () => window.removeEventListener(NAV_EVENT, cb)
}
