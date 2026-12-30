// « Étendue » is the default; « Standard » is kept in this browser and set on <html data-wide="off"> before the first
// paint (WIDE_BOOT, inline in the layout). Each <WidePage /> spreads out its own way (src/styles/wide.css).
// The docked pages panel (lib/nav-dock.ts) takes 264px: between 1600 and 1880px wide the page no longer has the room
// the extended display was drawn for, so it reads as standard while the panel is open
import { track } from './analytics/client'

const WIDE_KEY = 'lc-wide'
// the folded pages panel, set on <html data-nav="off"> by the same boot script
export const NAV_KEY = 'lc-nav'
// must match the media query of src/styles/wide.css
export const WIDE_MEDIA = '(min-width: 1600px)'
export const TIGHT_MEDIA = '(min-width: 1600px) and (max-width: 1879px)'
// fired on window when the width changes, for the on-screen switches
export const WIDE_EVENT = 'lc-wide-change'
export const WIDE_BOOT = `(function(){var d=document.documentElement.dataset,w,n;try{w=localStorage.getItem('${WIDE_KEY}')==='off';n=localStorage.getItem('${NAV_KEY}')==='off'}catch(e){}if(n)d.nav='off';if(w||(!n&&window.matchMedia('${TIGHT_MEDIA}').matches))d.wide='off'})()`

// the visitor's choice
export function wideChoice(): boolean {
  try {
    return localStorage.getItem(WIDE_KEY) !== 'off'
  } catch {
    return true
  }
}

// what the page shows now
export function readWide(): boolean {
  return typeof document === 'undefined' || document.documentElement.dataset.wide !== 'off'
}

export function applyWide(choice = wideChoice()) {
  const data = document.documentElement.dataset
  const wide = choice && (data.nav === 'off' || !window.matchMedia(TIGHT_MEDIA).matches)
  if (wide) delete data.wide
  else data.wide = 'off'
  window.dispatchEvent(new Event(WIDE_EVENT))
}

export function writeWide(wide: boolean) {
  try {
    if (wide) localStorage.removeItem(WIDE_KEY)
    else localStorage.setItem(WIDE_KEY, 'off')
  } catch {
    // private mode: the choice lasts for the visit
  }
  applyWide(wide)
  track('page_width_changed', { wide })
}
