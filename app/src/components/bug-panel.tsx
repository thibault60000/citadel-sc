'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { track } from '@/lib/analytics/client'
import { useT } from '@/i18n/client'
import { UI } from './bug-ui'
import { Icon } from './icon'
import '@/styles/bug-panel.css'

// the "Bug ou avis ?" panel (bug-report.tsx); the page, the pointed element and two pictures are mailed by /api/report

interface Picked {
  selector: string
  path: string
  text: string
  tag: string
  rect: { x: number; y: number; w: number; h: number }
  html: string
  // PNG data URLs of the element and of the screen around it
  shot: string | null
  screen: string | null
}

// the id is what /api/report mails
const MOODS = [
  { id: 'good', icon: 'i-heart', label: 'Ça me plaît' },
  { id: 'tip', icon: 'i-star', label: 'Recommandation' },
  { id: 'improve', icon: 'i-wrench', label: 'Amélioration' },
] as const
type Mood = (typeof MOODS)[number]['id']

const inUi = (el: Element | null) => Boolean(el?.closest(`[${UI}]`))

// parts too small or too technical to mean anything to a player: go up to their block
const MINOR = new Set([
  'path',
  'g',
  'circle',
  'rect',
  'line',
  'polygon',
  'polyline',
  'ellipse',
  'text',
  'tspan',
  'use',
  'defs',
  'stop',
  'i',
  'b',
  'em',
  'small',
  'strong',
  'br',
])
function meaningful(el: Element): Element {
  let e: Element = el
  while (e.parentElement && e.parentElement !== document.body) {
    const r = e.getBoundingClientRect()
    if (!MINOR.has(e.tagName.toLowerCase()) && (r.width >= 24 || r.height >= 24)) break
    e = e.parentElement
  }
  return e
}

const nice = (c: string) => !/^(is-|has-|js-)/.test(c) && !c.includes(':') && c.length < 40
function step(el: Element): string {
  const tag = el.tagName.toLowerCase()
  if (el.id && !/^\d|:/.test(el.id)) return `${tag}#${el.id}`
  const cls = [...el.classList].filter(nice).slice(0, 2)
  return cls.length ? `${tag}.${cls.join('.')}` : tag
}
// a selector that finds the element again: ids and classes, a position among same siblings when needed, up to <main>
function selectorOf(el: Element): string {
  const parts: string[] = []
  let e: Element | null = el
  while (e && e !== document.body && parts.length < 7) {
    let s = step(e)
    const parent: Element | null = e.parentElement
    if (!s.includes('#') && parent) {
      const same = [...parent.children].filter((x) => x.tagName === e!.tagName && step(x) === s)
      if (same.length > 1) s += `:nth-of-type(${[...parent.children].filter((x) => x.tagName === e!.tagName).indexOf(e) + 1})`
    }
    parts.unshift(s)
    if (s.includes('#') || e.tagName === 'MAIN') break
    e = parent
  }
  return parts.join(' > ')
}
const pathOf = (el: Element) => {
  const out: string[] = []
  for (let e: Element | null = el; e && e !== document.body && out.length < 5; e = e.parentElement) out.unshift(step(e))
  return out.join(' › ')
}

