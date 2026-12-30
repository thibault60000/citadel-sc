import Link from '@/components/link'
import { PlanNumber, PlanStep } from '@/components/blueprint-sheet'
import { Icon } from '@/components/icon'
import { Block } from '@/components/page-layout'
import type { MissionTag } from '@/lib/missions/types'
import type { Blueprint, CraftMission } from '@/lib/crafting/types'
import { gameName } from '@/lib/game-name'
import { nb, num, TAGS } from '@/lib/ui'
import { t } from '@/i18n/runtime'

// before « see the others »
const FIRST_CONTRACTS = 4

function Contract({ m }: { m: CraftMission }) {
  const tags = m.tags
    .slice(0, 3)
    .map((tag) => t(TAGS[tag as MissionTag]?.label ?? tag))
    .join(' · ')
  return (
    <li>
      <Link href={`/contracts/${m.id}`} className="bpx-contract">
        <span className="bpx-contract-main">
          <b>{t(m.title)}</b>
          <span>{[m.contractor && t(m.contractor), m.type && t(m.type)].filter(Boolean).join(' · ')}</span>
        </span>
        {tags ? <span className="bpx-contract-tags">{tags}</span> : null}
        {m.reward ? (
          <span className="bpx-contract-pay">
            {num(m.reward)} <small>aUEC</small>
          </span>
        ) : null}
        <Icon name="i-chevron" size={14} className="bpx-contract-go" />
      </Link>
    </li>
  )
}

export function GetPlan({ b, plan, parent, starter, planWord }: { b: Blueprint; plan: Blueprint; parent?: Blueprint; starter: boolean; planWord: string }) {
  return (
    <Block id="plan" label={t('Obtenir le plan')}>
      <section className="bpx-step" id="plan" aria-labelledby="plan-title">
        <header className="bpx-step-head">
          <PlanNumber slug={b.slug} starter={starter} />
          <div>
            <h2 id="plan-title">{t('Obtenir le plan')}</h2>
            <p>{t('Sans le plan, le fabricateur ne propose pas l’objet.')}</p>
          </div>
        </header>
        <PlanStep slug={b.slug} starter={starter}>
          <div className="bpx-how">
            <p className="bpx-how-big">{planWord}</p>
            <p className="bpx-how-text">
              {starter
                ? t('Plan de départ : tous les joueurs l’ont dès le début.')
                : plan.missionCount
                  ? t('Gagné en récompense de {contracts} (tiré au sort parmi d’autres plans). Il reste acquis, même après une mort.', {
                      contracts: nb(plan.missionCount, 'contrat'),
                    })
                  : plan.rep
                    ? t('Débloqué par la réputation.')
                    : t('Aucun contrat connu ne le donne pour l’instant : plan de départ, butin ou source pas encore identifiée.')}
            </p>
            {parent && !b.missionCount ? (
              <p className="bpx-how-note">
                {t('Variante de')}{' '}
                <Link className="ilink" href={`/crafting/${parent.slug}`}>
                  {gameName(parent.name, parent.nameFr)}
                </Link>{' '}
                {t(': vise les contrats du modèle de base.')}
              </p>
            ) : null}
            {plan.rep ? (
              <dl className="bpx-rep">
                <div>
                  <dt>{t('Réputation')}</dt>
                  <dd>{t(plan.rep.faction)}</dd>
                </div>
                <div>
                  <dt>{t('rang')}</dt>
                  <dd>{t(plan.rep.rank)}</dd>
                </div>
                <div>
                  <dt>{t('Points')}</dt>
                  <dd>{num(plan.rep.points)}</dd>
                </div>
              </dl>
            ) : null}
          </div>
          {plan.missions.length ? (
            <div className="bpx-contracts">
              <p className="bpx-label">{t('Les contrats qui peuvent le donner')}</p>
              <ol>
                {plan.missions.slice(0, FIRST_CONTRACTS).map((m) => (
                  <Contract key={m.id} m={m} />
                ))}
              </ol>
              {plan.missions.length > FIRST_CONTRACTS ? (
                <details className="bpx-more">
                  <summary>
                    <span className="bpx-more-open">{t('Voir les {n} autres contrats', { n: plan.missions.length - FIRST_CONTRACTS })}</span>
                    <span className="bpx-more-close">{t('Replier')}</span>
                    <Icon name="i-chevron" size={14} />
                  </summary>
                  <ol>
                    {plan.missions.slice(FIRST_CONTRACTS).map((m) => (
                      <Contract key={m.id} m={m} />
                    ))}
                  </ol>
                </details>
              ) : null}
              {plan.missionCount > plan.missions.length ? (
                <p className="bpx-how-note">{t('… et {n} autres contrats.', { n: plan.missionCount - plan.missions.length })}</p>
              ) : null}
            </div>
          ) : null}
        </PlanStep>
      </section>
    </Block>
  )
}
