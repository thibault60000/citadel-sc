'use client'

import { useEffect, useRef, useState } from 'react'

export interface PatchSubView {
  v: string
  date: string
  dateLabel: string
  note: string | null
}

export interface PatchView {
  id: string
  v: string
  date: string
  dateLabel: string
  name: string | null
  head: string
  points: string[]
  more: string[]
  subs: PatchSubView[]
  major: boolean
  live: boolean
  wiki: string
  official: string | null
}

interface PatchLabels {
  jalon: string
  live: string
  detail: string
  subCount: string[]
  essentials: string
  more: string
  subs: string
  wiki: string
  official: string
  close: string
  newer: string
  older: string
}

// release cards of /patch-notes and the dialog that opens a release with its minor versions
export function PatchCards({ patches, labels }: { patches: PatchView[]; labels: PatchLabels }) {
  const [open, setOpen] = useState<number | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  const last = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open !== null && !d.open) d.showModal()
    if (open === null && d.open) d.close()
    if (open !== null) d.querySelector('.pd-scroll')?.scrollTo({ top: 0 })
  }, [open])

  const show = (i: number, el?: HTMLElement) => {
    if (el) last.current = el
    setOpen(i)
  }
  const p = open !== null ? patches[open] : null

  return (
    <>
      <ol className="pn-list">
        {patches.map((x, i) => (
          <li key={x.v} id={x.id} className={`pn-rel${x.major ? ' pn-rel--major' : ''}`}>
            <div className="pn-ver">
              <span className="pn-num">{x.v}</span>
              <time dateTime={x.date}>{x.dateLabel}</time>
            </div>
            <div className="pn-body">
              <div className="pn-tags">
                {x.name ? <span className="eyebrow">{x.name}</span> : null}
                {x.major ? <span className="chip chip--amber">{labels.jalon}</span> : null}
                {x.live ? <span className="chip chip--cyan">{labels.live}</span> : null}
              </div>
              <h2>{x.head}</h2>
              <ul>
                {x.points.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <button type="button" className="pn-more" onClick={(e) => show(i, e.currentTarget)}>
                {labels.detail}
                {x.subs.length ? <small>{labels.subCount[Math.min(x.subs.length, 99)] ?? ''}</small> : null}
              </button>
            </div>
          </li>
        ))}
      </ol>
      <dialog
        ref={ref}
        className="pd"
        aria-labelledby="pd-title"
        onClose={() => {
          setOpen(null)
          last.current?.focus()
        }}
        onClick={(e) => e.target === ref.current && ref.current?.close()}
      >
        {p ? (
          <div className="pd-box">
            <header className={`pd-head${p.major ? ' pd-head--major' : ''}`}>
              <div className="pd-ver">
                <span className="pd-num">{p.v}</span>
                <time dateTime={p.date}>{p.dateLabel}</time>
              </div>
              <div className="pd-title">
                <div className="pn-tags">
                  {p.name ? <span className="eyebrow">{p.name}</span> : null}
                  {p.major ? <span className="chip chip--amber">{labels.jalon}</span> : null}
                  {p.live ? <span className="chip chip--cyan">{labels.live}</span> : null}
                </div>
                <h2 id="pd-title">{p.head}</h2>
              </div>
              <button type="button" className="pd-x" aria-label={labels.close} onClick={() => ref.current?.close()}>
                ×
              </button>
            </header>
            <div className="pd-scroll">
              <section>
                <h3>{labels.essentials}</h3>
                <ul className="pd-key">
                  {p.points.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </section>
              {p.more.length ? (
                <section>
                  <h3>{labels.more}</h3>
                  <ul className="pd-list">
                    {p.more.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {p.subs.length ? (
                <section>
                  <h3>{labels.subs}</h3>
                  <ol className="pd-subs">
                    {p.subs.map((s) => (
                      <li key={s.v}>
                        <b>{s.v}</b>
                        <time dateTime={s.date}>{s.dateLabel}</time>
                        {s.note ? <span>{s.note}</span> : null}
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}
            </div>
            <footer className="pd-foot">
              <div className="pd-nav">
                <button type="button" className="btn btn--ghost" disabled={open === 0} onClick={() => setOpen((open ?? 0) - 1)}>
                  ← {labels.newer}
                </button>
                <button type="button" className="btn btn--ghost" disabled={open === patches.length - 1} onClick={() => setOpen((open ?? 0) + 1)}>
                  {labels.older} →
                </button>
              </div>
              <div className="pd-links">
                <a href={p.wiki} target="_blank" rel="noopener noreferrer">
                  {labels.wiki} ↗
                </a>
                {p.official ? (
                  <a href={p.official} target="_blank" rel="noopener noreferrer">
                    {labels.official} ↗
                  </a>
                ) : null}
              </div>
            </footer>
          </div>
        ) : null}
      </dialog>
    </>
  )
}
