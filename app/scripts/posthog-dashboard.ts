// builds the site's PostHog dashboard from the events of src/lib/analytics/events.ts
// rerun after adding insights to lib/posthog-tiles.ts; those already on the dashboard (same name) are left as they are
//
//   POSTHOG_PERSONAL_API_KEY=phx_… POSTHOG_PROJECT_ID=12345 npm run posthog:dashboard
//   (key scopes insight:write and dashboard:write; --dry prints the insights without sending)
import { EVENTS } from '../src/lib/analytics/events'
import { TILES, type Series, type Tile } from './lib/posthog-tiles'

const HOST = process.env.POSTHOG_HOST ?? 'https://eu.posthog.com'
const KEY = process.env.POSTHOG_PERSONAL_API_KEY
const PROJECT = process.env.POSTHOG_PROJECT_ID
const DRY = process.argv.includes('--dry')
const NAME = 'La Citadelle — tableau de bord'

const node = (s: Series) => ({
  kind: 'EventsNode',
  event: s.event,
  name: s.event,
  custom_name: s.name ?? null,
  math: s.math ?? 'total',
  ...(s.math_property ? { math_property: s.math_property, math_property_type: s.math_property_type ?? 'event_properties' } : {}),
  ...(s.where ? { properties: s.where.map((w) => ({ key: w.key, value: w.value, operator: w.operator ?? 'exact', type: 'event' })) } : {}),
})

function query(t: Tile) {
  const dateRange = { date_from: t.from ?? '-30d' }
  const breakdownFilter = t.breakdown ? { breakdown: t.breakdown, breakdown_type: 'event', breakdown_limit: t.limit ?? 15 } : null
  if (t.funnel) {
    return {
      kind: 'InsightVizNode',
      source: {
        kind: 'FunnelsQuery',
        series: t.series.map(node),
        dateRange,
        funnelsFilter: { funnelVizType: 'steps', funnelWindowInterval: 1, funnelWindowIntervalUnit: 'day' },
      },
    }
  }
  return {
    kind: 'InsightVizNode',
    source: {
      kind: 'TrendsQuery',
      series: t.series.map(node),
      interval: t.interval ?? 'day',
      dateRange,
      breakdownFilter,
      trendsFilter: {
        display: t.display ?? 'ActionsLineGraph',
        ...(t.postfix ? { aggregationAxisPostfix: t.postfix } : {}),
        showValuesOnSeries: t.display === 'ActionsBarValue',
      },
    },
  }
}

// a typo in an event name would make an empty chart
for (const t of TILES) for (const s of t.series) if (!(s.event in EVENTS)) throw new Error(`${t.name}: unknown event ${s.event}`)

async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${HOST}/api/projects/${PROJECT}${path}`, {
    method: init?.method ?? 'GET',
    headers: { authorization: `Bearer ${KEY}`, 'content-type': 'application/json' },
    body: init?.body ? JSON.stringify(init.body) : undefined,
  })
  if (!res.ok) throw new Error(`${init?.method ?? 'GET'} ${path} : ${res.status} ${(await res.text()).slice(0, 300)}`)
  return (await res.json()) as T
}

async function main() {
  if (DRY) {
    for (const t of TILES) console.log(JSON.stringify({ name: t.name, description: t.description, query: query(t) }))
    console.log(`${TILES.length} graphiques`)
    return
  }
  if (!KEY || !PROJECT) throw new Error('POSTHOG_PERSONAL_API_KEY and POSTHOG_PROJECT_ID are needed (see ANALYTICS.md)')
  const list = await api<{ results: { id: number; name: string }[] }>(`/dashboards/?limit=200`)
  const dash =
    list.results.find((d) => d.name === NAME) ??
    (await api<{ id: number; name: string }>('/dashboards/', {
      method: 'POST',
      body: {
        name: NAME,
        description:
          'Audience, joueurs qui reviennent, comptes Discord, créations, pages juridiques, flottes, routes, événements, Citadle et outils de La Citadelle (scripts/posthog-dashboard.ts).',
        pinned: true,
      },
    }))
  const full = await api<{ tiles?: { insight?: { name?: string } | null }[] }>(`/dashboards/${dash.id}/`)
  const there = new Set((full.tiles ?? []).map((t) => t.insight?.name).filter(Boolean))
  let made = 0
  for (const t of TILES) {
    if (there.has(t.name)) continue
    await api('/insights/', { method: 'POST', body: { name: t.name, description: t.description, query: query(t), dashboards: [dash.id] } })
    made += 1
    console.log(`+ ${t.name}`)
  }
  console.log(`${NAME}: ${made} chart(s) added, ${there.size} already there · ${HOST}/project/${PROJECT}/dashboard/${dash.id}`)
}

main().catch((e: Error) => {
  console.error(e.message)
  process.exit(1)
})
