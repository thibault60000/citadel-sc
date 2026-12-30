// dark is the default, light a choice kept in this browser and set on <html data-theme> before the first paint
// (THEME_BOOT, inline in the layout). src/styles/theme-light.css holds the light values, design/theme-light.md the why
export type ThemeId = 'dark' | 'light'

export const THEME_KEY = 'lc-theme'
// fired on window when the theme changes, for the on-screen switches
export const THEME_EVENT = 'lc-theme-change'
// phone address bar colour; the dark one is the viewport's own, in the layout
export const THEME_COLOR: Record<ThemeId, string> = { dark: '#12110e', light: '#eeebe3' }

const apply = `var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content','${THEME_COLOR.light}');var c=document.querySelector('meta[name=color-scheme]');if(c)c.setAttribute('content','light')`
export const THEME_BOOT = `try{if(localStorage.getItem('${THEME_KEY}')==='light'){document.documentElement.dataset.theme='light';document.addEventListener('DOMContentLoaded',function(){${apply}})}}catch(e){}`

export function readTheme(): ThemeId {
  return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export function writeTheme(theme: ThemeId) {
  if (theme === 'light') document.documentElement.dataset.theme = 'light'
  else delete document.documentElement.dataset.theme
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEME_COLOR[theme])
  document.querySelector('meta[name=color-scheme]')?.setAttribute('content', theme)
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // private mode: the choice lasts for the visit
  }
  window.dispatchEvent(new Event(THEME_EVENT))
}
