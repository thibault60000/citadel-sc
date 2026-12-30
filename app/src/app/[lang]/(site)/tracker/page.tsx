import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/icon'
import { isAdmin } from '@/lib/account/admin'
import { gameBuilds, overrides, qualityReports, updatesLog } from '@/lib/data'
import {
  ago,
  ageSpan,
  refreshed,
  clock,
  dayLabel,
  duration,
  health,
  nextRefresh,
  nextRun,
  relDay,
  scheduleDelay,
  sourceViews,
  type Registered,
  stamp,
  TIER_LABEL,
  TIER_SHORT,
  TIERS,
  TRIGGER,
} from '@/lib/updates/monitor'
import type { RunLog, Tier } from '@/lib/updates/types'
import { readData } from '@/lib/data-dir'
import { siteOwner } from '@/lib/site-rules'
import { Section } from '@/components/section'
import { BuildTile } from './build-tile'
import { CrossCheckPanel } from './cross-check'
import { Run } from './run'
import { Diff, num, plural, Tile } from './shared'
import { SourceCard } from './source-card'
import '@/styles/page-suivi.css'

// admin only (checked in src/proxy.ts and here), not linked, not indexed
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Suivi des données', robots: { index: false, follow: false } }

const TIER_WHAT: Record<Tier, string> = {
  live: 'Ce qui bouge en continu : prix, stocks, contrats, dates d’événements, leaks.',
  daily: 'Le reste du site : vaisseaux, équipement, carte, minage, fabrication, guides d’événements.',
  weekly: 'Ce qui change rarement : soutes, Wikelo, fiches des commodités, photos des vaisseaux.',
}

