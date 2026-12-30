// past events farmed for rewards: their card on the events page and their tiers drawn like the guides' tracks
import Link from '@/components/link'
import { amount, rewardCount, tierCount, tierName } from '@/lib/events/past'
import type { PastEvent, PastTrack } from '@/lib/events/types'
import { dateRange, nb } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { Icon } from './icon'
import { RewardTile, rewardName } from './infographic'
import { Pic } from './pic'
import '@/styles/past-event.css'
import '@/styles/cards.css'

const day = (s: string) => new Date(`${s}T12:00:00Z`)

export function PastEventCard({ e }: { e: PastEvent }) {
  // a few rewards with a picture, each picture once (two liveries of one ship share it)
  const rewards = e.tracks.flatMap((tr) => tr.tiers.flatMap((x) => x.rewards)).filter((r, i, all) => r.image && all.findIndex((x) => x.image === r.image) === i)
  const year = day(e.start).getUTCFullYear()
  return (
    <Link href={`/events/past/${e.key}`} className="card event-card past-card">
      <div className="card-media">
        <Pic src={e.image} alt={t(e.name)} icon="i-event" width={360} />
        <span className="badge-corner chip chip--ended">{t('Terminé · {year}', { year })}</span>
      </div>
      <div className="card-body">
        <h3 className="card-title">{t(e.name)}</h3>
        <p className="card-sub">
          {dateRange(day(e.start), day(e.end))}
          {e.patch ? ` · Alpha ${e.patch}` : ''}
        </p>
        <ul className="past-strip" aria-label={t('Quelques récompenses')}>
          {rewards.slice(0, 5).map((r) => (
            <li key={r.name}>
              <Pic src={r.image} alt={rewardName(r)} width={56} />
            </li>
          ))}
        </ul>
        <div className="card-foot">
          <span>
            {nb(tierCount(e), 'palier')} · {nb(rewardCount(e), 'récompense')}
          </span>
          <Icon name="i-chevron" size={14} />
        </div>
      </div>
    </Link>
  )
}

// tiers as the steps of a run like the guides' (infographic TierSteps): the threshold on each dot when published,
// else what the tier asked in words
export function PastTierSteps({ e, track }: { e: PastEvent; track: PastTrack }) {
  const count = track.tiers.reduce((n, tr) => n + tr.rewards.length, 0)
  const last = track.tiers.at(-1)
  return (
    <ol className={`stepper ig-tiers tone-${track.tone}`}>
      <li className="stepper-edge">
        <span className="stepper-dot stepper-dot--start" aria-hidden="true" />
        <span>{t('Départ')}</span>
      </li>
      {track.tiers.map((tier, i) => {
        const prev = i ? track.tiers[i - 1].at : 0
        return (
          <li key={i} className="stepper-step">
            {tier.at != null && prev != null && e.unit !== 'percent' ? (
              <p className="stepper-leg">
                <Icon name="i-arrow-up" size={13} />+{amount(e.unit, tier.at - prev)} {i ? t('après le palier {i}', { i }) : t('depuis le départ')}
              </p>
            ) : null}
            <div className="stepper-head">
              <span className="stepper-dot" aria-hidden="true">
                {i + 1}
              </span>
              <div className="ig-tier-title">
                <span className="ig-tier-n">{t('Palier {n}', { n: i + 1 })}</span>
                <b className="stepper-name">{tierName(e, tier, i)}</b>
              </div>
              <span className="stepper-sub">{nb(tier.rewards.length, 'récompense')}</span>
            </div>
            <ul className="stepper-body ig-tier-rewards">
              {tier.rewards.map((r) => (
                <li key={r.name}>
                  <RewardTile r={r} />
                </li>
              ))}
            </ul>
          </li>
        )
      })}
      <li className="stepper-edge stepper-end">
        <span className="stepper-dot stepper-dot--end" aria-hidden="true">
          <Icon name="i-check" size={13} />
        </span>
        <span>
          {last?.at != null ? (
            <>
              {t('Tout débloqué à')} <b>{amount(e.unit, last.at)}</b> ·{' '}
            </>
          ) : null}
          {t('{n} en poche', { n: nb(count, 'récompense') })}
        </span>
      </li>
    </ol>
  )
}
