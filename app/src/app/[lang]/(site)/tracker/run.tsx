import { Icon } from '@/components/icon'
import { ago, changes, clock, duration, refreshed, STATUS, TIER_SHORT, TRIGGER, type Tone } from '@/lib/updates/monitor'
import type { RunLog, StepQuality } from '@/lib/updates/types'
import { Diff, num, plural, stepTone } from './shared'

// red when a source broke, amber when one was rejected, cyan when data moved
function runTone(r: RunLog): Tone {
  if (r.steps.some((s) => s.status === 'echec')) return 'red'
  if (r.steps.some((s) => s.status === 'rejete' || s.status === 'partiel')) return 'amber'
  return r.steps.some((s) => refreshed(s) && changes(s) > 0) ? 'cyan' : 'muted'
}

function qualityLine(q: StepQuality): string {
  return [
    q.excluded ? plural(q.excluded, 'bouche-trou retiré', 'bouche-trous retirés') : '',
    q.outOfBounds ? plural(q.outOfBounds, 'valeur hors bornes', 'valeurs hors bornes') : '',
    q.fillDrops ? plural(q.fillDrops, 'champ en chute', 'champs en chute') : '',
    q.staticJumps ? plural(q.staticJumps, 'stat figée modifiée', 'stats figées modifiées') : '',
    q.warnings ? plural(q.warnings, 'avertissement') : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

export function Run({ r, now, open, label }: { r: RunLog; now: Date; open: boolean; label: (id: string) => string }) {
  const tone = runTone(r)
  const moved = r.steps.filter((s) => refreshed(s) && changes(s) > 0)
  const total = moved.reduce((n, s) => n + changes(s), 0)
  const broken = r.steps.filter((s) => s.status === 'echec' || s.status === 'rejete')
  return (
    <li className={`sv-run sv-run--${tone}`}>
      <details open={open}>
        <summary>
          <span className={`sv-run-dot sv-run-dot--${tone}`} aria-hidden="true" />
          <span className="sv-run-time mono">{clock(r.at)}</span>
          <span className="sv-run-main">
            <span className="sv-run-title">
              <span className="chip mini">{TIER_SHORT[r.tier]}</span>
              <span className="muted">{TRIGGER[r.trigger] ?? r.trigger}</span>
              <span className="muted">· {duration(r.seconds)}</span>
            </span>
            <span className="sv-run-sum">
              {broken.length ? <b className="sv-rem">{plural(broken.length, 'source')} en échec · </b> : null}
              {total ? (
                <>
                  {plural(total, 'changement')} dans {moved.map((s) => label(s.id)).join(', ')}
                </>
              ) : (
                <span className="muted">rien de neuf sur {plural(r.steps.length, 'source')}</span>
              )}
            </span>
          </span>
          <span className="sv-run-ago muted">{ago(r.at, now)}</span>
          <Icon name="i-chevron" size={14} className="sv-run-chev" />
        </summary>
        <div className="sv-steps">
          {r.steps.map((s) => (
            <div key={s.id} className={`sv-step${s.status !== 'ok' ? ' sv-step--bad' : ''}`}>
              <span className={`sv-sq sv-cell--${stepTone(s)}`} aria-hidden="true" />
              <span className="sv-step-name">{label(s.id)}</span>
              <span className="sv-step-diff">
                {refreshed(s) ? <Diff s={s} /> : <span className={`sv-st sv-st--${STATUS[s.status].tone}`}>{STATUS[s.status].label}</span>}
              </span>
              <span className="sv-step-n mono">{num(s.count)}</span>
              <span className="sv-step-s mono muted">{duration(s.seconds)}</span>
              {s.message ? <p className="sv-step-msg">{s.message}</p> : null}
              {s.quality && qualityLine(s.quality) ? <p className="sv-step-msg">Qualité : {qualityLine(s.quality)}</p> : null}
            </div>
          ))}
          {r.url ? (
            <a className="link-more sv-run-link" href={r.url} target="_blank" rel="noopener noreferrer">
              Voir ce passage sur GitHub <Icon name="i-ext" size={12} />
            </a>
          ) : null}
        </div>
      </details>
    </li>
  )
}
