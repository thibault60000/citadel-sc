import { crafting, datedEvents, guides, guideWindow, missions, trade, wikelo } from '../data'
import type { Mission, MissionTag } from '../missions/types'
import { ZONES } from '../contested/zones'
import { distinct, planRoutes, zones } from '../trade/plan'
import { slugify } from '../wikelo/parse'
import { EVENT_TRACKS, type ActivityDef, type MissionMatch } from './activities'
import { LOOP_HOLDS } from './engine'
import type { Extra, Loop, PlayActivity, PlayMission, Start } from './types'
import { kitFor } from './catalog-kit'
import { nb } from '../ui'
import { intlLocale, t } from '@/i18n/runtime'

// -------------------------------------------------------------- missions --

const missionSystems = (m: Mission) => (m.systems.length ? m.systems : [...new Set(m.places.flatMap((p) => p.match(/^(\w+) System$/)?.[1] ?? []))])

const playMission = (m: Mission, extra?: Partial<PlayMission>): PlayMission => ({
  id: m.id,
  title: t(m.title),
  titleEn: m.titleEn,
  href: `/contracts/${m.id}`,
  minutes: m.minutes ?? 0,
  reward: m.rewardMax ?? m.rewardMin,
  scu: m.haul.reduce((s, h) => s + Math.max(h.min ?? 0, h.max ?? 0), 0),
  tags: m.tags,
  systems: missionSystems(m),
  illegal: m.illegal,
  level: m.difficulty.length ? Math.min(...m.difficulty) : 0,
  ...extra,
})

function matches(m: Mission, x: MissionMatch): boolean {
  const has = (t: MissionTag) => Boolean(m.tags?.includes(t))
  if (x.legal && m.illegal) return false
  if (x.all && !x.all.every(has)) return false
  if (x.any && !x.any.some(has)) return false
  if (x.not?.some(has)) return false
  if (x.title && !x.title.test(m.titleEn)) return false
  return true
}

// best paid per minute, a few per system so every start has some
function careerMissions(x: MissionMatch): PlayMission[] {
  const list = missions()
    .missions.filter((m) => !m.retired && m.category !== 'event' && (m.minutes ?? 0) > 0 && matches(m, x))
    .map((m) => playMission(m))
    .sort((a, b) => (b.reward ?? 0) / b.minutes - (a.reward ?? 0) / a.minutes)
  const per = new Map<string, number>()
  return list.filter((m) => {
    const k = m.systems.join('+') || '-'
    per.set(k, (per.get(k) ?? 0) + 1)
    return per.get(k)! <= 14
  })
}

// ---------------------------------------------------------------- extras --

function extrasFor(spec: ActivityDef['extras']): Extra[] {
  if (spec === 'contested') return ZONES.map((z) => ({ title: t(z.name), text: `${t(z.where)} — ${t(z.summary)}`, href: `/contested-zones/${z.slug}` }))
  if (spec === 'wikelo') {
    const { contracts } = wikelo()
    return contracts
      .filter((c) => !c.reputationMin && c.orders.length <= 3 && c.category !== 'monnaie')
      .sort((a, b) => a.orders.length - b.orders.length)
      .slice(0, 6)
      .map((c) => ({
        title: t(c.name),
        text: t('Apporte {items} → {rewards}', {
          items: c.orders.map((o) => `${o.quantity} ${o.unit === 'x' ? '×' : o.unit} ${o.name}`).join(', '),
          rewards: c.rewards.map((r) => r.name).join(', '),
        }),
        href: `/wikelo/${c.id}`,
      }))
  }
  if (spec === 'materials')
    return crafting()
      .materials.filter((m) => m.spots.length)
      .sort((a, b) => b.usedBy - a.usedBy)
      .slice(0, 8)
      .map((m) => ({
        title: t(m.nameFr),

        text: t('{spots} — sert à {plans}', {
          spots: m.spots
            .slice(0, 3)
            .map((s) => `${s.location} (${s.system}, ${Math.round(s.chance * 100)} %)`)
            .join(', '),
          plans: nb(m.usedBy, 'plan'),
        }),
        href: m.link?.href ?? '/crafting',
      }))
  return []
}

// ----------------------------------------------------------------- loops --

