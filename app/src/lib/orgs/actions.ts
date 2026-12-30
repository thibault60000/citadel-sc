// every org change is checked here (who asks, their rank, the rank of whom it touches). The api (src/app/api/orgs)
// only reads the request and calls these. Server only
import { db } from '../account/server'
import { can, log, membership, orgBySlug, tx, type Viewer } from './db'
import {
  cleanLink,
  cleanRequirements,
  cleanSlots,
  cleanTag,
  cleanUrl,
  isEventKind,
  isPerm,
  isRsvp,
  isUnit,
  line,
  newId,
  ORG_LIMITS,
  PERMS,
  slugify,
  text,
  type Perm,
} from './model'

export class OrgError extends Error {
  constructor(
    public code: string,
    public status = 400,
  ) {
    super(code)
  }
}
const fail = (code: string, status = 400): never => {
  throw new OrgError(code, status)
}

type Body = Record<string, unknown>

// ------------------------------------------------------------------ create --
export async function createOrg(me: Viewer, body: Body) {
  const name = line(body.name, ORG_LIMITS.name)
  if (name.length < 3) fail('name')
  const tag = cleanTag(body.tag)
  if (tag.length < 2) fail('tag')
  const { rows: own } = await db().query<{ n: number }>('select count(*)::int as n from org where owner_id = $1', [me.id])
  if (own[0].n >= 5) fail('too-many')
  // slugs taken by the pages and apis next to the orgs (/orgs/new, /api/orgs/mine…)
  const base = ['new', 'join', 'mine', 'dev-login'].includes(slugify(name)) ? `${slugify(name)}-orga` : slugify(name)
  let slug = base
  for (let i = 2; (await db().query('select 1 from org where slug = $1', [slug])).rowCount; i += 1) slug = `${base}-${i}`
  const id = newId()
  await tx(async (c) => {
    await c.query(`insert into org (id, slug, name, tag, description, website, discord, owner_id) values ($1, $2, $3, $4, $5, $6, $7, $8)`, [
      id,
      slug,
      name,
      tag,
      text(body.description, ORG_LIMITS.description),
      cleanUrl(body.website),
      cleanUrl(body.discord, true),
      me.id,
    ])
    // starting ranks are founder, officers and members (the last is where newcomers land)
    const founder = newId()
    await c.query(`insert into org_rank (id, org_id, name, position, perms, founder) values ($1, $2, 'Fondateur', 0, $3, true)`, [founder, id, [...PERMS]])
    await c.query(`insert into org_rank (id, org_id, name, position, perms) values ($1, $2, 'Officier', 1, $3)`, [
      newId(),
      id,
      ['invite', 'kick', 'events', 'requests', 'validate'],
    ])
    await c.query(`insert into org_rank (id, org_id, name, position, perms) values ($1, $2, 'Membre', 2, '{}')`, [newId(), id])
    await c.query('insert into org_member (org_id, user_id, rank_id) values ($1, $2, $3)', [id, me.id, founder])
    await log(c, id, me.id, 'created', { name })
  })
  return { slug }
}

// ------------------------------------------------------------------ join --
export async function joinByCode(me: Viewer, code: string) {
  return tx(async (c) => {
    const { rows } = await c.query<{ orgId: string; slug: string }>(
      `select i.org_id as "orgId", o.slug from org_invite i join org o on o.id = i.org_id
       where i.code = $1 and (i.expires_at is null or i.expires_at > now()) and (i.max_uses is null or i.uses < i.max_uses) for update of i`,
      [code],
    )
    const inv = rows[0] ?? fail('invite', 404)
    const already = await c.query('select 1 from org_member where org_id = $1 and user_id = $2', [inv.orgId, me.id])
    if (already.rowCount) return { slug: inv.slug }
    const { rows: low } = await c.query<{ id: string }>('select id from org_rank where org_id = $1 and not founder order by position desc limit 1', [inv.orgId])
    await c.query('insert into org_member (org_id, user_id, rank_id) values ($1, $2, $3)', [inv.orgId, me.id, low[0].id])
    await c.query('update org_invite set uses = uses + 1 where code = $1', [code])
    await log(c, inv.orgId, me.id, 'joined')
    return { slug: inv.slug }
  })
}

