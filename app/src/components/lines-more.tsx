import Link from '@/components/link'
import { intlLocale, t } from '@/i18n/runtime'
import { LINES_MAX, LINES_STEP, linesHref, sortParam, type TableSort } from '@/lib/table/sort'

// under a server-cut "lines" view: rows shown and a link for more, up to a ceiling past which filters must
// narrow the list
export function LinesMore({ base, shown, total, sort }: { base: string; shown: number; total: number; sort: TableSort | null }) {
  if (shown >= total) return null
  return (
    <nav className="dt-more">
      <span className="muted">{t('{shown} lignes sur {total}', { shown: shown.toLocaleString(intlLocale()), total: total.toLocaleString(intlLocale()) })}</span>
      {shown < LINES_MAX ? (
        <Link className="btn btn--ghost" href={linesHref(base, sort ? sortParam(sort) : null, String(shown + LINES_STEP))} scroll={false}>
          {t('Afficher {n} de plus', { n: Math.min(LINES_STEP, total - shown) })}
        </Link>
      ) : (
        <span className="muted">{t('Affine avec les filtres pour voir la suite.')}</span>
      )}
    </nav>
  )
}
