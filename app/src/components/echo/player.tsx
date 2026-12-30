'use client'

import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Icon } from '@/components/icon'
import { Loader } from '@/components/loader'
import { useT } from '@/i18n/client'
import { CLIP_SECONDS } from '@/lib/echo/game'

// sounds are fetched with the game's listening key, decoded in the browser and drawn as bars
// each is fetched once per game, the others only after the first was heard; playback moves a CSS variable, no render
// keys: space plays or stops, 1 to 4 pick a sound
const BARS = 72
const sound = (key: string, i: number) => `/api/echo/sound?t=${encodeURIComponent(key)}&i=${i}`

let shared: AudioContext | null = null
const context = (): AudioContext | null => {
  if (typeof window === 'undefined') return null
  const Kind = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Kind) return null
  shared ??= new Kind()
  return shared
}

// loudness per bar, 0 to 1; bars past the decoded part are null
function peaks(buf: AudioBuffer): (number | null)[] {
  const data = buf.getChannelData(0)
  const per = Math.max(1, Math.floor((buf.sampleRate * CLIP_SECONDS) / BARS))
  const out: (number | null)[] = []
  let top = 0
  for (let b = 0; b < BARS; b++) {
    const start = b * per
    if (start >= data.length) {
      out.push(null)
      continue
    }
    let sum = 0
    let n = 0
    for (let i = start; i < Math.min(start + per, data.length); i += 16) {
      sum += data[i] * data[i]
      n++
    }
    const v = Math.sqrt(sum / Math.max(1, n))
    top = Math.max(top, v)
    out.push(v)
  }
  return out.map((v) => (v == null ? null : top ? Math.max(0.06, v / top) : 0.06))
}

interface Decoded {
  audio: AudioBuffer
  bars: (number | null)[]
}

// decoded sounds by game and rank; fetches in flight are shared
const kept = new Map<string, Decoded>()
const pending = new Map<string, Promise<Decoded>>()
function load(listen: string, id: string, i: number): Promise<Decoded> {
  const key = `${id}|${i}`
  const known = kept.get(key)
  if (known) return Promise.resolve(known)
  let p = pending.get(key)
  if (!p) {
    p = (async () => {
      const res = await fetch(sound(listen, i))
      if (!res.ok) throw new Error(String(res.status))
      const raw = await res.arrayBuffer()
      const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(raw)
      const d = { audio, bars: peaks(audio) }
      // a visit plays a few games at most, so drop the oldest
      if (kept.size >= 12) kept.delete(kept.keys().next().value!)
      kept.set(key, d)
      return d
    })().finally(() => pending.delete(key))
    pending.set(key, p)
  }
  return p
}

// a key typed in a field belongs to the field
const typing = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null
  return Boolean(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))
}

