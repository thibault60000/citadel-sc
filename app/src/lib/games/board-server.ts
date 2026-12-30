// daily game boards (Citadle, Fragment ships, gear and places, Écho), one table per game. Players who found the
// day's game sign it and are ranked by tries then time
import { NextResponse } from 'next/server'
import { accountsConfigured } from '@/lib/account/config'
import { cleanName, dayKey, isDayKey, shiftDay } from '@/lib/citadle/game'
import { json } from '@/lib/api/respond'

const boardOpen = () => accountsConfigured()

// table names come only from here, never from player text
type ScoreTable = 'citadle_scores' | 'fragment_scores' | 'fragment_gear_scores' | 'fragment_places_scores' | 'echo_scores'

const tables = new Map<ScoreTable, Promise<void>>()
async function ensureScores(table: ScoreTable): Promise<void> {
  const { db, ensureReady } = await import('@/lib/account/server')
  let ready = tables.get(table)
  if (!ready) {
    ready = (async () => {
      await ensureReady()
      await db().query(
        `create table if not exists ${table} (
           day date not null,
           run text not null,
           user_id text references "user"(id) on delete cascade,
           name text not null,
           tries integer not null,
           created_at timestamptz not null default now(),
           primary key (day, run)
         )`,
      )
      await db().query(`create unique index if not exists ${table}_user on ${table} (day, user_id) where user_id is not null`)
      await db().query(`create unique index if not exists ${table}_name on ${table} (day, lower(name)) where user_id is null`)
      await db().query(`create index if not exists ${table}_rank on ${table} (day, tries, created_at)`)
    })().catch((e) => {
      tables.delete(table)
      throw e
    })
    tables.set(table, ready)
  }
  return ready
}

// what a signed token says (a found game, its day, run and tries); null for anything else
export interface Win {
  day: string
  run: string
  tries: number
}

interface BoardGame {
  table: ScoreTable
  secret: () => string
  win: (token: unknown) => Win | null
}

const TOP = 50

async function session(req: Request): Promise<{ id: string; name: string } | null> {
  const { auth } = await import('@/lib/account/server')
  const s = await auth().api.getSession({ headers: req.headers })
  return s ? { id: s.user.id, name: s.user.name } : null
}

// a game finished just before midnight can still be signed on the board a little after
const recent = (day: string) => day === dayKey() || day === shiftDay(dayKey(), -1)

// GET returns a day's board (top, the player's line, how many found it, best score). POST signs a found game
// with a signed-in player's Discord pseudo, else the name they give; tries come from the signed token, never
// from the browser
export function boardRoutes(game: BoardGame) {
  async function get(req: Request) {
    if (!boardOpen()) return json({ open: false, entries: [], total: 0 })
    const url = new URL(req.url)
    const day = isDayKey(url.searchParams.get('day')) ? url.searchParams.get('day')! : dayKey()
    const run = url.searchParams.get('run') ?? ''
    await ensureScores(game.table)
    const { db } = await import('@/lib/account/server')
    const { rows } = await db().query(
      `select run, name, tries, user_id is not null as member, created_at from ${game.table} where day = $1 order by tries, created_at limit 5000`,
      [day],
    )
    type Line = { run: string | null; name: string; tries: number; member: boolean; at: number }
    const real: Line[] = rows.map((r: { run: string; name: string; tries: number; member: boolean; created_at: Date }) => ({
      ...r,
      at: new Date(r.created_at).getTime(),
    }))
    const all = real.sort((x, y) => x.tries - y.tries || x.at - y.at)
    // equal tries and time share a place, as rank() would
    let place = 0
    const ranked = all.map((r, i) => {
      if (!i || r.tries !== all[i - 1].tries || r.at !== all[i - 1].at) place = i + 1
      return { ...r, rank: place }
    })
    const view = (r: Line & { rank: number }) => ({
      rank: r.rank,
      name: r.name,
      tries: r.tries,
      member: r.member,
      at: new Date(r.at).toISOString(),
      ...(run && r.run === run ? { me: true } : {}),
    })
    const mine = run ? ranked.find((r) => r.run === run) : undefined
    const average = all.length ? Math.round((all.reduce((n, r) => n + r.tries, 0) / all.length) * 10) / 10 : null
    return json({ open: true, day, entries: ranked.slice(0, TOP).map(view), total: ranked.length, average, me: mine ? view(mine) : null })
  }

  async function post(req: Request) {
    if (!boardOpen()) return json({ error: 'closed' }, 404)
    let body: { token?: unknown; name?: unknown }
    try {
      body = await req.json()
    } catch {
      return json({ error: 'json' }, 400)
    }
    const won = game.win(body.token)
    if (!won || !recent(won.day)) return json({ error: 'token' }, 400)
    const who = await session(req)
    const name = who ? (cleanName(who.name) ?? 'Pilote') : cleanName(body.name)
    if (!name) return json({ error: 'name' }, 400)
    await ensureScores(game.table)
    const { db } = await import('@/lib/account/server')
    try {
      await db().query(`insert into ${game.table} (day, run, user_id, name, tries) values ($1, $2, $3, $4, $5)`, [
        won.day,
        won.run,
        who?.id ?? null,
        name,
        won.tries,
      ])
    } catch (e) {
      const constraint = (e as { constraint?: string }).constraint ?? ''
      if (constraint === `${game.table}_pkey`) return json({ error: 'done' }, 409)
      if (constraint === `${game.table}_user`) return json({ error: 'member' }, 409)
      if (constraint === `${game.table}_name`) return json({ error: 'taken' }, 409)
      throw e
    }
    return json({ ok: true, name, day: won.day })
  }

  // when the database does not answer the game goes on, only the board is missing
  const safe = (fn: (req: Request) => Promise<NextResponse>) => async (req: Request) => {
    try {
      return await fn(req)
    } catch {
      return json({ error: 'unavailable' }, 503)
    }
  }
  return { GET: safe(get), POST: safe(post) }
}
