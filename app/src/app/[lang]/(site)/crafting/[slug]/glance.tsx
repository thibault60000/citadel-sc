import { Block, Zone } from '@/components/page-layout'
import { StatGlyph, type StatIcon } from '@/components/stat-glyph'
import type { statStandings } from '@/lib/crafting/standing'
import type { Blueprint } from '@/lib/crafting/types'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'

// same glyphs as the ship sheet
const STAT_GLYPH: Record<string, StatIcon> = {
  DPS: 'dps',
  'Dégâts par tir': 'alpha',
  Cadence: 'accel',
  Portée: 'range',
  Vitesse: 'speed',
  Chargeur: 'armor',
  Bouclier: 'shield',
  Régénération: 'salvage',
  Intégrité: 'hull',
  Refroidissement: 'cooler',
  'Signature EM': 'em',
  'Signature IR': 'ir',
  'Vitesse quantique': 'quantum',
  'Mise en route': 'spool',
  Recharge: 'claim',
  Consommation: 'fuel',
  'Puissance de minage': 'ore',
  'Portée optimale': 'range',
  'Portée max': 'range',
  Emplacements: 'mount',
  Énergie: 'power',
}

export function Glance({ b, standings }: { b: Blueprint; standings: ReturnType<typeof statStandings> }) {
  return (
    <Zone id="top">
      <Block id="glance" label={t('En un coup d’œil')}>
        <section className="panel glance bpx-glance" aria-labelledby="glance-title">
          <div className="glance-head">
            <div>
              <h2 id="glance-title">{t('En un coup d’œil')}</h2>
            </div>
          </div>
          <ul className="glance-grid" style={{ '--n': b.stats.length === 6 ? 3 : Math.min(5, b.stats.length), '--nw': Math.min(6, b.stats.length) }}>
            {b.stats.slice(0, 6).map((s) => {
              const st = standings.get(s.label)
              const pct = st ? Math.round(st.bar * 100) : null
              return (
                <li key={s.label} className="gl">
                  <p className="gl-label">
                    {STAT_GLYPH[s.label] ? <StatGlyph name={STAT_GLYPH[s.label]} size={18} /> : null}
                    {t(s.label)}
                  </p>
                  <p className="gl-value">
                    <b>{num(s.value, s.value < 10 && s.value % 1 ? 2 : 0)}</b>
                    {s.unit ? <small>{s.unit}</small> : null}
                  </p>
                  {st ? (
                    <>
                      <div className="gl-meter is-notch" aria-hidden="true">
                        {Array.from({ length: 10 }, (_, i) => (
                          <i key={i} className={i < Math.round(st.bar * 10) ? 'is-on' : undefined} />
                        ))}
                      </div>
                      <p className="gl-rank">{t('Mieux que {n} % des {count} plans comparables', { n: pct, count: st.of - 1 })}</p>
                    </>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </section>
      </Block>
    </Zone>
  )
}