// the page's fonts, read once and reused by every picture
let fonts: Promise<string> | null = null
const warm = () => import('html-to-image').then(({ getFontEmbedCSS }) => (fonts ??= getFontEmbedCSS(document.body).catch(() => ''))).catch(() => null)
async function picture(
  el: HTMLElement,
  opts: { width?: number; height?: number; style?: Record<string, string>; pixelRatio: number; keep?: (n: Element) => boolean },
): Promise<string | null> {
  try {
    const { toPng, getFontEmbedCSS } = await import('html-to-image')
    fonts ??= getFontEmbedCSS(document.body).catch(() => '')
    const { keep, ...rest } = opts
    const png = await toPng(el, {
      ...rest,
      cacheBust: false,
      fontEmbedCSS: await fonts,
      filter: (n) => !(n instanceof Element) || (!n.hasAttribute(UI) && (!keep || keep(n))),
    })
    return png.length < 1_900_000 ? png : null
  } catch {
    return null
  }
}
// what lies past the bottom or the right of the window is left out, which keeps the picture quick on long pages;
// what is above stays, since taking it out would pull the rest up out of the frame
const notPast = (n: Element) => {
  const r = n.getBoundingClientRect()
  return r.top <= window.innerHeight && r.left <= window.innerWidth
}
// the visible part of the page, small
const screenShot = () =>
  picture(document.body, {
    width: window.innerWidth,
    height: window.innerHeight,
    style: { transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)` },
    pixelRatio: 0.6,
    keep: notPast,
  })

// ---------------------------------------------------------------- inspector --

function Inspector({ onPick, onCancel }: { onPick: (el: Element) => void; onCancel: () => void }) {
  const t = useT()
  const [box, setBox] = useState<{ el: Element; r: DOMRect } | null>(null)
  // the chain walked with the wheel or the arrows: up to the parents, back down
  const chain = useRef<Element[]>([])
  const touch = useRef(typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)

  const at = (x: number, y: number) => {
    const el = document.elementsFromPoint(x, y).find((e) => !inUi(e) && e !== document.documentElement && e !== document.body)
    if (!el) return
    const m = meaningful(el)
    chain.current = [m]
    setBox({ el: m, r: m.getBoundingClientRect() })
  }
  const climb = (up: boolean) => {
    const cur = chain.current[chain.current.length - 1]
    if (!cur) return
    if (up) {
      const p = cur.parentElement
      if (p && p !== document.body) chain.current.push(p)
    } else if (chain.current.length > 1) chain.current.pop()
    const el = chain.current[chain.current.length - 1]
    setBox({ el, r: el.getBoundingClientRect() })
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        climb(true)
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        climb(false)
      }
      if (e.key === 'Enter' && box) onPick(box.el)
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })

  const label = box ? `${step(box.el)} · ${Math.round(box.r.width)} × ${Math.round(box.r.height)}` : null
  return (
    <div
      className="bug-veil"
      {...{ [UI]: '' }}
      onPointerMove={(e) => e.pointerType === 'mouse' && !(e.target as Element).closest('.bug-veil-help') && at(e.clientX, e.clientY)}
      onWheel={(e) => climb(e.deltaY < 0)}
      onClick={(e) => {
        const { clientX: x, clientY: y } = e
        // on a touch screen the first tap only shows what is under the finger, a tap inside the frame takes it
        const inside = box && x >= box.r.left && x <= box.r.right && y >= box.r.top && y <= box.r.bottom
        if (touch.current && !inside) return at(x, y)
        const el = box?.el ?? document.elementsFromPoint(x, y).find((n) => !inUi(n))
        if (el) onPick(meaningful(el))
      }}
      onPointerDown={(e) => (touch.current = e.pointerType !== 'mouse')}
    >
      <div className="bug-veil-help" onClick={(e) => e.stopPropagation()}>
        <p>
          <Icon name="i-target" size={15} />{' '}
          {touch.current
            ? t('Touche l’élément qui pose problème, puis touche-le encore pour le choisir')
            : t('Clique l’élément qui pose problème · molette ou ↑ ↓ pour élargir · Échap pour annuler')}
        </p>
        <span>
          {box ? (
            <>
              <button type="button" onClick={() => climb(true)}>
                {t('Élargir')}
              </button>
              <button type="button" className="is-main" onClick={() => onPick(box.el)}>
                {t('Choisir')}
              </button>
            </>
          ) : null}
          <button type="button" onClick={onCancel}>
            {t('Annuler')}
          </button>
        </span>
      </div>
      {box ? (
        <>
          <span className="bug-box" style={{ left: box.r.left, top: box.r.top, width: box.r.width, height: box.r.height }} />
          <span className="bug-tag" style={{ left: Math.max(4, box.r.left), top: box.r.top > 28 ? box.r.top - 26 : box.r.bottom + 4 }}>
            {label}
          </span>
        </>
      ) : null}
    </div>
  )
}

// -------------------------------------------------------------------- panel --

// downloaded on the first click on the badge (bug-report.tsx)
export function BugPanel({ onClose }: { onClose: () => void }) {
  const t = useT()
  const [picking, setPicking] = useState(false)
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [trap, setTrap] = useState('')
  const [picked, setPicked] = useState<Picked | null>(null)
  const [mode, setMode] = useState<'bug' | 'feedback'>('bug')
  const [mood, setMood] = useState<Mood | null>(null)
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error' | 'off'>('idle')

  // the picture tools, ready before the first click on the page
  useEffect(() => void warm(), [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !picking && onClose()
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [picking, onClose])

  const pick = useCallback(async (el: Element) => {
    setPicking(false)
    const r = el.getBoundingClientRect()
    const base = {
      selector: selectorOf(el),
      path: pathOf(el),
      text: ((el as HTMLElement).innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 200),
      tag: el.tagName.toLowerCase(),
      rect: { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height },
      html: el.outerHTML.slice(0, 1000),
    }
    setPicked({ ...base, shot: null, screen: null })
    // take the pictures while the panel is still out of the way
    const width = Math.min(1200, Math.ceil(r.width))
    const shot = el instanceof HTMLElement ? await picture(el, { pixelRatio: width < r.width ? width / r.width : 1 }) : null
    setPicked((p) => (p?.selector === base.selector ? { ...p, shot } : p))
    const screen = await screenShot()
    setPicked((p) => (p?.selector === base.selector ? { ...p, screen } : p))
  }, [])

  const feedback = mode === 'feedback'
  const ready = message.trim().length >= 5 && (!feedback || mood !== null)

  const send = async () => {
    if (!ready) return
    setState('busy')
    // no element pointed at, or its screen not ready yet: the screen as it is (the panel stays out of the picture);
    // an opinion carries pictures only when an element was pointed at
    const screen = feedback && !picked ? null : (picked?.screen ?? (await screenShot()))
    const shots =
      feedback && !picked
        ? []
        : [...(picked?.shot ? [{ name: 'element.png', data: picked.shot }] : []), ...(screen ? [{ name: 'ecran.png', data: screen }] : [])]
    const res = await fetch('/api/report', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: mode,
        mood: feedback ? mood : undefined,
        message,
        contact,
        website: trap,
        page: { url: window.location.href, title: document.title },
        viewport: { w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio },
        userAgent: navigator.userAgent,
        lang: navigator.language,
        at: new Date().toISOString(),
        element: picked ? { selector: picked.selector, path: picked.path, text: picked.text, tag: picked.tag, rect: picked.rect, html: picked.html } : null,
        shots,
      }),
    }).catch(() => null)
    if (res?.ok) {
      setState('sent')
      if (feedback) track('feedback_sent', { mood })
      else track('bug_report_sent', { with_element: Boolean(picked) })
      setMessage('')
      setPicked(null)
      setMood(null)
      setTimeout(onClose, 2600)
    } else setState(res?.status === 503 ? 'off' : 'error')
  }

  const where = window.location.pathname

  return createPortal(
    <>
      {!picking ? (
        <div className="bug-panel" role="dialog" aria-label={t('Bug ou avis')} {...{ [UI]: '' }}>
          <header className="bug-head">
            <b>{t('Bug ou avis')}</b>
            <button type="button" className="bug-x" onClick={onClose} aria-label={t('Fermer')}>
              ×
            </button>
          </header>
          <div className="bug-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={!feedback} className={feedback ? '' : 'is-on'} onClick={() => setMode('bug')}>
              <Icon name="i-alert" size={14} /> {t('Un bug')}
            </button>
            <button type="button" role="tab" aria-selected={feedback} className={feedback ? 'is-on' : ''} onClick={() => setMode('feedback')}>
              <Icon name="i-heart" size={14} /> {t('Un avis')}
            </button>
          </div>
          {state === 'sent' ? (
            <p className="bug-done">
              <Icon name="i-check" size={18} /> {t('Merci, c’est envoyé. On regarde ça.')}
            </p>
          ) : (
            <>
              {feedback ? (
                <div className="bug-moods" role="radiogroup" aria-label={t('Type d’avis')}>
                  {MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={mood === m.id}
                      className={`bug-mood bug-mood--${m.id}${mood === m.id ? ' is-on' : ''}`}
                      onClick={() => setMood(m.id)}
                    >
                      <Icon name={m.icon} size={22} />
                      <span>{t(m.label)}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <label className="bug-field">
                <span>{feedback ? t('Ton avis') : t('Que se passe-t-il ?')}</span>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  maxLength={4000}
                  placeholder={
                    feedback ? t('Ce qui te plaît, une idée, ce qu’on pourrait améliorer…') : t('Ce que tu as fait, ce que tu voyais, ce que tu attendais…')
                  }
                  autoFocus
                />
              </label>

              {picked ? (
                <div className="bug-picked">
                  <span className="bug-thumb">{picked.shot ? <img src={picked.shot} alt="" /> : <Icon name="i-target" size={18} />}</span>
                  <span className="bug-picked-body">
                    <b>{picked.text || picked.tag}</b>
                    <small>{picked.path}</small>
                  </span>
                  <span className="bug-picked-act">
                    <button type="button" onClick={() => setPicking(true)}>
                      {t('Changer')}
                    </button>
                    <button type="button" onClick={() => setPicked(null)}>
                      {t('Retirer')}
                    </button>
                  </span>
                </div>
              ) : (
                <button type="button" className="bug-aim" onClick={() => setPicking(true)}>
                  <Icon name="i-target" size={16} /> {t('Montrer l’élément sur la page')}
                </button>
              )}

              <label className="bug-field">
                <span>{t('Ton pseudo ou e-mail (facultatif)')}</span>
                <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} placeholder={t('Pour te répondre si besoin')} />
              </label>
              {/* a honeypot: left empty by people, filled by robots */}
              <input
                className="bug-trap"
                tabIndex={-1}
                autoComplete="off"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
                name="website"
                aria-hidden="true"
              />

              <p className="bug-note">
                {picked
                  ? t('Joint automatiquement : la page ({where}), l’élément pointé et une capture.', { where })
                  : feedback
                    ? t('Joint automatiquement : la page ({where}).', { where })
                    : t('Joint automatiquement : la page ({where}) et une capture de l’écran.', { where })}
              </p>
              {state === 'error' ? <p className="bug-err">{t('L’envoi n’est pas passé. Réessaie dans un instant.')}</p> : null}
              {state === 'off' ? <p className="bug-err">{t('L’envoi est momentanément indisponible.')}</p> : null}
              <button type="button" className="bug-send" disabled={!ready || state === 'busy'} onClick={send}>
                {state === 'busy' ? t('Envoi…') : t('Envoyer')}
              </button>
            </>
          )}
        </div>
      ) : null}

      {picking ? <Inspector onPick={pick} onCancel={() => setPicking(false)} /> : null}
    </>,
    document.body,
  )
}
