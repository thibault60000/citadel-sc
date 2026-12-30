// folded sections are kept in this browser and hidden by plain CSS, like lib/layout.ts; FOLD_BOOT writes it in <head>
// before the first paint, so nothing jumps after load
const FOLD_KEY = 'lc-folds'
// dispatched on window so the buttons follow
export const FOLD_EVENT = 'lc-fold-change'

const clean = (s: string) => s.replace(/[^a-z0-9_-]/gi, '')
const foldCss = (ids: string[]) =>
  ids
    .map(clean)
    .map((c) => `[data-fold="${c}"]>.fold-body{display:none}[data-fold="${c}"] .fold-btn svg{transform:rotate(-90deg)}`)
    .join('')

// hand-written ES5, inlined in <head>; must build the same CSS as foldCss
export const FOLD_BOOT = `try{(function(){var f=JSON.parse(localStorage.getItem('${FOLD_KEY}')||'[]'),t='',i,c;if(Object.prototype.toString.call(f)!=='[object Array]')return;for(i=0;i<f.length;i++){c=String(f[i]).replace(/[^a-z0-9_-]/gi,'');t+='[data-fold="'+c+'"]>.fold-body{display:none}[data-fold="'+c+'"] .fold-btn svg{transform:rotate(-90deg)}'}var s=document.createElement('style');s.setAttribute('data-fold-css','');s.textContent=t;document.head.appendChild(s)})()}catch(e){}`

export function readFolds(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(FOLD_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function toggleFold(id: string) {
  const now = readFolds()
  const next = now.includes(id) ? now.filter((x) => x !== id) : [...now, id]
  try {
    localStorage.setItem(FOLD_KEY, JSON.stringify(next))
  } catch {
    // private mode: folded for the visit
  }
  let el = document.head.querySelector<HTMLStyleElement>('style[data-fold-css]')
  if (!el) {
    el = document.createElement('style')
    el.setAttribute('data-fold-css', '')
    document.head.appendChild(el)
  }
  el.textContent = foldCss(next)
  window.dispatchEvent(new Event(FOLD_EVENT))
}