// trade loops for every start and hold size, legal and without outposts
function tradeLoops(all: Start[]): Record<string, Loop[]> {
  const { commodities } = trade()
  const tz = zones(commodities)
  const out: Record<string, Loop[]> = {}
  for (const s of all) {
    const zone =
      tz.find((z) => z.system === s.system && ((z.planet && slugify(z.planet) === s.pos.planet) || (z.place && slugify(z.place) === s.pos.place))) ?? null
    for (const hold of LOOP_HOLDS) {
      const routes = distinct(
        planRoutes(commodities, { hold, system: s.system, zone, autoOnly: true, legalOnly: true }).sort((a, b) => b.perMinute - a.perMinute),
      ).slice(0, 2)
      if (!routes.length) continue
      out[`${s.key}|${hold}`] = routes.map((r) => ({
        label: `${r.commodity} : ${r.from.place} → ${r.to.place}`,
        minutes: r.minutes,
        again: r.again,
        trips: r.trips,
        reward: r.profit,
        cost: r.cost,
        href: `/trade/${r.slug}`,
      }))
    }
  }
  return out
}

// ------------------------------------------------------------- catalogue --

// an activity's editorial texts (activities.ts, in French) are translated before the browser gets them
const tNeed = (n: PlayActivity['need']): PlayActivity['need'] => (n.note ? { ...n, note: t(n.note) } : n)
const tLinks = (links: PlayActivity['links']) => links.map((l) => ({ ...l, label: t(l.label) }))

export function fromDef(d: ActivityDef, all: Start[]): PlayActivity {
  return {
    id: d.id,
    group: d.group,
    icon: d.icon,
    label: t(d.label),
    pitch: t(d.pitch),
    minMinutes: d.minMinutes,
    overhead: d.overhead,
    missions: d.match ? careerMissions(d.match) : [],
    need: tNeed(d.need),
    kit: kitFor(d.kit),
    buyKit: d.kit === 'fps-heavy' || d.kit === 'fps-medium' || d.kit === 'mining-hand',
    extras: extrasFor(d.extras),
    ...(d.mode === 'loop' ? { loops: tradeLoops(all) } : {}),
    steps: d.steps.map((s) => t(s)),
    tips: d.tips.map((s) => t(s)),
    links: tLinks(d.links),
    mode: d.mode,
  }
}

export function eventActivities(now: Date): { list: PlayActivity[]; note: string | null } {
  const g = guides().find((x) => guideWindow(x, now).live)
  if (!g) {
    const next = datedEvents(now).find((e) => e.status !== 'live')
    const date = next ? next.startsAt.toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long', timeZone: 'UTC' }) : null
    return { list: [], note: next ? t('Aucun événement en cours. Prochain : {name}, le {date}.', { name: next.name, date }) : t('Aucun événement en cours.') }
  }
  const w = guideWindow(g, now)
  const byId = new Map(missions().missions.map((m) => [m.id, m]))
  const list = EVENT_TRACKS.flatMap((d): PlayActivity[] => {
    const track = g.tracks.find((x) => x.id === d.track)
    if (!track) return []
    const list = track.contracts.flatMap((c) => {
      const m = c.missionId ? byId.get(c.missionId) : undefined
      if (!m || !m.minutes || m.minutes < 0) return []
      if (d.tags?.any && !d.tags.any.some((x) => m.tags?.includes(x))) return []
      if (d.tags?.not?.some((x) => m.tags?.includes(x))) return []
      const pick = g.picks.find((p) => p.track === d.track && p.contract === c.name)
      return [
        playMission(m, {
          title: t(c.title.replace(/^RSI Disc\. Month : /, '')),
          reward: c.uec ?? m.rewardMax,
          points: c.points,
          required: c.required,
          split: c.split,
          badge: t(pick?.badge) ?? undefined,
          why: t(pick?.why) ?? undefined,
        }),
      ]
    })
    if (!list.length) return []
    return [
      {
        id: `event-${d.key}`,
        group: 'event',
        icon: d.icon,
        label: t(d.label),
        pitch: t(d.pitch),
        minMinutes: d.minMinutes,
        overhead: d.overhead,
        missions: list,
        need: tNeed(d.need),
        kit: kitFor(d.kit),
        buyKit: Boolean(d.kit),
        extras: [],
        steps: d.steps.map((s) => t(s)),
        tips: [...d.tips, ...g.tips.slice(0, 2)].map((s) => t(s)),
        links: [{ href: `/events/guide/${g.key}`, label: t('Guide {name}', { name: g.name }) }, ...tLinks(d.links)],
        event: {
          name: g.name,
          href: `/events/guide/${g.key}`,
          until: (w.until ?? w.endsAt ?? now).toISOString(),
          cap: track.cap,
          tiers: track.tiers.map((x) => x.points),
        },
        mode: 'missions',
      },
    ]
  })
  const end = w.endsAt?.toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long', timeZone: 'UTC' })
  return {
    list,
    note: end
      ? g.endTentative
        ? t('{name}, jusqu’au {end} (date non confirmée).', { name: g.name, end })
        : t('{name}, jusqu’au {end}.', { name: g.name, end })
      : `${g.name}.`,
  }
}
