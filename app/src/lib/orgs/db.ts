// organisations, server only: tables (created on first use, like the accounts'), the viewer and what their rank
// allows. Every org page and change goes through here
import type { PoolClient } from 'pg'
import { auth, db, ensureReady } from '../account/server'
import { accountsConfigured } from '../account/config'
import { PERMS, type GameLink, type Perm, type Requirement, type Slot } from './model'

let ready: Promise<void> | null = null
export function ensureOrgTables(): Promise<void> {
  ready ??= (async () => {
    await ensureReady()
    await db().query(`
      create table if not exists org (
        id text primary key,
        slug text not null unique,
        name text not null,
        tag text not null default '',
        description text not null default '',
        website text,
        discord text,
        recruiting boolean not null default true,
        logo bytea,
        logo_v integer not null default 0,
        banner bytea,
        banner_v integer not null default 0,
        owner_id text not null references "user"(id),
        created_at timestamptz not null default now()
      );
      create table if not exists org_rank (
        id text primary key,
        org_id text not null references org(id) on delete cascade,
        name text not null,
        position integer not null,
        perms text[] not null default '{}',
        founder boolean not null default false
      );
      create index if not exists org_rank_org on org_rank(org_id, position);
      create table if not exists org_member (
        org_id text not null references org(id) on delete cascade,
        user_id text not null references "user"(id) on delete cascade,
        rank_id text not null references org_rank(id),
        share_fleet boolean not null default true,
        share_blueprints boolean not null default true,
        joined_at timestamptz not null default now(),
        primary key (org_id, user_id)
      );
      create index if not exists org_member_user on org_member(user_id);
      create table if not exists org_invite (
        code text primary key,
        org_id text not null references org(id) on delete cascade,
        created_by text references "user"(id) on delete set null,
        expires_at timestamptz,
        max_uses integer,
        uses integer not null default 0,
        created_at timestamptz not null default now()
      );
      create table if not exists org_event (
        id text primary key,
        org_id text not null references org(id) on delete cascade,
        title text not null,
        kind text not null,
        starts_at timestamptz not null,
        ends_at timestamptz,
        description text not null default '',
        place jsonb,
        game_event text,
        requirements jsonb not null default '[]',
        slots jsonb not null default '[]',
        cancelled boolean not null default false,
        created_by text references "user"(id) on delete set null,
        created_at timestamptz not null default now()
      );
      create index if not exists org_event_org on org_event(org_id, starts_at);
      create table if not exists org_event_rsvp (
        event_id text not null references org_event(id) on delete cascade,
        user_id text not null references "user"(id) on delete cascade,
        status text not null,
        slot text,
        updated_at timestamptz not null default now(),
        primary key (event_id, user_id)
      );
      create table if not exists org_request (
        id text primary key,
        org_id text not null references org(id) on delete cascade,
        title text not null,
        item jsonb,
        quantity numeric not null,
        unit text not null,
        note text not null default '',
        urgent boolean not null default false,
        due date,
        status text not null default 'open',
        created_by text references "user"(id) on delete set null,
        created_at timestamptz not null default now()
      );
      create index if not exists org_request_org on org_request(org_id, status);
      create table if not exists org_contribution (
        id text primary key,
        request_id text not null references org_request(id) on delete cascade,
        user_id text not null references "user"(id) on delete cascade,
        quantity numeric not null,
        status text not null default 'pledged',
        validated_by text references "user"(id) on delete set null,
        created_at timestamptz not null default now()
      );
      create index if not exists org_contribution_request on org_contribution(request_id);
      create table if not exists org_activity (
        id bigserial primary key,
        org_id text not null references org(id) on delete cascade,
        user_id text references "user"(id) on delete set null,
        kind text not null,
        data jsonb not null default '{}',
        at timestamptz not null default now()
      );
      create index if not exists org_activity_org on org_activity(org_id, at desc);
    `)
  })().catch((e) => {
    ready = null
    throw e
  })
  return ready
}

export interface Viewer {
  id: string
  name: string
}

