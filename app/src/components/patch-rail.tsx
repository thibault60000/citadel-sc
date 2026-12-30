'use client'

import { useEffect, useRef, useState } from 'react'

interface RailItem {
  id: string
  v: string
  year: string
  major: boolean
  live: boolean
}

interface RailEra {
  id: string
  label: string
  items: RailItem[]
}

// vertical timeline of the patch notes; lights the version in view and jumps to a version
export function PatchRail({ eras, label }: { eras: RailEra[]; label: string }) {
  const [active, setActive] = useState(eras[0]?.items[0]?.id ?? '')
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    const ids = eras.flatMap((e) => e.items.map((i) => i.id))
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
    // the last section whose top has passed a line just under the header is the one being read
    let raf = 0
    const read = () => {
      raf = 0
      let cur = els[0]?.id
      for (const el of els) if (el.getBoundingClientRect().top <= 170) cur = el.id
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = els[els.length - 1]?.id
      if (cur) setActive(cur)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    const hash = window.location.hash.slice(1)
    if (hash && ids.includes(hash)) setActive(hash)
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [eras])

  // keep the lit version visible inside the rail itself
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[aria-current="true"]')
    const box = nav.current
    if (!el || !box) return
    const r = el.getBoundingClientRect()
    const rb = box.getBoundingClientRect()
    if (getComputedStyle(box).display === 'flex') box.scrollTo({ left: box.scrollLeft + r.left - rb.left - rb.width / 2 + r.width / 2 })
    else box.scrollTo({ top: box.scrollTop + r.top - rb.top - rb.height / 2 + r.height / 2 })
  }, [active])

  const go = (e: React.MouseEvent, id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    e.preventDefault()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(null, '', `#${id}`)
    setActive(id)
  }

  return (
    <nav className="pn-rail" aria-label={label} ref={nav}>
      {eras.map((era) => (
        <div key={era.id} className="pn-era">
          <p className="pn-era-label">{era.label}</p>
          <ol>
            {era.items.map((i) => (
              <li key={i.id}>
                <a
                  href={`#${i.id}`}
                  onClick={(e) => go(e, i.id)}
                  aria-current={active === i.id ? 'true' : undefined}
                  className={`pn-stop${i.major ? ' pn-stop--major' : ''}${i.live ? ' pn-stop--live' : ''}`}
                >
                  <span className="pn-dot" aria-hidden="true" />
                  <b>{i.v}</b>
                  <small>{i.year}</small>
                </a>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </nav>
  )
}
