import Link from '@/components/link'
import { Section } from '@/components/section'
import { missions, reputationsFr } from '@/lib/data'
import type { GuidePlan as Plan } from '@/lib/guides/content/types'
import { nb, num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import '@/styles/guide-plan.css'

// a contract by its english title, linked to its page, with where it is taken
function Contract({ title }: { title: string }) {
  const m = missions().missions.find((x) => !x.retired && x.titleEn.trim() === title)
  if (!m) return <b className="gp-name">{title}</b>
  // some titles carry their route after a bar
  const shown = (t(m.title) ?? title).split(' | ')[0]
  return (
    <span className="gp-name">
      <Link className="ilink" href={`/contracts/${m.id}`} title={title}>
        {shown}
      </Link>
      {shown !== title ? <small>{title}</small> : null}
      <span className="gp-src">{m.board ? 'Guild Contracts' : 'mobiGlas'}</span>
    </span>
  )
}

export function GuidePlan({ plan }: { plan: Plan }) {
  const fr = reputationsFr()
  return (
    <>
      <Section id="ranks" title={t('1. Les trois rangs à atteindre')} intro={t('Il te les faut tous les trois pour que le contrat final s’ouvre.')}>
        <ul className="gp-goals">
          {plan.goals.map((g) => (
            <li key={g.slug} className="panel gp-goal">
              <h3>
                <Link className="ilink" href={`/contracts/reputations#${g.slug}`}>
                  {g.faction}
                </Link>
              </h3>
              <b className="gp-points">
                {num(g.points)} <small>{t('points')}</small>
              </b>
              <p title={g.rank}>{t(fr.ranks[g.rank] ?? g.rank)}</p>
              <span className="gp-gauge" role="img" aria-label={t('Rang {n} sur {total}', { n: g.step, total: g.steps })}>
                {Array.from({ length: g.steps }, (_, i) => (
                  <i key={i} className={i < g.step ? 'on' : undefined} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="reputation" title={t('2. Gagner la réputation')} intro={t('Sur les tableaux, la portée d’un contrat dit jusqu’où il t’envoie.')}>
        <dl className="gp-scopes">
          {plan.scopes.map((s) => (
            <div key={s.name}>
              <dt>{s.name}</dt>
              <dd>{t(s.text)}</dd>
            </div>
          ))}
        </dl>
        {plan.routes.map((r) => (
          <article key={r.title} className={`panel gp-route${r.instead ? ' gp-route--instead' : ''}`}>
            <header>
              <div>
                <h3>{t(r.title)}</h3>
                <p>{t(r.intro)}</p>
              </div>
              <b className="gp-total">
                {nb(
                  r.jobs.reduce((n, j) => n + j.runs, 0),
                  'contrat',
                )}
              </b>
            </header>
            <ol>
              {r.jobs.map((j) => (
                <li key={j.contracts[0]}>
                  <b className="gp-runs">{j.runs}×</b>
                  <div className="gp-job">
                    {j.contracts.map((c) => (
                      <Contract key={c} title={c} />
                    ))}
                    <p>
                      <span className="chip">{j.scope}</span> {t(j.text)}
                    </p>
                  </div>
                  <ul className="gp-gains">
                    <li>
                      <b>+{num(j.guild)}</b> {r.guild}
                    </li>
                    <li>
                      <b>+{num(j.faction[1])}</b> {j.faction[0]}
                    </li>
                  </ul>
                </li>
              ))}
            </ol>
          </article>
        ))}
      </Section>
    </>
  )
}
