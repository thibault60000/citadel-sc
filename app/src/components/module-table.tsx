import { KIND_LABEL, KIND_TONE, type BayFact, type ModuleKind, type ModulePrice } from '@/lib/ships/modules'
import { GamePrice, StorePrice } from './module-price'

// one module per row with what it does and its prices; rows stack as cards on a phone (styles/ship-modules.css)
// shared by the bay picker (browser) and the notes (server), each passing its own `t` and translated names
type T = (text: string, vars?: Record<string, string | number>) => string

export interface ModuleRow {
  id: string
  kind: ModuleKind
  name: string
  summary: string
  facts: BayFact[]
  price?: ModulePrice
  // only where the module differs from its ship (fitted, in game, announced)
  chip?: { label: string; tone: 'on' | 'live' | 'soon' }
  // fitted in the picker now
  on?: boolean
}

export function ModuleTable({ rows, t }: { rows: ModuleRow[]; t: T }) {
  return (
    <div className="mt-wrap">
      <table className="mt">
        <thead>
          <tr>
            <th scope="col">{t('Module')}</th>
            <th scope="col">{t('Ce qu’il fait')}</th>
            <th scope="col">{t('Prix en jeu')}</th>
            <th scope="col">{t('Boutique RSI')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={`mb-tone--${KIND_TONE[r.kind]}${r.on ? ' is-on' : ''}`}>
              <th scope="row">
                <b className="mt-name">{r.name}</b>
                <span className="mt-kind">
                  <i aria-hidden="true" />
                  {t(KIND_LABEL[r.kind])}
                </span>
                {r.chip ? <span className={`mb-chip mb-chip--${r.chip.tone}`}>{r.chip.label}</span> : null}
              </th>
              <td>
                <p>{t(r.summary)}</p>
                {r.facts.length ? (
                  <dl className="mt-facts">
                    {r.facts.map((f) => (
                      <div key={f.label}>
                        <dt>{t(f.label)}</dt>
                        <dd>{t(f.value)}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </td>
              <td data-label={t('Prix en jeu')}>
                <GamePrice price={r.price} t={t} />
              </td>
              <td data-label={t('Boutique RSI')}>
                <StorePrice price={r.price} t={t} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
