// Citadelle MFD Social Relay API (friends by code, presence, party invites, shard-scoped beacons, danger reports)
import { NextResponse } from 'next/server'

interface PlayerRecord {
  code: string
  handle: string
  shard: string | null
  location: string | null
  ship: string | null
  appearOffline: boolean
  acceptRequests: boolean
  lastSeen: number
  friends: Set<string>
  partyId: string | null
}

interface PendingRequest {
  id: string
  fromCode: string
  fromHandle: string
  toCode: string
  at: number
}

interface PartyInviteRecord {
  id: string
  fromCode: string
  fromHandle: string
  toCode: string
  partyId: string
  at: number
}

interface BeaconRecord {
  id: string
  kind: 'medical' | 'combat' | 'mining' | 'fuel'
  fromCode: string
  fromHandle: string
  shard: string
  location: string
  note: string
  coords: [number, number, number] | null
  at: number
  helpers: { code: string; handle: string; accepted: boolean }[]
}

interface DangerRecord {
  id: string
  kind: 'interdiction' | 'pirates' | 'pvp' | 'camp'
  location: string
  shard: string
  by: string
  at: number
}

interface SocialStore {
  players: Map<string, PlayerRecord>
  requests: PendingRequest[]
  invites: PartyInviteRecord[]
  beacons: BeaconRecord[]
  dangers: DangerRecord[]
}

const g = globalThis as unknown as {
  __citSocial?: SocialStore
}

const store: SocialStore = (g.__citSocial ??= {
  players: new Map<string, PlayerRecord>(),
  requests: [],
  invites: [],
  beacons: [],
  dangers: [],
})

const ONLINE_MS = 90_000
const INVITE_TTL = 25_000
const BEACON_TTL = 30 * 60_000
const DANGER_TTL = 20 * 60_000

function prune(now: number) {
  store.invites = store.invites.filter((i) => now - i.at < INVITE_TTL)
  store.beacons = store.beacons.filter((b) => now - b.at < BEACON_TTL)
  store.dangers = store.dangers.filter((d) => now - d.at < DANGER_TTL)
}

function cleanCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const c = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
  return c.length >= 6 && c.length <= 20 ? c : null
}

function cleanText(raw: unknown, max = 80): string {
  return typeof raw === 'string' ? raw.trim().slice(0, max) : ''
}

