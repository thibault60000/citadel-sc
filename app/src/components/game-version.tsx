import { gameBuilds } from '@/lib/data'
import { t } from '@/i18n/runtime'

// version of the figures (data-snapshot/quality/builds.json), e.g. « 4.10.2 », or the one a ship was read from
// (`build`: « 4.10.3-LIVE »); `short` shows the version alone, the sentence goes to screen readers and the tooltip
export function GameVersion({ className = 'game-version', build, short = false }: { className?: string; build?: string; short?: boolean }) {
  const current = build ?? gameBuilds()?.current
  const v = current?.match(/^\d+(?:\.\d+)+/)?.[0]
  if (!v) return null
  const live = /live/i.test(current ?? '')
  const full = t('Chiffres issus du jeu en version {v}{live}.', { v, live: live ? ' (LIVE)' : '' })
  if (short)
    return (
      <p className={`${className} muted`} title={full}>
        <span aria-hidden="true">{`v${v}${live ? ' LIVE' : ''}`}</span>
        <span className="sr-only">{full}</span>
      </p>
    )
  return <p className={`${className} muted`}>{full}</p>
}
