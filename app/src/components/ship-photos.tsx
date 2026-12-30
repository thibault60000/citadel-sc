'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ShipShot } from '@/lib/data'
import { Icon } from './icon'
import { Pic } from './pic'
import { useT } from '@/i18n/client'

// sent by a hero thumbnail to open the carousel at its picture
const OPEN = 'ship-photos:open'

// official pictures (`pics`, no credit) then community screenshots credited to their author,
// opened from a hero button as a carousel over the page
export function ShipPhotos({ shots: credited, pics = [], name }: { shots: ShipShot[]; pics?: string[]; name: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [i, setI] = useState(0)
  const start = useRef<number | null>(null)
  const shots: ShipShot[] = [...pics.map((src) => ({ src, page: '', author: '', authorUrl: null, license: '', licenseUrl: null, caption: null })), ...credited]
  const go = useCallback((d: number) => setI((x) => (x + d + shots.length) % shots.length), [shots.length])

  useEffect(() => {
    const show = (e: Event) => {
      const k = (e as CustomEvent<number>).detail
      setI(k >= 0 && k < shots.length ? k : 0)
      setOpen(true)
    }
    window.addEventListener(OPEN, show)
    return () => window.removeEventListener(OPEN, show)
  }, [shots.length])

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    document.addEventListener('keydown', key)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', key)
      document.body.style.overflow = prev
    }
  }, [open, go])

  if (!shots.length) return null
  const s = shots[i]
  return (
    <>
      <button type="button" className="shp-open" onClick={() => (setI(0), setOpen(true))}>
        <Icon name="i-grid" size={15} />
        {t('Photos')} <span>{shots.length}</span>
      </button>
      {open
        ? createPortal(
            <div
              className="shp"
              role="dialog"
              aria-modal="true"
              aria-label={t('Photos du {name}', { name })}
              onClick={(e) => e.target === e.currentTarget && setOpen(false)}
            >
              <div className="shp-box">
                <header className="shp-head">
                  <b>{name}</b>
                  <span className="muted">
                    {i + 1} / {shots.length}
                  </span>
                  <button type="button" className="shp-close" onClick={() => setOpen(false)} aria-label={t('Fermer')}>
                    ×
                  </button>
                </header>
                <div
                  className="shp-stage"
                  onPointerDown={(e) => (start.current = e.clientX)}
                  onPointerUp={(e) => {
                    if (start.current == null) return
                    const dx = e.clientX - start.current
                    start.current = null
                    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
                  }}
                >
                  <div key={s.src} className="shp-pic">
                    <Pic src={s.src} alt={s.caption ? `${name}, ${t(s.caption).toLowerCase()}` : name} icon="i-ship" eager />
                  </div>
                  {shots.length > 1 ? (
                    <>
                      <button type="button" className="shp-nav shp-nav--prev" onClick={() => go(-1)} aria-label={t('Photo précédente')}>
                        <Icon name="i-chevron" size={22} />
                      </button>
                      <button type="button" className="shp-nav shp-nav--next" onClick={() => go(1)} aria-label={t('Photo suivante')}>
                        <Icon name="i-chevron" size={22} />
                      </button>
                    </>
                  ) : null}
                </div>
                <p className="shp-credit">
                  {s.caption ? <span className="shp-caption">{t(s.caption)}</span> : null}
                  {s.author ? (
                    <span>
                      {t('Photo :')}{' '}
                      {s.authorUrl ? (
                        <a href={s.authorUrl} target="_blank" rel="noopener noreferrer">
                          {s.author}
                        </a>
                      ) : (
                        s.author
                      )}{' '}
                      ·{' '}
                      {s.licenseUrl ? (
                        <a href={s.licenseUrl} target="_blank" rel="noopener noreferrer license">
                          {s.license}
                        </a>
                      ) : (
                        s.license
                      )}{' '}
                      ·{' '}
                      <a href={s.page} target="_blank" rel="noopener noreferrer">
                        {t('page de la photo')}
                      </a>{' '}
                      · {t('couleurs retouchées')}
                    </span>
                  ) : null}
                </p>
                {shots.length > 1 ? (
                  <div className="shp-thumbs">
                    {shots.map((x, k) => (
                      <button
                        key={x.src}
                        type="button"
                        className={k === i ? 'is-on' : undefined}
                        onClick={() => setI(k)}
                        aria-label={t('Photo {n}', { n: k + 1 })}
                      >
                        <Pic src={x.src} alt="" icon="i-ship" width={96} />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}

// thumbnails under the hero; indexes follow ShipPhotos' order (pics, then shots)
export function ShipPhotoThumbs({ srcs }: { srcs: string[] }) {
  const t = useT()
  if (!srcs.length) return null
  return (
    <div className="shx-thumbs">
      {srcs.map((src, k) => (
        <button
          key={src}
          type="button"
          aria-haspopup="dialog"
          aria-label={t('Photo {n}', { n: k + 1 })}
          onClick={() => window.dispatchEvent(new CustomEvent(OPEN, { detail: k }))}
        >
          <Pic src={src} alt="" icon="i-ship" width={240} />
        </button>
      ))}
    </div>
  )
}