// ------------------------------------------------------------------ one organisation --
// `act` names the action, the rest of the body carries its values
export async function orgAction(me: Viewer, slug: string, act: string, body: Body) {
  const org = (await orgBySlug(slug)) ?? fail('org', 404)
  const m = (await membership(org.id, me.id)) ?? fail('member', 403)
  const need = (p: Perm) => (can(m, p) ? null : fail('perm', 403))
  // a rank strictly under the asker's (the founder is above every other)
  const below = (position: number) => m.rank.founder || position > m.rank.position
  const rankOf = async (id: unknown) => {
    const { rows } = await db().query<{ id: string; position: number; founder: boolean; perms: string[]; name: string }>(
      'select id, position, founder, perms, name from org_rank where org_id = $1 and id = $2',
      [org.id, typeof id === 'string' ? id : ''],
    )
    return rows[0] ?? fail('rank', 404)
  }
  const memberOf = async (userId: unknown) => {
    const { rows } = await db().query<{ userId: string; position: number; founder: boolean; name: string }>(
      `select m.user_id as "userId", r.position, r.founder, u.name from org_member m join org_rank r on r.id = m.rank_id join "user" u on u.id = m.user_id
       where m.org_id = $1 and m.user_id = $2`,
      [org.id, typeof userId === 'string' ? userId : ''],
    )
    return rows[0] ?? fail('target', 404)
  }

  switch (act) {
    // ---------------------------------------------------------- identity
    case 'update': {
      need('edit')
      const name = line(body.name, ORG_LIMITS.name)
      const tag = cleanTag(body.tag)
      if (name.length < 3) fail('name')
      if (tag.length < 2) fail('tag')
      await db().query('update org set name = $2, tag = $3, description = $4, website = $5, discord = $6 where id = $1', [
        org.id,
        name,
        tag,
        text(body.description, ORG_LIMITS.description),
        cleanUrl(body.website),
        cleanUrl(body.discord, true),
      ])
      await log(null, org.id, me.id, 'updated')
      return { ok: true }
    }
    case 'delete': {
      if (!m.rank.founder) fail('perm', 403)
      if (line(body.confirm, 60) !== org.name) fail('confirm')
      await db().query('delete from org where id = $1', [org.id])
      return { ok: true, gone: true }
    }
    case 'transfer': {
      if (!m.rank.founder) fail('perm', 403)
      const t = await memberOf(body.userId)
      if (t.userId === me.id) fail('target')
      await tx(async (c) => {
        const { rows } = await c.query<{ id: string }>('select id from org_rank where org_id = $1 and not founder order by position asc limit 1', [org.id])
        await c.query('update org_member set rank_id = $3 where org_id = $1 and user_id = $2', [org.id, me.id, rows[0].id])
        await c.query('update org_member set rank_id = $3 where org_id = $1 and user_id = $2', [org.id, t.userId, m.rank.id])
        await c.query('update org set owner_id = $2 where id = $1', [org.id, t.userId])
        await log(c, org.id, me.id, 'transferred', { to: t.name })
      })
      return { ok: true }
    }

    // ---------------------------------------------------------- membership
    case 'leave': {
      if (m.rank.founder) fail('founder-leave')
      await db().query('delete from org_member where org_id = $1 and user_id = $2', [org.id, me.id])
      await log(null, org.id, me.id, 'left')
      return { ok: true, gone: true }
    }
    case 'share': {
      await db().query('update org_member set share_fleet = $3, share_blueprints = $4 where org_id = $1 and user_id = $2', [
        org.id,
        me.id,
        body.fleet === true,
        body.blueprints === true,
      ])
      return { ok: true }
    }
    case 'kick': {
      need('kick')
      const t = await memberOf(body.userId)
      if (t.founder || t.userId === me.id || !below(t.position)) fail('perm', 403)
      await db().query('delete from org_member where org_id = $1 and user_id = $2', [org.id, t.userId])
      await log(null, org.id, me.id, 'kicked', { name: t.name })
      return { ok: true }
    }
    case 'set-rank': {
      need('ranks')
      const t = await memberOf(body.userId)
      const r = await rankOf(body.rankId)
      if (t.founder || r.founder || t.userId === me.id || !below(t.position) || !below(r.position)) fail('perm', 403)
      await db().query('update org_member set rank_id = $3 where org_id = $1 and user_id = $2', [org.id, t.userId, r.id])
      await log(null, org.id, me.id, 'promoted', { name: t.name, rank: r.name })
      return { ok: true }
    }

    // ---------------------------------------------------------- ranks
    case 'rank-create': {
      need('ranks')
      const name = line(body.name, 30)
      if (!name) fail('name')
      const { rows } = await db().query<{ n: number; max: number }>('select count(*)::int as n, max(position) as max from org_rank where org_id = $1', [org.id])
      if (rows[0].n >= 12) fail('too-many')
      await db().query('insert into org_rank (id, org_id, name, position, perms) values ($1, $2, $3, $4, $5)', [newId(), org.id, name, rows[0].max + 1, []])
      return { ok: true }
    }
    case 'rank-update': {
      need('ranks')
      const r = await rankOf(body.rankId)
      if (r.founder || !below(r.position)) fail('perm', 403)
      const name = line(body.name, 30) || r.name
      // nobody gives a right they do not have themselves
      const perms = Array.isArray(body.perms) ? [...new Set(body.perms.filter(isPerm))].filter((p) => can(m, p)) : r.perms
      await db().query('update org_rank set name = $3, perms = $4 where org_id = $1 and id = $2', [org.id, r.id, name, perms])
      return { ok: true }
    }
    case 'rank-move': {
      need('ranks')
      const r = await rankOf(body.rankId)
      if (r.founder || !below(r.position)) fail('perm', 403)
      const up = body.dir === 'up'
      await tx(async (c) => {
        const { rows } = await c.query<{ id: string; position: number; founder: boolean }>(
          `select id, position, founder from org_rank where org_id = $1 and position ${up ? '<' : '>'} $2 order by position ${up ? 'desc' : 'asc'} limit 1`,
          [org.id, r.position],
        )
        const other = rows[0]
        if (!other || other.founder || !below(other.position)) return
        await c.query('update org_rank set position = $2 where id = $1', [r.id, other.position])
        await c.query('update org_rank set position = $2 where id = $1', [other.id, r.position])
      })
      return { ok: true }
    }
    case 'rank-delete': {
      need('ranks')
      const r = await rankOf(body.rankId)
      if (r.founder || !below(r.position)) fail('perm', 403)
      await tx(async (c) => {
        const { rows } = await c.query<{ id: string }>(
          'select id from org_rank where org_id = $1 and id <> $2 and not founder order by position desc limit 1',
          [org.id, r.id],
        )
        // the last rank under the founder's stays: newcomers need one
        if (!rows[0]) fail('last-rank')
        await c.query('update org_member set rank_id = $2 where rank_id = $1', [r.id, rows[0].id])
        await c.query('delete from org_rank where id = $1', [r.id])
      })
      return { ok: true }
    }

    // ---------------------------------------------------------- invitations
    case 'invite': {
      need('invite')
      const days = [1, 7, 30, 0].includes(Number(body.days)) ? Number(body.days) : 7
      const uses = [1, 5, 10, 25, 0].includes(Number(body.uses)) ? Number(body.uses) : 0
      const { rows } = await db().query<{ n: number }>(
        `select count(*)::int as n from org_invite where org_id = $1 and (expires_at is null or expires_at > now()) and (max_uses is null or uses < max_uses)`,
        [org.id],
      )
      if (rows[0].n >= 20) fail('too-many')
      const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('')
      await db().query(
        `insert into org_invite (code, org_id, created_by, expires_at, max_uses) values ($1, $2, $3, ${days ? `now() + interval '${days} days'` : 'null'}, $4)`,
        [code, org.id, me.id, uses || null],
      )
      return { ok: true, code }
    }
    case 'invite-revoke': {
      need('invite')
      await db().query('delete from org_invite where org_id = $1 and code = $2', [org.id, line(body.code, 20)])
      return { ok: true }
    }

    // ---------------------------------------------------------- events
    case 'event-save': {
      need('events')
      const title = line(body.title, ORG_LIMITS.eventTitle)
      if (title.length < 3) fail('title')
      const starts = new Date(String(body.startsAt))
      if (Number.isNaN(starts.getTime())) fail('date')
      const endsRaw = body.endsAt ? new Date(String(body.endsAt)) : null
      const ends = endsRaw && !Number.isNaN(endsRaw.getTime()) && endsRaw > starts ? endsRaw : null
      const values = [
        title,
        isEventKind(body.kind) ? body.kind : 'autre',
        starts,
        ends,
        text(body.description, ORG_LIMITS.eventText),
        JSON.stringify(cleanLink(body.place)),
        line(body.gameEvent, 80) || null,
        JSON.stringify(cleanRequirements(body.requirements)),
        JSON.stringify(cleanSlots(body.slots)),
      ]
      if (typeof body.id === 'string' && body.id) {
        const res = await db().query(
          `update org_event set title = $3, kind = $4, starts_at = $5, ends_at = $6, description = $7, place = $8, game_event = $9, requirements = $10, slots = $11
           where org_id = $1 and id = $2`,
          [org.id, body.id, ...values],
        )
        if (!res.rowCount) fail('event', 404)
        return { ok: true, id: body.id }
      }
      const id = newId()
      await db().query(
        `insert into org_event (id, org_id, title, kind, starts_at, ends_at, description, place, game_event, requirements, slots, created_by)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [id, org.id, ...values, me.id],
      )
      await log(null, org.id, me.id, 'event', { title, id })
      return { ok: true, id }
    }
    case 'event-cancel': {
      need('events')
      await db().query('update org_event set cancelled = $3 where org_id = $1 and id = $2', [org.id, line(body.id, 20), body.cancelled !== false])
      return { ok: true }
    }
    case 'event-delete': {
      need('events')
      await db().query('delete from org_event where org_id = $1 and id = $2', [org.id, line(body.id, 20)])
      return { ok: true }
    }
    case 'rsvp': {
      const id = line(body.id, 20)
      const { rows } = await db().query<{ slots: { id: string; size: number }[]; cancelled: boolean }>(
        'select slots, cancelled from org_event where org_id = $1 and id = $2',
        [org.id, id],
      )
      const ev = rows[0] ?? fail('event', 404)
      if (ev.cancelled) fail('cancelled')
      if (body.status === null) {
        await db().query('delete from org_event_rsvp where event_id = $1 and user_id = $2', [id, me.id])
        return { ok: true }
      }
      if (!isRsvp(body.status)) fail('status')
      let slot = typeof body.slot === 'string' ? body.slot : null
      const def = ev.slots.find((s) => s.id === slot)
      if (!def || body.status === 'no') slot = null
      if (def && def.size > 0 && body.status === 'yes') {
        const { rows: taken } = await db().query<{ n: number }>(
          `select count(*)::int as n from org_event_rsvp where event_id = $1 and slot = $2 and status = 'yes' and user_id <> $3`,
          [id, slot, me.id],
        )
        if (taken[0].n >= def.size) fail('slot-full')
      }
      await db().query(
        `insert into org_event_rsvp (event_id, user_id, status, slot) values ($1, $2, $3, $4)
         on conflict (event_id, user_id) do update set status = $3, slot = $4, updated_at = now()`,
        [id, me.id, body.status, slot],
      )
      return { ok: true }
    }

    // ---------------------------------------------------------- requests
    case 'request-save': {
      need('requests')
      const item = cleanLink(body.item)
      const title = line(body.title, ORG_LIMITS.requestTitle) || item?.t || ''
      if (!title) fail('title')
      const quantity = Math.round(Number(body.quantity) * 100) / 100
      if (!(quantity > 0 && quantity <= 1e9)) fail('quantity')
      const unit = isUnit(body.unit) ? body.unit : 'u'
      const due = typeof body.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.due) ? body.due : null
      const values = [title, JSON.stringify(item), quantity, unit, text(body.note, ORG_LIMITS.requestNote), body.urgent === true, due]
      if (typeof body.id === 'string' && body.id) {
        const res = await db().query(
          'update org_request set title = $3, item = $4, quantity = $5, unit = $6, note = $7, urgent = $8, due = $9 where org_id = $1 and id = $2',
          [org.id, body.id, ...values],
        )
        if (!res.rowCount) fail('request', 404)
        return { ok: true, id: body.id }
      }
      const id = newId()
      await db().query(
        'insert into org_request (id, org_id, title, item, quantity, unit, note, urgent, due, created_by) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
        [id, org.id, ...values, me.id],
      )
      await log(null, org.id, me.id, 'request', { title })
      return { ok: true, id }
    }
    case 'request-status': {
      need('requests')
      const status = body.status === 'done' || body.status === 'closed' ? body.status : 'open'
      await db().query('update org_request set status = $3 where org_id = $1 and id = $2', [org.id, line(body.id, 20), status])
      return { ok: true }
    }
    case 'request-delete': {
      need('requests')
      await db().query('delete from org_request where org_id = $1 and id = $2', [org.id, line(body.id, 20)])
      return { ok: true }
    }
    case 'contribute': {
      const id = line(body.id, 20)
      const quantity = Math.round(Number(body.quantity) * 100) / 100
      if (!(quantity > 0 && quantity <= 1e9)) fail('quantity')
      const { rows } = await db().query<{ title: string; unit: string }>(
        `select title, unit from org_request where org_id = $1 and id = $2 and status = 'open'`,
        [org.id, id],
      )
      const q = rows[0] ?? fail('request', 404)
      const { rows: mine } = await db().query<{ n: number }>(
        `select count(*)::int as n from org_contribution where request_id = $1 and user_id = $2 and status = 'pledged'`,
        [id, me.id],
      )
      if (mine[0].n >= 5) fail('too-many')
      await db().query('insert into org_contribution (id, request_id, user_id, quantity) values ($1, $2, $3, $4)', [newId(), id, me.id, quantity])
      await log(null, org.id, me.id, 'pledged', { title: q.title, quantity, unit: q.unit })
      return { ok: true }
    }
    case 'contribution': {
      const cid = line(body.id, 20)
      const { rows } = await db().query<{ userId: string; status: string; title: string; quantity: number; unit: string }>(
        `select c.user_id as "userId", c.status, q.title, c.quantity::float8 as quantity, q.unit from org_contribution c join org_request q on q.id = c.request_id
         where c.id = $1 and q.org_id = $2`,
        [cid, org.id],
      )
      const c = rows[0] ?? fail('contribution', 404)
      if (body.op === 'cancel') {
        // the contributor takes back their own promise; an officer removes any
        if (c.userId !== me.id && !can(m, 'validate')) fail('perm', 403)
        await db().query('delete from org_contribution where id = $1', [cid])
        return { ok: true }
      }
      need('validate')
      const delivered = body.op === 'deliver'
      await db().query('update org_contribution set status = $2, validated_by = $3 where id = $1', [
        cid,
        delivered ? 'delivered' : 'pledged',
        delivered ? me.id : null,
      ])
      if (delivered) {
        const { rows: who } = await db().query<{ name: string }>('select name from "user" where id = $1', [c.userId])
        await log(null, org.id, c.userId, 'delivered', { title: c.title, quantity: c.quantity, unit: c.unit, by: who[0]?.name ?? '' })
      }
      return { ok: true }
    }
  }
  return fail('action')
}