function snapshot(code: string, now: number) {
  prune(now)
  const me = store.players.get(code)
  const friends = me
    ? [...me.friends]
        .map((fc) => store.players.get(fc))
        .filter((p): p is PlayerRecord => !!p)
        .map((p) => {
          const online = !p.appearOffline && now - p.lastSeen < ONLINE_MS
          return {
            code: p.code,
            handle: p.handle,
            online,
            ship: online ? p.ship : null,
            location: online ? p.location : null,
            shard: online ? p.shard : null,
            inParty: online && !!p.partyId,
          }
        })
        .sort((a, b) => Number(b.online) - Number(a.online) || a.handle.localeCompare(b.handle))
    : []

  const requests = store.requests.filter((r) => r.toCode === code).map((r) => ({ id: r.id, fromCode: r.fromCode, fromHandle: r.fromHandle, at: r.at }))

  const invites = store.invites
    .filter((i) => i.toCode === code)
    .map((i) => ({ id: i.id, fromCode: i.fromCode, fromHandle: i.fromHandle, partyId: i.partyId, at: i.at }))

  const party = me?.partyId
    ? [...store.players.values()]
        .filter((p) => p.partyId === me.partyId && now - p.lastSeen < ONLINE_MS * 3)
        .map((p) => ({ code: p.code, handle: p.handle, ship: p.ship, location: p.location, you: p.code === code }))
    : []

  const myShard = me?.shard ?? null
  const beacons = store.beacons.filter((b) => !myShard || b.shard === myShard || b.fromCode === code).slice(0, 20)
  const dangers = store.dangers.filter((d) => !myShard || d.shard === myShard).slice(0, 20)

  return {
    code,
    friends,
    requests,
    invites,
    party,
    beacons,
    dangers,
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const code = cleanCode(url.searchParams.get('code'))
  if (!code) return NextResponse.json({ error: 'code requis' }, { status: 400 })
  return NextResponse.json(snapshot(code, Date.now()))
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'json invalide' }, { status: 400 })
  }
  const now = Date.now()
  prune(now)
  const action = cleanText(body.action, 32)
  const code = cleanCode(body.code)
  if (!code) return NextResponse.json({ error: 'code requis' }, { status: 400 })

  let me = store.players.get(code)
  if (!me) {
    me = {
      code,
      handle: cleanText(body.handle, 40) || code,
      shard: null,
      location: null,
      ship: null,
      appearOffline: false,
      acceptRequests: true,
      lastSeen: now,
      friends: new Set(),
      partyId: null,
    }
    store.players.set(code, me)
  }
  me.lastSeen = now
  if (typeof body.handle === 'string' && body.handle.trim()) me.handle = cleanText(body.handle, 40)

  if (action === 'heartbeat') {
    me.shard = cleanText(body.shard, 64) || me.shard
    me.location = cleanText(body.location, 80) || null
    me.ship = cleanText(body.ship, 64) || null
    if (typeof body.appearOffline === 'boolean') me.appearOffline = body.appearOffline
    if (typeof body.acceptRequests === 'boolean') me.acceptRequests = body.acceptRequests
  } else if (action === 'friend_request') {
    const targetCode = cleanCode(body.targetCode)
    if (!targetCode || targetCode === code) return NextResponse.json({ error: 'Code ami invalide' }, { status: 400 })
    const target = store.players.get(targetCode)
    if (!target) return NextResponse.json({ error: 'Pilote introuvable avec ce code' }, { status: 404 })
    if (!target.acceptRequests) return NextResponse.json({ error: 'Ce pilote n’accepte pas les demandes' }, { status: 403 })
    if (!me.friends.has(targetCode) && !store.requests.some((r) => r.fromCode === code && r.toCode === targetCode)) {
      store.requests.push({ id: `fr-${now}-${Math.random().toString(36).slice(2, 6)}`, fromCode: code, fromHandle: me.handle, toCode: targetCode, at: now })
    }
  } else if (action === 'friend_respond') {
    const id = cleanText(body.id, 40)
    const accept = body.accept === true
    const idx = store.requests.findIndex((r) => r.id === id && r.toCode === code)
    if (idx >= 0) {
      const [reqItem] = store.requests.splice(idx, 1)
      if (accept) {
        me.friends.add(reqItem.fromCode)
        store.players.get(reqItem.fromCode)?.friends.add(code)
      }
    }
  } else if (action === 'friend_remove') {
    const targetCode = cleanCode(body.targetCode)
    if (targetCode) {
      me.friends.delete(targetCode)
      store.players.get(targetCode)?.friends.delete(code)
    }
  } else if (action === 'party_invite') {
    const targetCode = cleanCode(body.targetCode)
    if (targetCode && targetCode !== code) {
      me.partyId ??= `p-${now.toString(36)}`
      store.invites = store.invites.filter((i) => !(i.fromCode === code && i.toCode === targetCode))
      store.invites.push({
        id: `inv-${now}-${Math.random().toString(36).slice(2, 6)}`,
        fromCode: code,
        fromHandle: me.handle,
        toCode: targetCode,
        partyId: me.partyId,
        at: now,
      })
    }
  } else if (action === 'party_respond') {
    const id = cleanText(body.id, 40)
    const accept = body.accept === true
    const idx = store.invites.findIndex((i) => i.id === id && i.toCode === code)
    if (idx >= 0) {
      const [inv] = store.invites.splice(idx, 1)
      if (accept) me.partyId = inv.partyId
    }
  } else if (action === 'party_leave') {
    me.partyId = null
  } else if (action === 'beacon_create') {
    const kind = (['medical', 'combat', 'mining', 'fuel'] as const).find((k) => k === body.kind) ?? 'medical'
    const coords = Array.isArray(body.coords) && body.coords.length === 3 ? (body.coords.map(Number) as [number, number, number]) : null
    me.partyId ??= `b-${now.toString(36)}`
    store.beacons.unshift({
      id: `bk-${now}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      fromCode: code,
      fromHandle: me.handle,
      shard: me.shard ?? 'unknown',
      location: cleanText(body.location, 80) || me.location || 'Position inconnue',
      note: cleanText(body.note, 120),
      coords,
      at: now,
      helpers: [],
    })
  } else if (action === 'beacon_offer') {
    const id = cleanText(body.id, 40)
    const bk = store.beacons.find((b) => b.id === id)
    if (bk && bk.fromCode !== code && !bk.helpers.some((h) => h.code === code)) {
      bk.helpers.push({ code, handle: me.handle, accepted: false })
    }
  } else if (action === 'beacon_accept') {
    const id = cleanText(body.id, 40)
    const helperCode = cleanCode(body.helperCode)
    const bk = store.beacons.find((b) => b.id === id && b.fromCode === code)
    const helper = bk?.helpers.find((h) => h.code === helperCode)
    if (bk && helper) {
      helper.accepted = true
      const hp = store.players.get(helper.code)
      if (hp && me.partyId) hp.partyId = me.partyId
    }
  } else if (action === 'danger_report') {
    const kind = (['interdiction', 'pirates', 'pvp', 'camp'] as const).find((k) => k === body.kind) ?? 'pirates'
    store.dangers.unshift({
      id: `dg-${now}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      location: cleanText(body.location, 80) || me.location || 'Secteur inconnu',
      shard: me.shard ?? 'unknown',
      by: me.handle,
      at: now,
    })
  }

  return NextResponse.json(snapshot(code, now))
}
