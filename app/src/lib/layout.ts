// visitors can move and hide the blocks under the header of a sheet (ship, part, ore…), one arrangement per kind of
// sheet, kept in this browser.
//
// It is plain CSS: `order` on the blocks of a zone (a flex column) and `display: none` on hidden ones, in a <style>
// per kind of page. LAYOUT_BOOT writes it before the first paint, so nothing jumps after load and React never
// re-mounts a block; its content (a 3D hold, a chart) keeps its state while it moves

export interface LayoutPrefs {
  // block ids, first to last; blocks missing here keep their place relative to the others
  order: string[]
  hidden: string[]
  // « ultra compact » turns the header into a card like the others and tightens every block. It is a class on
  // <html> (lay-compact-<page>) set by LAYOUT_BOOT before the first paint; the page's CSS does the rest
  compact?: boolean
}

export const LAYOUT_KEY = 'citadelle:layout:'
// sent on window when a page's arrangement changes, for the other parts of the page
export const LAYOUT_EVENT = 'citadelle-layout'

const clean = (s: string) => s.replace(/[^a-z0-9_-]/gi, '')

export function layoutCss(id: string, p: { order?: unknown; hidden?: unknown }): string {
  const root = `[data-lay="${clean(id)}"]`
  const list = (x: unknown) => (Array.isArray(x) ? x.map(String) : [])
  return (
    list(p.order)
      .map((b, i) => `${root} [data-block="${clean(b)}"]{order:${i + 1}}`)
      .join('') +
    list(p.hidden)
      .map((b) => `${root}:not(.is-editing) [data-block="${clean(b)}"]{display:none!important}`)
      .join('')
  )
}

// inline in <head>, writes every arrangement of this browser as CSS before the page is drawn. Hand-written ES5
// (a compiled function's source can carry compiler helpers); same CSS as layoutCss, a test keeps them equal
export const LAYOUT_BOOT = `try{(function(){var P='${LAYOUT_KEY}';function c(s){return String(s).replace(/[^a-z0-9_-]/gi,'')}function l(x){return Object.prototype.toString.call(x)==='[object Array]'?x:[]}for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(!k||k.indexOf(P)!==0)continue;var p=JSON.parse(localStorage.getItem(k)||'null');if(!p)continue;if(p.compact&&document.documentElement)document.documentElement.className+=' lay-compact-'+c(k.slice(P.length));var r='[data-lay="'+c(k.slice(P.length))+'"]',o=l(p.order),h=l(p.hidden),t='',j;for(j=0;j<o.length;j++)t+=r+' [data-block="'+c(o[j])+'"]{order:'+(j+1)+'}';for(j=0;j<h.length;j++)t+=r+':not(.is-editing) [data-block="'+c(h[j])+'"]{display:none!important}';var s=document.createElement('style');s.setAttribute('data-lay-css',c(k.slice(P.length)));s.textContent=t;document.head.appendChild(s)}})()}catch(e){}`

const EMPTY: LayoutPrefs = { order: [], hidden: [] }

export function readLayout(id: string): LayoutPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(LAYOUT_KEY + clean(id)) ?? 'null')
    if (!raw || typeof raw !== 'object') return EMPTY
    const list = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : [])
    return { order: list(raw.order), hidden: list(raw.hidden), ...(raw.compact === true ? { compact: true } : {}) }
  } catch {
    return EMPTY
  }
}

const compactClass = (id: string) => `lay-compact-${clean(id)}`

export function applyLayout(id: string, p: LayoutPrefs) {
  const key = clean(id)
  document.documentElement.classList.toggle(compactClass(key), Boolean(p.compact))
  let el = document.head.querySelector<HTMLStyleElement>(`style[data-lay-css="${key}"]`)
  const css = p.order.length || p.hidden.length ? layoutCss(key, p) : ''
  if (!css) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('style')
    el.setAttribute('data-lay-css', key)
    document.head.appendChild(el)
  }
  if (el.textContent !== css) el.textContent = css
}

export function writeLayout(id: string, p: LayoutPrefs) {
  const empty = !p.order.length && !p.hidden.length && !p.compact
  try {
    if (empty) localStorage.removeItem(LAYOUT_KEY + clean(id))
    else localStorage.setItem(LAYOUT_KEY + clean(id), JSON.stringify(p))
  } catch {
    // private mode: the arrangement lasts for the visit
  }
  applyLayout(id, p)
  window.dispatchEvent(new CustomEvent(LAYOUT_EVENT, { detail: clean(id) }))
}

// the saved order, with unknown blocks put back after the block that precedes them on the page. Blocks saved but
// absent here are kept, since another sheet of the same kind may have them
export function mergeOrder(saved: string[], page: string[]): string[] {
  const out = [...new Set(saved)]
  page.forEach((id, i) => {
    if (out.includes(id)) return
    let at = 0
    for (let j = i - 1; j >= 0; j--) {
      const k = out.indexOf(page[j])
      if (k >= 0) {
        at = k + 1
        break
      }
    }
    // nothing known before it, so place it before the first known block that follows
    if (at === 0) {
      const next = page.slice(i + 1).find((x) => out.includes(x))
      at = next ? out.indexOf(next) : out.length
    }
    out.splice(at, 0, id)
  })
  return out
}
