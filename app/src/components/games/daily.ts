'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useT } from '@/i18n/client'
import { track } from '@/lib/analytics/client'
import { dayKey, shiftDay } from '@/lib/citadle/game'
import { countDay, loadTally, runOf, type Tally } from '@/lib/citadle/store'
import type { Clue } from '@/lib/fragment/game'
import { useBoard } from './board'

// shared state of Écho and Fragment; the server's signed token is the source of truth

interface Row {
  slug: string
  clue: Clue
}
interface DailyGame {
  day: string
  token: string | null
  rows: Row[]
  won: boolean
  gaveUp: boolean
  answer: string | null
  signed: string | null
}
interface Day<Y> {
  day: string
  number: number
  yesterday: Y | null
}
// server reply to a start, guess or give-up, plus the game's own fields (Écho's sounds and hints)
type Answer<G> = { token?: string; clue?: Clue; answer?: string; error?: string; day?: string } & Partial<G>

const post = async <T>(url: string, body: unknown): Promise<{ ok: boolean; status: number; body: T }> => {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  return { ok: res.ok, status: res.status, body: (await res.json().catch(() => ({}))) as T }
}

// one empty list for every render, so `skip` stays the same set
const NO_ROWS: never[] = []

export function useDailyGame<G extends DailyGame, Y>({
  name,
  key,
  off,
  number,
  fresh: freshOf,
  load,
  save,
  start: startBody,
  more,
  record,
  board,
  ranked,
  props,
  onMove,
  onReset,
}: {
  name: 'echo' | 'fragment'
  // the mode in play ('' for a single-mode game); the saved game must match it
  key: string
  // nothing to play yet: no game, no board
  off?: boolean
  number: (day: string) => number
  fresh: (day: string) => G
  load: (day: string) => G
  save: (g: G) => void
  // start body besides `free`
  start: Record<string, unknown>
  // game-specific fields from the server, merged over the game in play
  more?: (body: Answer<G>, base: G) => Partial<G>
  record: string
  board: string
  ranked: boolean
  // added to every tracked event
  props?: Record<string, string>
  // after a guess or a give-up; after a free game started or left
  onMove?: () => void
  onReset?: () => void
}) {
  const t = useT()
  const [info, setInfo] = useState<Day<Y> | null>(null)
  const [game, setGame] = useState<G | null>(null)
  const [free, setFree] = useState<G | null>(null)
  const [tally, setTally] = useState<Tally | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(false)
  const [giveUp, setGiveUp] = useState(false)
  const [tab, setTab] = useState<'today' | 'yesterday'>('today')
  const offline = t('Le serveur ne répond pas, réessaie dans un instant.')

  useEffect(() => setTally(loadTally(record)), [record])

  // the server sets the day (and yesterday's answers); the browser clock fills in meanwhile
  const loadDay = useCallback(async () => {
    const local = dayKey()
    setInfo((i) => i ?? { day: local, number: number(local), yesterday: null })
    try {
      const res = await fetch(`/api/${name}/day`)
      if (res.ok) setInfo((await res.json()) as Day<Y>)
    } catch {
      // offline: the browser's day
    }
  }, [name, number])
  useEffect(() => {
    void loadDay()
  }, [loadDay])
  // pick up a new day while the page stays open
  useEffect(() => {
    const id = setInterval(() => {
      if (info && dayKey() !== info.day) void loadDay()
    }, 5000)
    return () => clearInterval(id)
  }, [info, loadDay])

  const begin = useCallback(
    async (day: string): Promise<G> => {
      const g = freshOf(day)
      try {
        const res = await post<Answer<G>>(`/api/${name}/start`, startBody)
        return { ...g, ...more?.(res.body, g), token: res.body.token ?? null }
      } catch {
        return g
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- freshOf, startBody and more are new each render and follow the key
    [name, key],
  )
  useEffect(() => {
    if (info && (!game || game.day !== info.day || gameKey(game) !== key)) setGame(load(info.day))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load is a new function each render and follows the key
  }, [info, key, game])
  const unstarted = !off && game && !game.token ? `${key}|${game.day}` : null
  useEffect(() => {
    if (!unstarted) return
    const day = unstarted.slice(unstarted.indexOf('|') + 1)
    let live = true
    void begin(day).then((g) => {
      if (live && g.token) setGame((now) => (now && gameKey(now) === key && now.day === day && !now.token ? g : now))
    })
    return () => {
      live = false
    }
  }, [unstarted, begin, key])
  useEffect(() => {
    if (game?.token) save(game)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- save is a new function each render; only a new game is saved
  }, [game])

  const mode: 'daily' | 'free' = free ? 'free' : 'daily'
  const current = free ?? game
  const rows = current?.rows ?? NO_ROWS
  const won = Boolean(current?.won)
  const over = won || Boolean(current?.gaveUp)
  const token = current?.token ?? null
  const skip = useMemo(() => new Set(rows.map((r) => r.slug)), [rows])
  const today = useBoard(board, ranked && !off ? (info?.day ?? null) : null, runOf(game?.token ?? null))
  const yesterday = useBoard(board, ranked && !off && tab === 'yesterday' && info ? shiftDay(info.day, -1) : null, null)
  const reloadToday = today.reload
  const onSigned = useCallback(
    (signed: string) => {
      setGame((g) => (g ? { ...g, signed } : g))
      void reloadToday()
    },
    [reloadToday],
  )
  const event = (what: string, extra?: Parameters<typeof track>[1]) => track(`${name}_${what}` as Parameters<typeof track>[0], { ...props, ...extra })

  // a free game, if one is running, else today's
  const update = (base: G, change: Partial<G>) => (free ? setFree({ ...free, ...change }) : setGame({ ...base, ...change }))
  const finish = (day: string, tries: number | null) => setTally((r) => (r ? countDay(r, day, shiftDay(day, -1), tries, record) : r))

  const guess = async (slug: string) => {
    if (busy || over || !current?.token) return
    setError('')
    setBusy(true)
    try {
      let res = await post<Answer<G>>(`/api/${name}/guess`, { token: current.token, slug })
      let base = current
      // a new day began meanwhile: restart with today's game
      if (!free && res.status === 409 && res.body.error === 'day') {
        const day = res.body.day ?? dayKey()
        setInfo({ day, number: number(day), yesterday: null })
        void loadDay()
        const g = await begin(day)
        if (!g.token) throw new Error('start')
        base = g
        res = await post<Answer<G>>(`/api/${name}/guess`, { token: g.token, slug })
      }
      const body = res.body
      if (!res.ok || !body.token || !body.clue) {
        setError(body.error === 'again' ? t('Tu l’as déjà proposé.') : offline)
        return
      }
      const next = [...base.rows, { slug, clue: body.clue }]
      const found = Boolean(body.answer)
      if (next.length === 1) event('started', { mode, number: info?.number })
      event('guess', { mode, try: next.length, item: slug })
      setFresh(slug)
      onMove?.()
      update(base, { ...more?.(body, base), token: body.token, rows: next, won: found, answer: body.answer ?? null } as Partial<G>)
      if (found) {
        if (!free) {
          finish(base.day, next.length)
          const streak = tally?.last === shiftDay(base.day, -1) ? tally.streak + 1 : 1
          event('won', { mode, tries: next.length, number: info?.number, streak })
          setTimeout(() => void today.reload(), 300)
        } else event('won', { mode, tries: next.length })
        // let the answer show a moment before the dialog
        setTimeout(() => setDialog(true), 1100)
      }
    } catch {
      setError(offline)
    } finally {
      setBusy(false)
    }
  }

  const surrender = async () => {
    setGiveUp(false)
    if (!current?.token) return
    setBusy(true)
    try {
      const res = await post<Answer<G>>(`/api/${name}/guess`, { token: current.token, giveUp: true })
      if (!res.ok || !res.body.answer) throw new Error('refused')
      update(current, { ...more?.(res.body, current), token: res.body.token ?? current.token, gaveUp: true, answer: res.body.answer } as Partial<G>)
      if (!free) finish(current.day, null)
      onMove?.()
      event('gave_up', { mode, tries: rows.length })
      setDialog(true)
    } catch {
      setError(offline)
    } finally {
      setBusy(false)
    }
  }

  const startFree = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await post<Answer<G>>(`/api/${name}/start`, { ...startBody, free: true })
      if (!res.body.token) throw new Error('start')
      const g = freshOf(info?.day ?? dayKey())
      setFree({ ...g, ...more?.(res.body, g), token: res.body.token })
      setFresh(null)
      setDialog(false)
      onReset?.()
      event('free')
    } catch {
      setError(offline)
    } finally {
      setBusy(false)
    }
  }
  const backToDaily = () => {
    setFree(null)
    setFresh(null)
    setDialog(false)
    setError('')
    onReset?.()
  }
  // switching mode loads that mode's daily game
  const leave = () => {
    backToDaily()
    setGiveUp(false)
    setTab('today')
  }
  const reveal = (change: Partial<G>) => current && update(current, change)

  return {
    info,
    game,
    current,
    mode,
    rows,
    won,
    over,
    token,
    skip,
    tally,
    fresh,
    busy,
    error,
    setError,
    dialog,
    setDialog,
    giveUp,
    setGiveUp,
    tab,
    setTab: (k: 'today' | 'yesterday') => {
      if (k === 'yesterday' && tab !== 'yesterday') event('yesterday_viewed')
      setTab(k)
    },
    today,
    yesterday,
    onSigned,
    event,
    guess,
    surrender,
    startFree,
    backToDaily,
    leave,
    reveal,
  }
}

// Fragment saves its mode; '' for single-mode games
const gameKey = (g: DailyGame) => (g as DailyGame & { mode?: string }).mode ?? ''
