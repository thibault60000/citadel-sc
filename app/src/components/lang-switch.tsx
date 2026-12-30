'use client'

// picking a language keeps the page; the choice is remembered (cookie lc-lang, read by src/proxy.ts)
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useId, useRef, useState } from 'react'
import { LANGS, LANG_COOKIE, LANG_INFO, localePath, stripLang, type Lang } from '@/i18n/config'
import { useLang, useT } from '@/i18n/client'
import { Icon } from './icon'
import { Flag } from './flag'

export function switchLang(to: Lang, path: string, search = '') {
  document.cookie = `${LANG_COOKIE}=${to}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
  // full load so the server draws the page and its menus in the new language
  window.location.assign(`${localePath(to, stripLang(path) || '/')}${search}${location.hash}`)
}

export function LangSwitch({ variant = 'header' }: { variant?: 'header' | 'footer' }) {
  return (
    <Suspense fallback={<Button lang={useLang()} variant={variant} />}>
      <Menu variant={variant} />
    </Suspense>
  )
}

function Button({ lang, variant, open, onClick, id }: { lang: Lang; variant: string; open?: boolean; onClick?: () => void; id?: string }) {
  const t = useT()
  return (
    <button
      type="button"
      className={`lsw-btn lsw-btn--${variant}${open ? ' is-open' : ''}`}
      aria-haspopup="menu"
      aria-expanded={open ?? false}
      aria-controls={id}
      aria-label={t('Langue : {name}', { name: LANG_INFO[lang].native })}
      title={t('Langue')}
      onClick={onClick}
    >
      <Flag lang={lang} className="lsw-flag" />
      {variant === 'footer' ? <span>{LANG_INFO[lang].native}</span> : <b>{LANG_INFO[lang].short}</b>}
      <Icon name="i-chevron" size={12} className="lsw-chev" />
    </button>
  )
}

function Menu({ variant }: { variant: 'header' | 'footer' }) {
  const lang = useLang()
  const path = usePathname()
  const params = useSearchParams()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', key)
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
    return () => {
      document.removeEventListener('pointerdown', out)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  const search = params.size ? `?${params}` : ''
  // up and down move through the languages
  const arrows = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = [...(box.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])]
    const at = items.indexOf(document.activeElement as HTMLElement)
    items[(at + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus()
  }
  return (
    <div className={`lsw lsw--${variant}`} ref={box}>
      <Button lang={lang} variant={variant} open={open} id={id} onClick={() => setOpen((o) => !o)} />
      {open ? (
        <div className="lsw-menu" role="menu" id={id} onKeyDown={arrows}>
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              role="menuitemradio"
              aria-checked={l === lang}
              lang={l}
              className={l === lang ? 'is-on' : undefined}
              onClick={() => (l === lang ? setOpen(false) : switchLang(l, path, search))}
            >
              <Flag lang={l} className="lsw-flag" />
              <span className="lsw-name">{LANG_INFO[l].native}</span>
              <span className="lsw-code">{LANG_INFO[l].short}</span>
              {l === lang ? <Icon name="i-check" size={14} /> : <span />}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
