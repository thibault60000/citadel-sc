'use client'

import Link from '@/components/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { track } from '@/lib/analytics/client'
import { setFab } from '../floating'
import { Icon } from '../icon'
import { useT } from '@/i18n/client'
import { LangPick } from './lang-pick'
import { findTarget, PAD, veilPath, type Box } from './spotlight'
import { STEPS } from './steps'
import { RGB, toneVar } from './tone'
import '@/styles/guide-tour.css'

// the site tour: one card per main feature, with a small animated scene and a link
// a feature that lives in an on-screen button (cart, comparator, search) gets a spotlight on it

export function GuideTour({ onClose }: { onClose: () => void }) {
  const t = useT()
  const [step, setStep] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [still, setStill] = useState(false)
  const [mac, setMac] = useState(false)
  const [phone, setPhone] = useState(false)
  const [view, setView] = useState({ W: 0, H: 0 })
  const [spot, setSpot] = useState<Box | null>(null)
  const [shift, setShift] = useState(0)
  const [shiftX, setShiftX] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const slides = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; dx: number; on: boolean; moved: boolean } | null>(null)
  const s = STEPS[step]
  const last = step === STEPS.length - 1
  const close = useCallback(() => {
    if (leaving) return
    setLeaving(true)
    track('site_guide', { action: last ? 'completed' : 'closed', step: step + 1 })
    setTimeout(onClose, still ? 0 : 220)
  }, [leaving, onClose, still, last, step])
  useEffect(() => track('site_guide', { action: 'started', step: 1 }), [])
  const go = useCallback((i: number) => setStep(Math.max(0, Math.min(STEPS.length - 1, i))), [])

  // on open, read motion preference and platform, move focus in (and back out on close), close floating panels
  useEffect(() => {
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    setMac(/Mac|iPhone|iPad/.test(navigator.platform))
    setPhone(window.matchMedia('(max-width: 860px)').matches)
    setFab(null)
    const prev = document.activeElement as HTMLElement | null
    requestAnimationFrame(() => card.current?.focus({ preventScroll: true }))
    return () => prev?.focus?.({ preventScroll: true })
  }, [])

  // find the button to light up and move the card out of its way when they overlap
  const measure = useCallback(() => {
    const W = window.innerWidth
    const H = window.innerHeight
    setView({ W, H })
    const box = s.target ? findTarget(s.target) : null
    const c = card.current
    setShiftX(0)
    if (!box || !c) {
      setSpot(null)
      setShift(0)
      return
    }
    const ch = c.offsetHeight
    const cw = c.offsetWidth
    const top0 = (H - ch) / 2
    const left0 = (W - cw) / 2
    // room for the ring and its label
    const zone = { top: box.y - PAD - 48, bottom: box.y + box.h + PAD + 48, left: box.x - PAD, right: box.x + box.w + PAD }
    const overlaps = (top: number) => top < zone.bottom && top + ch > zone.top && left0 < zone.right && left0 + cw > zone.left
    if (!overlaps(top0)) {
      setSpot(box)
      setShift(0)
      return
    }
    const above = box.y + box.h / 2 > H / 2
    const top = above ? zone.top - ch - 12 : zone.bottom + 12
    if (top < 8 || top + ch > H - 8) {
      // no room above or below: beside it, when the screen is wide enough
      const leftOf = zone.left - 16 - cw
      const rightOf = zone.right + 16
      const side = rightOf + cw <= W - 8 ? rightOf : leftOf >= 8 ? leftOf : null
      if (side !== null) {
        setSpot(box)
        setShift(0)
        setShiftX(side - left0)
        return
      }
      // no room for both: the plain card
      setSpot(null)
      setShift(0)
      return
    }
    setSpot(box)
    setShift(top - top0)
  }, [s])

  useLayoutEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, { passive: true })
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure)
    }
  }, [measure])

  // arrows move, Escape leaves, Tab stays inside the card
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        go(step + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        go(step - 1)
      } else if (e.key === 'Tab' && card.current) {
        const list = [...card.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter(
          (el) => !el.closest('[inert]') && el.offsetParent !== null,
        )
        if (!list.length) return
        const first = list[0]
        const end = list[list.length - 1]
        const inside = card.current.contains(document.activeElement)
        if (e.shiftKey && (!inside || document.activeElement === first)) {
          e.preventDefault()
          end.focus()
        } else if (!e.shiftKey && (!inside || document.activeElement === end)) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [step, go, close])

  // no scrolling behind the tour (an overflow lock would make the scrollbar jump)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const stop = (e: Event) => {
      const c = card.current
      if (c && c.contains(e.target as Node) && c.scrollHeight > c.clientHeight + 1) return
      e.preventDefault()
    }
    el.addEventListener('wheel', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    return () => {
      el.removeEventListener('wheel', stop)
      el.removeEventListener('touchmove', stop)
    }
  }, [])

  // swipe between cards, by touch or mouse
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, on: false, moved: false }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return
      d.on = true
      d.moved = true
      slides.current?.setPointerCapture(e.pointerId)
      slides.current?.classList.add('is-drag')
    }
    // a little resistance past the ends
    const edge = (dx > 0 && step === 0) || (dx < 0 && last)
    d.dx = dx
    slides.current?.style.setProperty('--drag', `${edge ? dx * 0.2 : dx * 0.45}px`)
  }
  const onUp = () => {
    const d = drag.current
    if (!d) return
    slides.current?.classList.remove('is-drag')
    slides.current?.style.removeProperty('--drag')
    if (d.on && Math.abs(d.dx) > 50) go(step + (d.dx < 0 ? 1 : -1))
    drag.current = d.moved ? { ...d, on: false } : null
    // the click that ends a swipe opens nothing
    setTimeout(() => {
      drag.current = null
    }, 0)
  }
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current?.moved) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  const style: CSSProperties = { '--gt': toneVar(s.tone), '--gt-rgb': RGB[s.tone] }
  const veil = view.W ? veilPath(view.W, view.H, spot) : undefined
  // label beside the ring, above it in the lower half of the screen
  let tagStyle: CSSProperties | undefined
  if (spot && view.W) {
    const below = spot.y + spot.h / 2 < view.H / 2
    const cx = spot.x + spot.w / 2
    tagStyle = below ? { top: spot.y + spot.h + PAD + 12 } : { bottom: view.H - spot.y + PAD + 12 }
    if (cx > view.W * 0.66) tagStyle.right = Math.max(8, view.W - spot.x - spot.w - PAD)
    else if (cx < view.W * 0.33) tagStyle.left = Math.max(8, spot.x - PAD)
    else tagStyle.left = cx
  }
  const tagSide = spot && view.W ? (spot.x + spot.w / 2 > view.W * 0.66 ? 'end' : spot.x + spot.w / 2 < view.W * 0.33 ? 'start' : 'mid') : 'mid'
  const tagUp = spot && view.H ? spot.y + spot.h / 2 < view.H / 2 : false

  return (
    <div ref={root} className={`gt${leaving ? ' is-leaving' : ''}`} style={style}>
      <div className="gt-veil" style={{ clipPath: veil }} aria-hidden="true" />
      <span
        className={`gt-spot${spot ? ' is-on' : ''}`}
        style={spot ? { left: spot.x - PAD, top: spot.y - PAD, width: spot.w + PAD * 2, height: spot.h + PAD * 2 } : undefined}
        aria-hidden="true"
      />
      {spot && s.tag ? (
        <span key={s.id} className={`gt-tag gt-tag--${tagSide}${tagUp ? ' is-up' : ''}`} style={tagStyle} aria-hidden="true">
          <Icon name={s.icon} size={14} />
          {t(s.tag)}
        </span>
      ) : null}

      <div
        ref={card}
        className={`gt-card${s.target ? ' is-pointing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('Guide du site')}
        tabIndex={-1}
        style={{ transform: shift || shiftX ? `translate(${Math.round(shiftX)}px, ${Math.round(shift)}px)` : undefined }}
      >
        <div className="gt-top">
          <span className="gt-brand">
            <Icon name="i-logo" size={15} />
            {t('Guide')}
          </span>
          <span className="gt-count" aria-hidden="true">
            {String(step + 1).padStart(2, '0')}
            <i>/</i>
            {String(STEPS.length).padStart(2, '0')}
          </span>
          {!last ? (
            <button type="button" className="gt-skip" onClick={close}>
              {t('Passer')}
            </button>
          ) : null}
          <button type="button" className="gt-x" onClick={close} aria-label={t('Fermer le guide')} title={t('Fermer')}>
            ×
          </button>
        </div>

        <p className="sr-only" aria-live="polite">
          {t('Étape {n} sur {total} : {title}', { n: step + 1, total: STEPS.length, title: t(s.title) })}
        </p>

        <div
          ref={slides}
          className="gt-slides"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onClickCapture={onClickCapture}
        >
          {STEPS.map((x, i) => {
            const on = i === step
            return (
              <section
                key={x.id}
                className={`gt-slide${on ? ' is-on' : ''}`}
                data-side={i < step ? 'before' : i > step ? 'after' : undefined}
                style={{ '--gt': toneVar(x.tone), '--gt-rgb': RGB[x.tone] }}
                aria-hidden={!on}
                inert={!on}
                aria-roledescription={t('étape')}
                aria-label={t('{n} sur {total}', { n: i + 1, total: STEPS.length })}
              >
                <div className="gt-scene" aria-hidden="true">
                  <x.Scene key={on ? 'on' : 'off'} on={on} still={still} mac={mac} />
                </div>
                <div className="gt-text">
                  <p className="gt-kicker">
                    <Icon name={x.icon} size={14} />
                    {t(x.kicker)}
                  </p>
                  <h2>{t(x.title)}</h2>
                  <p className="gt-body">{t(phone && x.textPhone ? x.textPhone : x.text)}</p>
                  {x.id === 'bienvenue' ? (
                    <>
                      <p className="gt-launch">
                        <Icon name="i-pin" size={13} />
                        {t(
                          'Tes données (flotte, favoris, tableau de bord…) sont sauvegardées dans ton navigateur, sur cet appareil. Pour les retrouver sur tous tes appareils, il faut un compte (Discord pour le moment).',
                        )}
                      </p>
                      <LangPick />
                    </>
                  ) : null}
                  {x.link || x.more ? (
                    <div className="gt-links">
                      {x.link ? (
                        <Link href={x.link.href} className="gt-go" target="_blank" rel="noopener">
                          {t(x.link.label)}
                          <Icon name="i-chevron" size={14} />
                        </Link>
                      ) : null}
                      {x.more?.map((m) => (
                        <Link key={m.href} href={m.href} className="gt-more" target="_blank" rel="noopener">
                          <Icon name={m.icon} size={13} />
                          {t(m.label)}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                  {i === STEPS.length - 1 ? <p className="gt-note">{t('Tu retrouves ce guide à tout moment en bas de page.')}</p> : null}
                </div>
              </section>
            )
          })}
        </div>

        <div className="gt-foot">
          {step === 0 ? (
            <button type="button" className="gt-prev gt-prev--skip" onClick={close}>
              <span>{t('Sans la visite')}</span>
            </button>
          ) : (
            <button type="button" className="gt-prev" onClick={() => go(step - 1)} aria-label={t('Étape précédente')}>
              <Icon name="i-chevron" size={16} className="gt-chev" />
              <span>{t('Précédent')}</span>
            </button>
          )}
          <div className="gt-dots">
            {STEPS.map((x, i) => (
              <button
                key={x.id}
                type="button"
                className={i === step ? 'is-on' : i < step ? 'is-done' : undefined}
                style={{ '--gt': toneVar(x.tone) }}
                onClick={() => go(i)}
                aria-label={t('Étape {n} : {name}', { n: i + 1, name: t(x.kicker) })}
                aria-current={i === step ? 'step' : undefined}
              >
                <span />
              </button>
            ))}
          </div>
          <button type="button" className="gt-next" onClick={() => (last ? close() : go(step + 1))}>
            <span>{step === 0 ? t('Visiter (1 min)') : last ? t('C’est parti') : t('Suivant')}</span>
            <Icon name={last ? 'i-check' : 'i-chevron'} size={16} className={last ? undefined : 'gt-chev'} />
          </button>
        </div>
      </div>
    </div>
  )
}