// null without accounts on this server or when signed out
export async function viewer(headers: Headers): Promise<Viewer | null> {
  if (!accountsConfigured()) return null
  try {
    // the account tables are checked once per server instance before any session is read
    await ensureReady()
    const s = await auth().api.getSession({ headers })
    if (!s) return null
    await ensureOrgTables()
    return { id: s.user.id, name: s.user.name }
  } catch (e) {
    // the player then looks signed out; the log says why (database down, table that cannot be made)
    console.error('orgs: viewer', e)
    return null
  }
}

export interface OrgRow {
  id: string
  slug: string
  name: string
  tag: string
  description: string
  website: string | null
  discord: string | null
  logoV: number
  bannerV: number
  ownerId: string
  createdAt: Date
}
const ORG_COLS = `o.id, o.slug, o.name, o.tag, o.description, o.website, o.discord,
  case when o.logo is null then 0 else o.logo_v end as "logoV", case when o.banner is null then 0 else o.banner_v end as "bannerV",
  o.owner_id as "ownerId", o.created_at as "createdAt"`

interface RankRow {
  id: string
  name: string
  position: number
  perms: Perm[]
  founder: boolean
}

interface Membership {
  org: OrgRow
  rank: RankRow
  shareFleet: boolean
  shareBlueprints: boolean
}

export async function orgBySlug(slug: string): Promise<OrgRow | null> {
  const { rows } = await db().query<OrgRow>(`select ${ORG_COLS} from org o where o.slug = $1`, [slug])
  return rows[0] ?? null
}

export async function membership(orgId: string, userId: string): Promise<Omit<Membership, 'org'> | null> {
  const { rows } = await db().query<{
    id: string
    name: string
    position: number
    perms: string[]
    founder: boolean
    shareFleet: boolean
    shareBlueprints: boolean
  }>(
    `select r.id, r.name, r.position, r.perms, r.founder, m.share_fleet as "shareFleet", m.share_blueprints as "shareBlueprints"
     from org_member m join org_rank r on r.id = m.rank_id where m.org_id = $1 and m.user_id = $2`,
    [orgId, userId],
  )
  const r = rows[0]
  if (!r) return null
  return {
    rank: {
      id: r.id,
      name: r.name,
      position: r.position,
      founder: r.founder,
      perms: r.founder ? [...PERMS] : (r.perms.filter((p) => (PERMS as readonly string[]).includes(p)) as Perm[]),
    },
    shareFleet: r.shareFleet,
    shareBlueprints: r.shareBlueprints,
  }
}

// the page's org and the visitor's place in it (null when not a member)
export async function orgContext(slug: string, headers: Headers) {
  const me = await viewer(headers)
  if (!me) return { me: null, org: null, member: null } as const
  const org = await orgBySlug(slug)
  if (!org) return { me, org: null, member: null } as const
  const m = await membership(org.id, me.id)
  return { me, org, member: m ? { ...m, org } : null } as const
}

export const can = (m: Pick<Membership, 'rank'> | null, p: Perm) => Boolean(m && (m.rank.founder || m.rank.perms.includes(p)))

export async function myOrgs(userId: string) {
  const { rows } = await db().query<OrgRow & { rankName: string; members: number }>(
    `select ${ORG_COLS}, r.name as "rankName", (select count(*)::int from org_member x where x.org_id = o.id) as members
     from org_member m join org o on o.id = m.org_id join org_rank r on r.id = m.rank_id
     where m.user_id = $1 order by o.name`,
    [userId],
  )
  return rows
}

// a player's organisations at a glance (dashboard, account): rank, size, next event, open requests
export async function myOrgsGlance(userId: string) {
  const { rows } = await db().query<{
    slug: string
    name: string
    tag: string
    logoV: number
    rankName: string
    members: number
    requests: number
    eventId: string | null
    eventTitle: string | null
    eventAt: Date | null
  }>(
    `select o.slug, o.name, o.tag, case when o.logo is null then 0 else o.logo_v end as "logoV", r.name as "rankName",
       (select count(*)::int from org_member x where x.org_id = o.id) as members,
       (select count(*)::int from org_request q where q.org_id = o.id and q.status = 'open') as requests,
       e.id as "eventId", e.title as "eventTitle", e.starts_at as "eventAt"
     from org_member m join org o on o.id = m.org_id join org_rank r on r.id = m.rank_id
     left join lateral (select id, title, starts_at from org_event where org_id = o.id and not cancelled and starts_at >= now() - interval '3 hours'
       order by starts_at limit 1) e on true
     where m.user_id = $1 order by e.starts_at nulls last, o.name`,
    [userId],
  )
  return rows
}