export default async function SuiviPage() {
  if (!(await isAdmin(await headers()))) notFound()
  const now = new Date()
  const repo = siteOwner().depot ?? ''
  const LINKS = { pr: `${repo}/pulls?q=is%3Apr+is%3Aopen+head%3Adonnees%2Fauto`, data: `${repo}/commits/main/data` }
  const log = updatesLog()
  const manual = overrides()
  const quality = qualityReports()
  const builds = gameBuilds()
  // the data repository writes its list of sources next to the data
  const views = sourceViews(readData<Registered[]>('sources.json', []), log, now)
  const state = health(views, log, now)
  const label = (id: string) => views.find((v) => v.id === id)?.label ?? id
  const last = log.lastRun
  const tracked = views.filter((v) => v.state)
  const fine = tracked.filter((v) => v.tone === 'green').length
  const down = views.filter((v) => v.tone === 'red' || v.tone === 'amber').length
  const next = TIERS.map((t) => ({ tier: t, at: nextRun(t, now) })).filter((x) => x.at)
  const soonest = nextRefresh('live', now)
  const delay = scheduleDelay(log.history)
  const day = log.history.filter((r) => now.getTime() - new Date(r.at).getTime() <= 24 * 3_600_000)
  const dayOk = day.flatMap((r) => r.steps).filter(refreshed)
  const sum = { added: 0, removed: 0, changed: 0 }
  for (const s of dayOk) {
    sum.added += s.added
    sum.removed += s.removed
    sum.changed += s.changed
  }
  const dayTotal = sum.added + sum.removed + sum.changed
  const alerts = state.alerts.filter((a) => a.tone !== 'muted')
  const waiting = state.alerts.filter((a) => a.tone === 'muted')

  // grouped by day (Paris time)
  const runs = log.history.slice(0, 40)
  const days: { key: string; runs: RunLog[] }[] = []
  for (const r of runs) {
    const key = relDay(r.at, now)
    if (days[days.length - 1]?.key === key) days[days.length - 1].runs.push(r)
    else days.push({ key, runs: [r] })
  }

  return (
    <>
      <header className="page-head page-head-row" data-quiet>
        <div>
          <p className="eyebrow">Coulisses</p>
          <h1>Suivi des données</h1>
          <p>
            Chaque source se rafraîchit toute seule, à son rythme. Une source qui renvoie des données suspectes garde sa version précédente, et chaque passage
            qui change quelque chose met à jour une pull request, jamais fusionnée d’office : elle porte la revue du contrôle qualité.
          </p>
        </div>
        <div className="page-head-actions">
          <a className="btn" href={LINKS.data} target="_blank" rel="noopener noreferrer">
            Historique des données <Icon name="i-ext" size={14} />
          </a>
          <a className="btn btn--ghost" href={LINKS.pr} target="_blank" rel="noopener noreferrer">
            Pull request en cours <Icon name="i-ext" size={14} />
          </a>
        </div>
      </header>

      <section className={`panel sv-health sv-health--${state.tone}`} aria-labelledby="sv-health-title">
        <div className="sv-health-head">
          <span className="sv-health-icon" aria-hidden="true">
            <Icon name={state.tone === 'green' ? 'i-check' : 'i-alert'} size={24} />
          </span>
          <div>
            <h2 id="sv-health-title">{state.title}</h2>
            <p>
              {last ? (
                <>
                  Dernier passage {ago(last.at, now)}, {relDay(last.at, now)} à {clock(last.at)} : {TIER_LABEL[last.tier].toLowerCase()},{' '}
                  {TRIGGER[last.trigger] ?? last.trigger}, {duration(last.seconds)}.{' '}
                </>
              ) : (
                'Le rafraîchissement automatique n’a encore rien écrit. '
              )}
              {state.stuck
                ? `Aucun passage depuis ${ageSpan(state.stuck)} alors qu’il en faut un toutes les 3 h : le relevé automatique est peut-être arrêté.`
                : alerts.length
                  ? 'Le détail est juste en dessous.'
                  : 'Toutes les sources répondent et rien ne paraît figé.'}
            </p>
          </div>
        </div>

        <ul className="glance-grid sv-tiles">
          <Tile icon="i-db" label="Sources à jour" tone={down ? 'amber' : 'green'}>
            <p className="gl-value">
              <b>{fine}</b>
              <small>sur {views.length}</small>
            </p>
            <div className="gl-meter" aria-hidden="true">
              <i className="gl-fill sv-fill" style={{ width: `${views.length ? Math.max(3, (fine / views.length) * 100) : 0}%` }} />
            </div>
            <p className="gl-detail">
              {down ? plural(down, 'en panne ou rejetée', 'en panne ou rejetées') : 'aucune en panne'}
              {waiting.length ? ` · ${num(waiting.length)} en attente d’un premier passage` : ''}
            </p>
          </Tile>
          <Tile icon="i-clock" label="Dernier passage" tone={state.stuck ? 'red' : undefined}>
            <p className="gl-value">
              {last ? <small>il y a</small> : null}
              <b>{last ? ageSpan(now.getTime() - new Date(last.at).getTime()) : '—'}</b>
            </p>
            {last ? (
              <p className="gl-detail">
                {stamp(last.at)} · {TIER_SHORT[last.tier]} · {TRIGGER[last.trigger] ?? last.trigger} · {duration(last.seconds)}
              </p>
            ) : null}
          </Tile>
          <Tile icon="i-event" label="Prochain passage">
            <p className="gl-value">
              {soonest ? <small>dans</small> : null}
              <b>{soonest ? ageSpan(soonest.at.getTime() - now.getTime()) : '—'}</b>
              {soonest ? <small>à {clock(soonest.at)}</small> : null}
            </p>
            <ul className="sv-next">
              {next.map((n) => (
                <li key={n.tier}>
                  <span>{TIER_SHORT[n.tier]}</span>
                  <b>
                    {relDay(n.at!, now)} {clock(n.at!)}
                  </b>
                </li>
              ))}
            </ul>
            {delay !== null && delay > 5 * 60_000 ? <p className="gl-detail">GitHub les lance en général avec {ageSpan(delay)} de retard</p> : null}
          </Tile>
          <Tile icon="i-swap" label="Changements sur 24 h" tone={dayTotal ? 'cyan' : undefined}>
            <p className="gl-value">
              <b>{num(dayTotal)}</b>
              <small>sur {plural(day.length, 'passage')}</small>
            </p>
            <p className="gl-detail">
              <Diff s={sum} />
            </p>
          </Tile>
          <BuildTile b={log.build} file={builds} />
          <Tile icon="i-news" label="Descriptions en attente" tone={log.proseMissing ? 'amber' : 'green'}>
            <p className="gl-value">
              <b>{num(log.proseMissing)}</b>
              <small>à rédiger</small>
            </p>
            <p className="gl-detail">masquées sur le site tant qu’elles ne sont pas écrites avec nos mots</p>
          </Tile>
          <Tile icon="i-wrench" label="Corrections manuelles" tone={manual.length ? 'amber' : 'green'}>
            <p className="gl-value">
              <b>{manual.length}</b>
              <small>active{manual.length > 1 ? 's' : ''}</small>
            </p>
            <p className="gl-detail">{manual.length ? 'à surveiller : un passage peut les écraser' : 'tout vient tel quel des sources'}</p>
          </Tile>
        </ul>

        <p className="sv-links">
          <a href={LINKS.pr} target="_blank" rel="noopener noreferrer">
            Pull request « Mise à jour des données » <Icon name="i-ext" size={12} />
          </a>
          <a href={LINKS.data} target="_blank" rel="noopener noreferrer">
            Historique des données <Icon name="i-ext" size={12} />
          </a>
        </p>
        {waiting.length ? (
          <details className="sv-waiting">
            <summary>
              {plural(waiting.length, 'source attend', 'sources attendent')} leur premier passage <Icon name="i-chevron" size={12} />
            </summary>
            <ul>
              {waiting.map((a, i) => (
                <li key={i}>
                  <a href={`#src-${a.id}`}>{a.label}</a> <span className="muted">· {a.title}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      {alerts.length ? (
        <section className="section sv-alerts-sec" aria-labelledby="sv-alerts">
          <div className="section-head">
            <div>
              <h2 id="sv-alerts">À regarder</h2>
              <p className="guided">Ce qui demande un coup d’œil, le plus grave d’abord.</p>
            </div>
          </div>
          <ul className="sv-alerts">
            {[...alerts.filter((a) => a.tone === 'red'), ...alerts.filter((a) => a.tone === 'amber')].map((a, i) => (
              <li key={i} className={`sv-flag sv-flag--${a.tone}`}>
                <Icon name={a.tone === 'red' ? 'i-alert' : 'i-clock'} size={16} />
                <div>
                  <b>
                    <a href={`#src-${a.id}`}>{a.label}</a> · {a.title}
                  </b>
                  {a.text ? <p>{a.text}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Section
        aria-labelledby="sv-sources"
        titleId="sv-sources"
        title="Sources"
        intro={
          <>
            <span className="chip mini chip--green">Officiel RSI</span> vient du jeu ou de robertsspaceindustries.com lui-même,{' '}
            <span className="chip mini chip--cyan">Communautaire</span> d’un outil tenu par des joueurs : c’est la quasi-totalité du site, et le seul moyen
            d’avoir ce que RSI ne publie jamais lui-même.
          </>
        }
      >
        {TIERS.map((t) => {
          const group = views.filter((v) => v.tier === t)
          if (!group.length) return null
          const nx = nextRefresh(t, now)
          const ok = group.filter((v) => v.tone === 'green').length
          return (
            <div key={t} className="sv-tier">
              <div className="sv-tier-head">
                <h3>{TIER_LABEL[t]}</h3>
                <span className={`chip mini ${ok === group.length ? 'chip--green' : ''}`}>
                  {ok}/{group.length} à jour
                </span>
                {nx ? (
                  <span className="chip mini">
                    <Icon name="i-clock" size={11} /> prochain : {relDay(nx.at, now)} {clock(nx.at)}
                  </span>
                ) : null}
                <p className="muted">{TIER_WHAT[t]}</p>
              </div>
              <div className="sv-grid">
                {group.map((v) => (
                  <div key={v.id} id={`src-${v.id}`} className="sv-anchor">
                    <SourceCard v={v} now={now} q={quality[v.id]} />
                  </div>
                ))}
              </div>
            </div>
          )
        })}
        <p className="sv-legend muted">
          <span>
            <i className="sv-cell sv-cell--cyan" /> des changements
          </span>
          <span>
            <i className="sv-cell sv-cell--green" /> rien de neuf
          </span>
          <span>
            <i className="sv-cell sv-cell--amber" /> rejeté
          </span>
          <span>
            <i className="sv-cell sv-cell--red" /> en panne
          </span>
          <span>
            <i className="sv-cell sv-cell--muted" /> sauté
          </span>
        </p>
      </Section>

      {quality.ships?.crossCheck ? <CrossCheckPanel x={quality.ships.crossCheck} /> : null}

      <Section
        aria-labelledby="sv-runs"
        titleId="sv-runs"
        title="Derniers passages"
        intro={
          log.history.length
            ? `${plural(log.history.length, 'passage gardé', 'passages gardés')} depuis le ${dayLabel(log.history[log.history.length - 1].at)}${log.history.length > runs.length ? `, les ${runs.length} derniers ici` : ''} : ouvre-en un pour voir ce que chaque source a fait.`
            : 'Aucun passage enregistré pour l’instant.'
        }
      >
        <div className="sv-timeline">
          {days.map((d, di) => (
            <div key={d.key} className="sv-day">
              <h3 className="sv-day-head">{d.key}</h3>
              <ol>
                {d.runs.map((r, ri) => (
                  <Run key={r.at} r={r} now={now} open={di === 0 && ri === 0} label={label} />
                ))}
              </ol>
            </div>
          ))}
        </div>
      </Section>

      <Section
        aria-labelledby="sv-manual"
        titleId="sv-manual"
        title="Corrections manuelles"
        intro="Une valeur corrigée à la main (à la main) par-dessus ce qu’une source renvoie, quand la source se trompe. Tant que le script de la source n’apprend pas l’exception, le prochain passage peut l’écraser sans prévenir : c’est arrivé une fois à la photo de l’Invictus Launch Week."
      >
        {manual.length ? (
          <ul className="sv-manual">
            {manual.map((o, i) => (
              <li key={i} className="panel">
                <div>
                  <b>{label(o.source)}</b>
                  <span className="chip mini">{o.by === 'manuel' ? 'Manuel' : 'Auto'}</span>
                  <span className="muted">
                    {stamp(o.at)} · {ago(o.at, now)}
                  </span>
                </div>
                <p>{o.note}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sv-flag sv-flag--green">
            <Icon name="i-check" size={16} />
            <span>Aucune : tout ce qui est affiché vient tel quel des sources automatiques.</span>
          </p>
        )}
      </Section>
    </>
  )
}
