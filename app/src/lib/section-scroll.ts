// anchor links (/ships/carrack#hold, /guides/pledges#ccu) open the page at its top, then glide to the section,
// which lights up on arrival (components/section-scroll.tsx). The browser would jump at once, so SECTION_BOOT, run
// before the first paint, moves the anchor out of the URL for the component, which puts it back on arrival. Anchors
// the site reads itself stay put (a ship's 3D view or plan, a module on the modules page, a mining calculator tab,
// anything carrying a value like #split=…)
export const SECTION_KEY = '__lcSection'

export const SECTION_BOOT = `try{(function(){var h=location.hash.slice(1);if(!h)return;var p=location.pathname.replace(/^\\/(en|de|es|it)(?=\\/|$)/,'');if(/[=:]/.test(h)||/^modules-/.test(h)||p==='/mining/calculator'||(/^\\/ships\\/[^\\/]+$/.test(p)&&/^(3d-view|vue-3d|plan)$/.test(h)))return;window.${SECTION_KEY}=h;history.replaceState(history.state,'',location.pathname+location.search)})()}catch(e){}`

// same length as the CSS animation
export const LANDING_MS = 1900

// ms, from a short hop to a whole page
export const glideMs = (distance: number) => Math.round(Math.min(1150, Math.max(480, 360 + distance * 0.2)))

// slow start, fast middle, long soft stop
export const easeInOutQuart = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2)