function Player({
  listen,
  game,
  count,
  index,
  over,
  autoplay,
  onSelect,
  onPlay,
}: {
  // key the sounds are requested with
  listen: string | null
  // sounds are cached under it
  game: string | null
  count: number
  index: number
  over: boolean
  autoplay: boolean
  onSelect: (index: number) => void
  onPlay: (index: number) => void
}) {
  const t = useT()
  const [ready, setReady] = useState<Decoded | null>(null)
  const [failed, setFailed] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [heard, setHeard] = useState<string[]>([])
  const node = useRef<{ src: AudioBufferSourceNode; start: number; gain: GainNode } | null>(null)
  const frame = useRef(0)
  const wave = useRef<HTMLDivElement>(null)
  const wanted = useRef(false)
  const key = game ? `${game}|${index}` : null
  const tabs = Math.max(1, count)

  const moveTo = (at: number) => wave.current?.style.setProperty('--at', String(at))
  const stop = useCallback(() => {
    const n = node.current
    node.current = null
    cancelAnimationFrame(frame.current)
    setPlaying(false)
    moveTo(0)
    if (!n) return
    try {
      const now = n.gain.context.currentTime
      n.gain.gain.cancelScheduledValues(now)
      n.gain.gain.setTargetAtTime(0, now, 0.04)
      n.src.stop(now + 0.2)
    } catch {
      // already over
    }
  }, [])

  const play = useCallback(
    (audio: AudioBuffer, i: number) => {
      const ctx = context()
      if (!ctx) return
      stop()
      void ctx.resume()
      const source = ctx.createBufferSource()
      source.buffer = audio
      const gain = ctx.createGain()
      const now = ctx.currentTime
      const end = now + audio.duration
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(0.9, now + 0.04)
      gain.gain.setValueAtTime(0.9, Math.max(now + 0.05, end - 0.18))
      gain.gain.linearRampToValueAtTime(0, end)
      source.connect(gain).connect(ctx.destination)
      source.start(now)
      const n = { src: source, start: now, gain }
      node.current = n
      setPlaying(true)
      if (game) setHeard((h) => (h.includes(`${game}|${i}`) ? h : [...h, `${game}|${i}`]))
      onPlay(i)
      source.onended = () => {
        if (node.current !== n) return
        node.current = null
        cancelAnimationFrame(frame.current)
        setPlaying(false)
        moveTo(0)
      }
      // progress moves a CSS variable only, so playing never renders
      const tick = () => {
        if (node.current !== n) return
        moveTo(Math.min(1, (ctx.currentTime - n.start) / Math.max(1, audio.duration)))
        frame.current = requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
    },
    [stop, onPlay, game],
  )

  // on a new pick, stop the current sound and play the new one once ready (no gesture needed once audio is on)
  useEffect(() => {
    stop()
    setFailed(false)
    if (!key || !game || !listen || index >= tabs) return setReady(null)
    wanted.current = autoplay
    const known = kept.get(key)
    setReady(known ?? null)
    if (known) {
      if (wanted.current && shared) play(known.audio, index)
      return
    }
    let live = true
    load(listen, game, index).then(
      (d) => {
        if (!live) return
        setReady(d)
        if (wanted.current && shared) play(d.audio, index)
      },
      () => {
        if (live) setFailed(true)
      },
    )
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch on a new sound only, not on a new callback
  }, [key, listen])

  // once a sound was heard, load the others one at a time so switching is instant
  const started = heard.length > 0
  useEffect(() => {
    if (!started || !listen || !game) return
    let live = true
    void (async () => {
      for (let i = 0; i < tabs && live; i++) await load(listen, game, i).catch(() => null)
    })()
    return () => {
      live = false
    }
  }, [started, listen, game, tabs])

  // stop when the page is hidden
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stop()
    }
  }, [stop])

  const toggle = useCallback(() => {
    if (playing) return stop()
    if (ready) play(ready.audio, index)
  }, [playing, ready, play, stop, index])
  const pick = useCallback(
    (i: number) => {
      // a click may unlock audio; the picked sound then plays once ready
      void context()?.resume()
      if (i === index && ready) return toggle()
      onSelect(i)
    },
    [index, ready, toggle, onSelect],
  )
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        toggle()
      } else if (/^[1-4]$/.test(e.key) && Number(e.key) <= tabs) pick(Number(e.key) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, pick, tabs])

  const bars = ready?.bars
  const fresh = !heard.length && ready && !playing
  return (
    <figure className={`eco-view${over ? ' is-over' : ''}`}>
      <div className="eco-frame">
        <button
          type="button"
          className={`eco-play${playing ? ' is-on' : ''}${fresh ? ' is-call' : ''}`}
          onClick={toggle}
          disabled={!ready}
          aria-label={playing ? t('Arrêter le son') : t('Écouter le son {n}', { n: index + 1 })}
          aria-keyshortcuts="Space"
        >
          {!ready && !failed ? <Loader size="sm" /> : <Icon name={playing ? 'i-pause' : 'i-play'} size={26} />}
        </button>
        <div ref={wave} className={`eco-wave${playing ? ' is-playing' : ''}${heard.length ? '' : ' is-idle'}`} aria-hidden="true">
          {Array.from({ length: BARS }, (_, i) => {
            const v = bars ? bars[i] : null
            const pace: CSSProperties = { '--d': `${-((i * 373) % 1800) / 1000}s`, '--n': i }
            return <i key={i} className={v == null ? 'is-off' : undefined} style={v == null ? pace : { ...pace, height: `${Math.round(v * 100)}%` }} />
          })}
          {playing ? <span className="eco-cursor" /> : null}
        </div>
        {failed ? <span className="frg-wait">{t('Le son ne répond pas, recharge la page.')}</span> : null}
        <span className="frg-corners" aria-hidden="true" />
      </div>
      <figcaption className="frg-steps eco-tabs">
        <span className="frg-steps-label">{t('Son {n} sur {max}', { n: index + 1, max: tabs })}</span>
        <span className="eco-tab-row" role="group" aria-label={t('Les sons du vaisseau')}>
          {Array.from({ length: tabs }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`eco-tab${i === index ? ' is-on' : ''}${game && heard.includes(`${game}|${i}`) ? ' is-heard' : ''}`}
              aria-pressed={i === index}
              aria-keyshortcuts={String(i + 1)}
              onClick={() => pick(i)}
            >
              {t('Son {n}', { n: i + 1 })}
            </button>
          ))}
        </span>
      </figcaption>
    </figure>
  )
}

// the page ticks every second for the countdown; memo keeps the player out of it
export const EchoPlayer = memo(Player)
