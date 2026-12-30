// listings read their filters from the address, so each request renders on the server. Unfiltered they are the same
// for everyone, so a prerendered twin under /static (src/app/static) answers them from the cdn. The proxy
// (src/proxy.ts) sends the bare address there; the twin is never linked nor reachable directly
export const STATIC_LISTS = new Set([
  '/ships',
  '/trade',
  '/routes',
  '/wikelo',
  '/gear',
  '/weapons',
  '/components',
  '/crafting',
  '/minerals',
  '/mining/gear',
  '/contracts',
])
export const STATIC_PREFIX = '/static'

// listings with the lines view (all but the parts list). The proxy reads the cookie to send « lignes » visitors
// straight to ?view=table, so the cards never flash first
export const VIEW_LISTS = new Set([...STATIC_LISTS].filter((p) => p !== '/components'))
export const VIEW_COOKIE = 'lc-vue'
// « lignes » was the value before the addresses went English
export const TABLE_CHOICE = new Set(['table', 'lignes'])
// also offer compact tiles, remembered by their own cookie
export const COMPACT_LISTS = new Set(['/trade', '/minerals'])
export const COMPACT_COOKIE = 'lc-vue-c'
// also a 3D view; the cookie holds « compact » or « 3d », whichever was chosen last
export const THREE_LISTS = new Set(['/minerals'])

// pages rendered from the address alone (filters, a query, a shared link) are the same for everybody and only change
// with a deploy, which empties the cdn. So the cdn keeps each variant a day, and a week more while it renews it
export const CDN_PAGES = new Set([...STATIC_LISTS, '/compare', '/search', '/fleet/share'])
export const CDN_CACHE = 'public, s-maxage=86400, stale-while-revalidate=604800'