interface MemberRow {
  userId: string
  name: string
  rankId: string
  rankName: string
  position: number
  founder: boolean
  shareFleet: boolean
  shareBlueprints: boolean
  joinedAt: Date
}
export async function members(orgId: string) {
  const { rows } = await db().query<MemberRow>(
    `select m.user_id as "userId", u.name, r.id as "rankId", r.name as "rankName", r.position, r.founder,
       m.share_fleet as "shareFleet", m.share_blueprints as "shareBlueprints", m.joined_at as "joinedAt"
     from org_member m join "user" u on u.id = m.user_id join org_rank r on r.id = m.rank_id
     where m.org_id = $1 order by r.position, lower(u.name)`,
    [orgId],
  )
  return rows
}

export async function ranks(orgId: string): Promise<(RankRow & { count: number })[]> {
  const { rows } = await db().query<RankRow & { count: number }>(
    `select r.id, r.name, r.position, r.perms, r.founder, (select count(*)::int from org_member m where m.rank_id = r.id) as count
     from org_rank r where r.org_id = $1 order by r.position`,
    [orgId],
  )
  return rows.map((r) => ({ ...r, perms: r.founder ? [...PERMS] : (r.perms.filter((p) => (PERMS as readonly string[]).includes(p)) as Perm[]) }))
}

export interface EventRow {
  id: string
  title: string
  kind: string
  startsAt: Date
  endsAt: Date | null
  description: string
  place: GameLink | null
  gameEvent: string | null
  requirements: Requirement[]
  slots: Slot[]
  cancelled: boolean
  createdBy: string | null
  creatorName: string | null
  yes: number
  maybe: number
}
const EVENT_COLS = `e.id, e.title, e.kind, e.starts_at as "startsAt", e.ends_at as "endsAt", e.description, e.place, e.game_event as "gameEvent",
  e.requirements, e.slots, e.cancelled, e.created_by as "createdBy", u.name as "creatorName",
  (select count(*)::int from org_event_rsvp r where r.event_id = e.id and r.status = 'yes') as yes,
  (select count(*)::int from org_event_rsvp r where r.event_id = e.id and r.status = 'maybe') as maybe`

export async function events(orgId: string, which: 'upcoming' | 'past', limit = 50) {
  const { rows } = await db().query<EventRow>(
    `select ${EVENT_COLS} from org_event e left join "user" u on u.id = e.created_by
     where e.org_id = $1 and ${which === 'upcoming' ? `coalesce(e.ends_at, e.starts_at + interval '3 hours') >= now()` : `coalesce(e.ends_at, e.starts_at + interval '3 hours') < now()`}
     order by e.starts_at ${which === 'upcoming' ? 'asc' : 'desc'} limit $2`,
    [orgId, limit],
  )
  return rows
}

export async function eventById(orgId: string, id: string) {
  const { rows } = await db().query<EventRow>(
    `select ${EVENT_COLS} from org_event e left join "user" u on u.id = e.created_by where e.org_id = $1 and e.id = $2`,
    [orgId, id],
  )
  return rows[0] ?? null
}

export async function rsvps(eventId: string) {
  const { rows } = await db().query<{ userId: string; name: string; status: string; slot: string | null }>(
    `select r.user_id as "userId", u.name, r.status, r.slot from org_event_rsvp r join "user" u on u.id = r.user_id
     where r.event_id = $1 order by r.updated_at`,
    [eventId],
  )
  return rows
}

