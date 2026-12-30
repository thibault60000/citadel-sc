'use client'

import { useEffect, useState } from 'react'
import { useT } from '@/i18n/client'
import '@/styles/emission-scan.css'

export interface ScanStep {
  id: string
  title: string
  keys: string[]
  text: string[]
  tip?: string
}

// the HUD radar as each step shows it (blips, ping wave, scan arc, lock box)
function Scope({ step, t }: { step: string; t: number }) {
  const blips = [
    { x: 62, y: -38, r: 5, near: true },
    { x: -70, y: -20, r: 4, near: true },
    { x: 30, y: 72, r: 4, near: false },
    { x: -40, y: 64, r: 3, near: false },
    { x: 95, y: 40, r: 3, near: false },
  ]
  const passive = step === 'passive'
  const pinged = ['ping', 'scan', 'lock', 'missile'].includes(step)
  const wave = step === 'ping' ? (t % 2.4) / 2.4 : 0
  const scanP = step === 'scan' ? Math.min(1, (t % 3.2) / 2.6) : step === 'lock' || step === 'missile' ? 1 : 0
  const lockP = step === 'lock' ? Math.min(1, (t % 3) / 2.2) : step === 'missile' ? 1 : 0
  const target = blips[0]
  return (
    <svg viewBox="-130 -130 260 260" className="emi-scope" aria-hidden="true">
      {/* dark in both themes and flat (Hangar has no gradients) */}
      <circle r="120" fill="#0b0a08" stroke="rgba(85,180,224,0.35)" />
      {[40, 80].map((r) => (
        <circle key={r} r={r} fill="none" stroke="rgba(85,180,224,0.14)" />
      ))}
      <path d="M-120 0H120M0 -120V120" stroke="rgba(85,180,224,0.1)" />
      {passive ? (
        <path
          d="M0 0 L120 0 A120 120 0 0 0 103.9 -60 Z"
          fill="rgba(85,180,224,0.14)"
          style={{ transform: `rotate(${(t * 90) % 360}deg)`, transformOrigin: '0 0' }}
        />
      ) : null}
      {step === 'ping' ? <circle r={wave * 120} fill="none" stroke="#55b4e0" strokeWidth={3 * (1 - wave) + 0.5} opacity={1 - wave} /> : null}
      {blips.map((b, i) => {
        const shown = passive ? b.near : pinged ? true : false
        if (!shown) return null
        return (
          <g key={i} transform={`translate(${b.x} ${b.y})`}>
            <circle r={b.r} fill={pinged && !b.near ? '#8c8577' : '#55b4e0'} />
            {pinged && !b.near ? <circle r={b.r + 4} fill="none" stroke="#8c8577" strokeDasharray="2 3" /> : null}
          </g>
        )
      })}
      {scanP > 0 ? (
        <g transform={`translate(${target.x} ${target.y})`}>
          <circle r="14" fill="none" stroke="rgba(238,141,69,0.25)" strokeWidth="3" />
          <circle r="14" fill="none" stroke="#ee8d45" strokeWidth="3" strokeDasharray={`${scanP * 88} 88`} transform="rotate(-90)" strokeLinecap="round" />
        </g>
      ) : null}
      {lockP > 0 ? (
        <g transform={`translate(${target.x} ${target.y})`}>
          {[0, 90, 180, 270].map((a) => (
            <path
              key={a}
              d={`M${22 - lockP * 4} -6 L${22 - lockP * 4} -${22 - lockP * 4} L6 -${22 - lockP * 4}`}
              fill="none"
              stroke={lockP >= 1 ? '#e5574a' : '#ef7a6f'}
              strokeWidth="2.5"
              transform={`rotate(${a})`}
            />
          ))}
        </g>
      ) : null}
      {step === 'missile' ? (
        <g>
          <circle cx={target.x * ((t % 2) / 2)} cy={target.y * ((t % 2) / 2)} r="3.5" fill="#e5574a" />
          <path d={`M0 0 L${target.x} ${target.y}`} stroke="rgba(229,87,74,0.35)" strokeDasharray="3 4" />
        </g>
      ) : null}
      <path d="M0 -8 L6 6 L0 2 L-6 6 Z" fill="#ece6d8" />
    </svg>
  )
}

export function ScanWalkthrough({ steps }: { steps: ScanStep[] }) {
  const t = useT()
  const [i, setI] = useState(0)
  const [time, setTime] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTime(2.6)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      setTime((now - t0) / 1000)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  const s = steps[i]
  return (
    <div className="panel emi-scan">
      <ol className="emi-scan-steps" role="tablist" aria-label={t('Étapes du scan')}>
        {steps.map((x, n) => (
          <li key={x.id}>
            <button type="button" role="tab" aria-selected={n === i} className={n === i ? 'is-on' : n < i ? 'is-done' : ''} onClick={() => setI(n)}>
              <span>{n + 1}</span> {x.title}
            </button>
          </li>
        ))}
      </ol>
      <div className="emi-scan-body">
        <Scope step={s.id} t={time} />
        <div className="emi-scan-text" role="tabpanel" aria-live="polite">
          <h3>
            {i + 1}. {s.title}
          </h3>
          <div className="emi-keys">
            {s.keys.map((k) => (
              <kbd key={k}>{t(k)}</kbd>
            ))}
          </div>
          <ul>
            {s.text.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {s.tip ? <p className="guide-tip">{s.tip}</p> : null}
          <div className="emi-scan-nav">
            <button type="button" className="btn btn--ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
              ← {t('Précédent')}
            </button>
            <button type="button" className="btn" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>
              {t('Suivant')} →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export interface QuizItem {
  q: string
  options: string[]
  answer: number
  why: string
}

export function EmissionQuiz({ items }: { items: QuizItem[] }) {
  const t = useT()
  const [picked, setPicked] = useState<(number | null)[]>(() => items.map(() => null))
  const done = picked.filter((p) => p !== null).length
  const good = picked.filter((p, n) => p === items[n].answer).length
  return (
    <div className="emi-quiz">
      <p className="emi-quiz-score" aria-live="polite">
        {done ? t('{good} / {done} bonne(s) réponse(s)', { good, done }) : t('{n} questions, réponds dans l’ordre que tu veux.', { n: items.length })}
        {done === items.length
          ? good === items.length
            ? ` · ${t('Parfait, tu es prêt à jouer les fantômes.')}`
            : ` · ${t('Relis les sections en défaut et recommence.')}`
          : ''}
      </p>
      <ol className="emi-quiz-list">
        {items.map((it, n) => {
          const p = picked[n]
          return (
            <li key={it.q} className="panel emi-quiz-item">
              <b>{it.q}</b>
              <div className="emi-quiz-options">
                {it.options.map((o, k) => {
                  const state = p === null ? '' : k === it.answer ? ' is-good' : k === p ? ' is-bad' : ' is-dim'
                  return (
                    <button
                      key={o}
                      type="button"
                      className={`emi-quiz-option${state}`}
                      disabled={p !== null}
                      onClick={() => setPicked((x) => x.map((v, m) => (m === n ? k : v)))}
                    >
                      {o}
                    </button>
                  )
                })}
              </div>
              {p !== null ? (
                <p className={`emi-quiz-why${p === it.answer ? ' is-good' : ' is-bad'}`}>
                  {p === it.answer ? '✓ ' : '✗ '}
                  {it.why}
                </p>
              ) : null}
            </li>
          )
        })}
      </ol>
      {done ? (
        <button type="button" className="chip" onClick={() => setPicked(items.map(() => null))}>
          {t('Recommencer')}
        </button>
      ) : null}
    </div>
  )
}
