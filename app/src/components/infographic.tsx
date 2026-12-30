// building blocks for event guides drawn like in game reward tracks
import Link from '@/components/link'
import type { Pick, Reward, RewardKind, Track, TrackContract } from '@/lib/events/types'
import { itemHref, shipHref } from '@/lib/links'
import { nb, num, plural, uec } from '@/lib/ui'
import { currentLang, t } from '@/i18n/runtime'
import { Icon, type IconName } from './icon'
import { Pic } from './pic'
import '@/styles/infographic.css'
import { gameName } from '@/lib/game-name'

export const TRACK_TONE: Record<Track['id'], string> = {
  transport: 'tone-green',
  collection: 'tone-amber',
  defense: 'tone-red',
  total: 'tone-cyan',
}

export const TRACK_ICON: Record<Track['id'], IconName> = {
  transport: 'i-box',
  collection: 'i-chip',
  defense: 'i-target',
  total: 'i-hex',
}

const KIND_ICON: Record<RewardKind, IconName> = {
  paint: 'i-ship',
  cooler: 'i-chip',
  radar: 'i-target',
  powerplant: 'i-chip',
  blade: 'i-ship',
  tractor: 'i-compass',
  salvage: 'i-chip',
  weapon: 'i-target',
  armor: 'i-hex',
  blueprint: 'i-wrench',
  outfit: 'i-helmet',
  other: 'i-box',
}

const KIND_LABEL: Record<RewardKind, string> = {
  paint: 'Peinture',
  cooler: 'Refroidisseur',
  radar: 'Radar',
  powerplant: 'Générateur',
  blade: 'Flight Blade',
  tractor: 'Rayon tracteur',
  salvage: 'Outil de salvage',
  weapon: 'Arme',
  armor: 'Armure',
  blueprint: 'Plan de fabrication',
  outfit: 'Tenue',
  other: 'Objet',
}

// game-named kinds keep their proper noun in French too ("Ardor-2 Salvaged Repeater", not
// "Répéteur récupéré Ardor-2"); the "(×2)" of the label stays
const GAME_NAMED = new Set<RewardKind>(['weapon', 'armor', 'outfit'])
export function rewardName(r: Reward): string {
  if (!GAME_NAMED.has(r.kind)) return gameName(r.name, r.label)
  const qty = r.label.match(/\s*\(×\d+\)\s*$/)?.[0].trim()
  return qty ? `${r.name} ${qty}` : r.name
}

// "Peinture Keelback · Zeus Mk II" under its kind reads "Keelback · Zeus Mk II" (a one word rest, "Armure RSI", stays whole)
function rewardTitle(r: Reward): string {
  // other languages may not put the kind first ("Keelback paint · Zeus Mk II"), so the name stays whole
  if (GAME_NAMED.has(r.kind)) return rewardName(r)
  const full = gameName(r.name, r.label)
  const kind = t(KIND_LABEL[r.kind])
  const rest = full.startsWith(`${kind} `) ? full.slice(kind.length + 1) : ''
  return currentLang() !== 'fr' ? full : rest.includes(' ') ? rest.charAt(0).toUpperCase() + rest.slice(1) : full
}

// a page head stat card, in its track's tone and linking to it
export function KeyStat({ value, label, icon, tone, href }: { value: string; label: string; icon: IconName; tone?: string; href?: string }) {
  const inner = (
    <>
      <span className="ig-stat-icon">
        <Icon name={icon} size={18} />
      </span>
      <span className="ig-stat-text">
        <b>{value}</b>
        <span>{label}</span>
      </span>
    </>
  )
  const cls = `ig-stat${tone ? ` ${tone}` : ''}`
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  )
}

// the reward's page, or the ship a paint or flight blade goes on
function rewardHref(r: Reward): string | null {
  const own = itemHref(r.name)
  if (own) return own
  const hull = r.name.replace(/\s+-\s+.*Paint$/, '').replace(/\s+(PHB|TSB)\s+Flight Blade$/, '')
  return hull !== r.name ? shipHref(hull) : null
}

export function RewardTile({ r }: { r: Reward }) {
  const href = rewardHref(r)
  const tile = (
    <figure className="ig-reward">
      <div className="ig-reward-img">
        <Pic src={r.image} alt={rewardName(r)} icon={KIND_ICON[r.kind]} width={96} />
      </div>
      <figcaption>
        <span className="ig-reward-kind">
          <Icon name={KIND_ICON[r.kind]} size={12} />
          {t(KIND_LABEL[r.kind])}
        </span>
        <b>{rewardTitle(r)}</b>
      </figcaption>
    </figure>
  )
  return href ? (
    <Link href={href} className="ig-reward-link">
      {tile}
    </Link>
  ) : (
    tile
  )
}