export interface RequestRow {
  id: string
  title: string
  item: GameLink | null
  quantity: number
  unit: string
  note: string
  urgent: boolean
  due: string | null
  status: string
  createdBy: string | null
  creatorName: string | null
  createdAt: Date
  delivered: number
  pledged: number
}
export async function requests(orgId: string, status: 'open' | 'finished') {
  const { rows } = await db().query<RequestRow>(
    `select q.id, q.title, q.item, q.quantity::float8 as quantity, q.unit, q.note, q.urgent, to_char(q.due, 'YYYY-MM-DD') as due, q.status,
       q.created_by as "createdBy", u.name as "creatorName", q.created_at as "createdAt",
       coalesce((select sum(c.quantity) from org_contribution c where c.request_id = q.id and c.status = 'delivered'), 0)::float8 as delivered,
       coalesce((select sum(c.quantity) from org_contribution c where c.request_id = q.id and c.status = 'pledged'), 0)::float8 as pledged
     from org_request q left join "user" u on u.id = q.created_by
     where q.org_id = $1 and ${status === 'open' ? `q.status = 'open'` : `q.status <> 'open'`}
     order by q.urgent desc, q.due asc nulls last, q.created_at desc limit 100`,
    [orgId],
  )
  return rows
}

export async function contributions(requestIds: string[]) {
  if (!requestIds.length) return []
  const { rows } = await db().query<{ id: string; requestId: string; userId: string; name: string; quantity: number; status: string }>(
    `select c.id, c.request_id as "requestId", c.user_id as "userId", u.name, c.quantity::float8 as quantity, c.status
     from org_contribution c join "user" u on u.id = c.user_id where c.request_id = any($1) order by c.created_at`,
    [requestIds],
  )
  return rows
}

// who brought the most this month (delivered contributions)
export async function topContributors(orgId: string) {
  const { rows } = await db().query<{ name: string; count: number }>(
    `select u.name, count(*)::int as count from org_contribution c join org_request q on q.id = c.request_id join "user" u on u.id = c.user_id
     where q.org_id = $1 and c.status = 'delivered' and c.created_at > now() - interval '30 days'
     group by u.name order by count desc, u.name limit 5`,
    [orgId],
  )
  return rows
}

export async function invites(orgId: string) {
  const { rows } = await db().query<{ code: string; expiresAt: Date | null; maxUses: number | null; uses: number; byName: string | null }>(
    `select i.code, i.expires_at as "expiresAt", i.max_uses as "maxUses", i.uses, u.name as "byName"
     from org_invite i left join "user" u on u.id = i.created_by
     where i.org_id = $1 and (i.expires_at is null or i.expires_at > now()) and (i.max_uses is null or i.uses < i.max_uses)
     order by i.created_at desc`,
    [orgId],
  )
  return rows
}

export interface ActivityRow {
  name: string | null
  kind: string
  data: Record<string, string | number>
  at: Date
}
export async function activity(orgId: string, limit = 12) {
  const { rows } = await db().query<ActivityRow>(
    `select u.name, a.kind, a.data, a.at from org_activity a left join "user" u on u.id = a.user_id where a.org_id = $1 order by a.at desc limit $2`,
    [orgId, limit],
  )
  return rows
}

export async function log(c: PoolClient | null, orgId: string, userId: string | null, kind: string, data: Record<string, string | number> = {}) {
  await (c ?? db()).query('insert into org_activity (org_id, user_id, kind, data) values ($1, $2, $3, $4)', [orgId, userId, kind, JSON.stringify(data)])
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await db().connect()
  try {
    await c.query('begin')
    const out = await fn(c)
    await c.query('commit')
    return out
  } catch (e) {
    await c.query('rollback').catch(() => {})
    throw e
  } finally {
    c.release()
  }
}

// account documents (src/lib/account/sync.ts) of the members who share them
export async function sharedDocs(orgId: string) {
  const { rows } = await db().query<{ userId: string; name: string; shareFleet: boolean; shareBlueprints: boolean; doc: unknown }>(
    `select m.user_id as "userId", u.name, m.share_fleet as "shareFleet", m.share_blueprints as "shareBlueprints", d.doc
     from org_member m join "user" u on u.id = m.user_id left join user_data d on d.user_id = m.user_id
     where m.org_id = $1 and (m.share_fleet or m.share_blueprints)`,
    [orgId],
  )
  return rows
}

export async function userDoc(userId: string): Promise<unknown> {
  const { rows } = await db().query<{ doc: unknown }>('select doc from user_data where user_id = $1', [userId])
  return rows[0]?.doc ?? null
}
