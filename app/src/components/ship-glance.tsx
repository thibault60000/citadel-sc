import { placeText, standingText, type GlanceStat } from '@/lib/ships/compare'
import { t } from '@/i18n/runtime'

// key stats under the ship hero, with where the ship stands among its kind

export type GlanceItem = GlanceStat & { icon: string }

function Glyph({ d }: { d: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

export function ShipGlance({ stats }: { stats: GlanceItem[] }) {
  if (!stats.length) return null
  return (
    <section className="panel glance" aria-labelledby="glance-title">
      <div className="glance-head">
        <div>
          <h2 id="glance-title">{t('En un coup d’œil')}</h2>
        </div>
      </div>

      {/* --nw: tiles in one row on a wide screen (styles/wide.css) */}
      <ul className="glance-grid" style={{ '--n': Math.min(4, stats.length), '--nw': Math.min(8, stats.length) }}>
        {stats.map((st) => {
          const sentence = st.standing ? standingText(st.standing, st.verb) : null
          // at least one notch lit for any value above zero
          const bar = st.standing?.bar ?? 0
          const lit = bar > 0 ? Math.max(1, Math.round(bar * 10)) : 0
          return (
            <li key={st.key} className="gl" title={st.standing ? `${sentence} · ${placeText(st.standing)}` : undefined}>
              <p className="gl-label">
                <Glyph d={st.icon} />
                {st.label}
              </p>
              <p className="gl-value">
                <b>{st.shown}</b>
                {st.key === 'claim' ? null : <small>{st.unit}</small>}
              </p>
              {st.detail ? <p className="gl-detail">{st.detail}</p> : null}
              {st.standing ? (
                // ten notches, lit to show standing (design/HANGAR.md §4); informative, so never yellow
                <div className="gl-meter is-notch" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} className={i < lit ? 'is-on' : undefined} />
                  ))}
                </div>
              ) : null}
              {sentence ? <p className="gl-rank">{sentence}</p> : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