// tiers as the steps of a run (like the cart stepper), points on each dot and rewards beside it
export function TierSteps({ track }: { track: Track }) {
  const count = track.tiers.reduce((n, tier) => n + tier.rewards.length, 0)
  return (
    <ol className={`stepper ig-tiers ${TRACK_TONE[track.id]}`}>
      <li className="stepper-edge">
        <span className="stepper-dot stepper-dot--start" aria-hidden="true" />
        <span>
          {t('Départ')} · <b>{nb(0, 'point')}</b>
        </span>
      </li>
      {track.tiers.map((tier, i) => (
        <li key={tier.points} className="stepper-step">
          <p className="stepper-leg">
            <Icon name="i-arrow-up" size={13} />+{nb(tier.points - (i ? track.tiers[i - 1].points : 0), 'point')}{' '}
            {i ? t('après le palier {i}', { i }) : t('depuis le départ')}
          </p>
          <div className="stepper-head">
            <span className="stepper-dot" aria-hidden="true">
              {i + 1}
            </span>
            <div className="ig-tier-title">
              <span className="ig-tier-n">{t('Palier {n}', { n: i + 1 })}</span>
              <b className="stepper-name">
                {num(tier.points)} <small>{plural(tier.points, 'point')}</small>
              </b>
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
      ))}
      <li className="stepper-edge stepper-end">
        <span className="stepper-dot stepper-dot--end" aria-hidden="true">
          <Icon name="i-check" size={13} />
        </span>
        <span>
          {track.id === 'total' ? t('Événement bouclé à') : t('Piste bouclée à')} <b>{nb(track.cap, 'point')}</b> ·{' '}
          {t('{rewards} en poche', { rewards: nb(count, 'récompense') })}
        </span>
      </li>
    </ol>
  )
}

function ContractRow({ c }: { c: TrackContract }) {
  const body = (
    <>
      <span className="ig-c-name" title={c.name}>
        {t(c.title)}
        <small>
          {t(c.group)} · {t(c.contractor)}
        </small>
      </span>
      <span className="ig-c-pts">
        <b>{num(c.points)}</b> {t('pts')}
      </span>
      <span className="ig-c-runs">{c.once ? t('une fois') : t('{n} fois', { n: c.runs })}</span>
      <span className="ig-c-uec">{c.uec ? `${uec(c.uec)} aUEC` : ''}</span>
      <span className="ig-c-flags">
        {c.split ? <span className="chip chip--red">{t('Divisé en groupe')}</span> : null}
        {c.once ? <span className="chip chip--violet">{t('Unique')}</span> : null}
      </span>
    </>
  )
  return c.missionId ? (
    <Link href={`/contracts/${c.missionId}`} className="ig-c">
      {body}
    </Link>
  ) : (
    <div className="ig-c">{body}</div>
  )
}

// contracts grouped by the track points that unlock them
export function UnlockLadder({ track }: { track: Track }) {
  const steps = [...new Set(track.contracts.map((c) => c.required))].sort((a, b) => a - b)
  return (
    <ol className={`ig-ladder ${TRACK_TONE[track.id]}`}>
      {steps.map((s) => (
        <li key={s} className="ig-step">
          <div className="ig-step-head">
            <Icon name={s ? 'i-arrow-up' : 'i-check'} size={14} />
            {s ? t('Débloqué à {n} pts', { n: num(s) }) : t('Disponible dès le départ')}
          </div>
          <div className="ig-step-list">
            {track.contracts
              .filter((c) => c.required === s)
              .sort((a, b) => b.points - a.points)
              .map((c) => (
                <ContractRow key={c.name} c={c} />
              ))}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function PickCard({ pick, contract, track }: { pick: Pick; contract?: TrackContract; track: Track }) {
  const inner = (
    <>
      <span className={`ig-pick-badge ${TRACK_TONE[track.id]}`}>{t(pick.badge)}</span>
      <h4 title={contract?.name ?? pick.contract}>{t(contract?.title ?? pick.contract)}</h4>
      {contract ? (
        <div className="ig-pick-nums">
          <span>
            <b>{num(contract.points)}</b> {t('pts par contrat')}
          </span>
          <span>
            <b>{contract.runs}</b> {plural(contract.runs, 'contrat')} {t('pour finir')}
          </span>
          {contract.required ? (
            <span>
              {t('dès')} <b>{num(contract.required)}</b> {t('pts')}
            </span>
          ) : null}
        </div>
      ) : null}
      <p>{t(pick.why)}</p>
    </>
  )
  return contract?.missionId ? (
    <Link href={`/contracts/${contract.missionId}`} className="ig-pick">
      {inner}
    </Link>
  ) : (
    <div className="ig-pick">{inner}</div>
  )
}
