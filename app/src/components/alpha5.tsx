import { MoreLink } from '@/components/link'
import { PROOF, type Proof } from '@/lib/guides/alpha5-content'
import { UPCOMING, type UpcomingSpot } from '@/lib/guides/alpha5-panels'
import { t } from '@/i18n/runtime'

// source of a piece of alpha 5.0 news: the studio, the PTU, the files, or a rumour
export function ProofBadge({ p }: { p: Proof }) {
  const b = PROOF[p]
  return (
    <span className={`chip chip--${b.tone} a5-badge`} title={t(b.hint)}>
      {t(b.label)}
    </span>
  )
}

// the "new in 5.0" panel, linking to the matching part of the guide
export function Upcoming5({ spot }: { spot: UpcomingSpot }) {
  const u = UPCOMING[spot]
  return (
    <aside className="panel a5-up">
      <div className="a5-up-head">
        <span className="a5-teaser-v" aria-hidden="true">
          5.0
        </span>
        <b>{t(u.title)}</b>
        <MoreLink href={`/guides/alpha-5#${u.anchor}`}>{t('Tout sur la 5.0')}</MoreLink>
      </div>
      <ul>
        {u.points.map((p) => (
          <li key={p.text}>
            <ProofBadge p={p.proof} />
            <span>{t(p.text)}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}
