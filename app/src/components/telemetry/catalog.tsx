'use client'

import { useState } from 'react'
import { useT } from '@/i18n/client'
import { DATA_GROUPS } from '@/lib/desktop/telemetry-guide'
import { Glyph } from './glyph'

// telemetry data grouped by station
export function DataCatalog() {
  const t = useT()
  const [on, setOn] = useState(DATA_GROUPS[0].id)
  const group = DATA_GROUPS.find((g) => g.id === on) ?? DATA_GROUPS[0]
  const keys = group.points.filter((p) => p.key).length
  return (
    <div className="tlm-cat">
      <div className="tlm-cat-tabs" role="tablist" aria-label={t('Les données par poste')}>
        {DATA_GROUPS.map((g) => (
          <button
            key={g.id}
            id={`tlm-tab-${g.id}`}
            type="button"
            role="tab"
            aria-selected={g.id === on}
            aria-controls="tlm-cat-panel"
            className={g.id === on ? 'is-on' : undefined}
            onClick={() => setOn(g.id)}
          >
            <Glyph name={g.glyph} size={16} />
            <span>{t(g.label)}</span>
            <small>{g.points.length}</small>
          </button>
        ))}
      </div>
      <div className="tlm-cat-panel" id="tlm-cat-panel" role="tabpanel" aria-labelledby={`tlm-tab-${group.id}`}>
        <header>
          <h3>{t(group.label)}</h3>
          <p>{t(group.lead)}</p>
          <p className="tlm-cat-count">
            <span>{t('{n} données', { n: group.points.length })}</span>
            {keys ? <span>{t('{n} avec une touche', { n: keys })}</span> : null}
          </p>
        </header>
        <ul>
          {group.points.map((p) => (
            <li key={p.label}>
              <span className="tlm-cat-glyph">
                <Glyph name={p.glyph} size={18} />
              </span>
              <span className="tlm-cat-text">
                <b>{t(p.label)}</b>
                {p.detail ? <small>{t(p.detail)}</small> : null}
              </span>
              {p.key ? (
                <span
                  className={p.heavy ? 'tlm-key tlm-key--heavy' : 'tlm-key'}
                  title={p.heavy ? t('Action lourde : à maintenir, depuis le PC seulement') : t('Se commande depuis l’app')}
                >
                  <Glyph name="g-hand" size={13} />
                  {p.heavy ? t('À maintenir') : t('Touche')}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
