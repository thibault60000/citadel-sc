import { ModuleTable, type ModuleRow } from './module-table'
import { Pic } from './pic'
import { KIT_STATE, KITS, modularNote } from '@/lib/ships/modular-notes'
import { t } from '@/i18n/runtime'
import '@/styles/ship-modules.css'

// ships called modular with nothing to swap in game yet (concept, in production, or parts not interchangeable)
// laid out like the bay picker without a picker; `picture` is a render or photo (`cover` for a photo filling the stage)
// server drawn, for those ships' sheets (compact drops title and picture) and /ships/modules
export function ModuleNote({ id, compact = false, picture, cover = false }: { id: string; compact?: boolean; picture?: string | null; cover?: boolean }) {
  const n = modularNote(id)!
  const flag = n.stage === 'partial' ? t('Partiellement en jeu') : t('Pas encore en jeu')
  const rows: ModuleRow[] = n.modules.map((m) => ({
    id: m.id,
    kind: m.kind,
    name: m.name,
    summary: m.summary,
    facts: m.facts,
    price: m.price,
    chip: m.state === 'ingame' ? { label: t('En jeu'), tone: 'live' } : m.state === 'announced' ? { label: t('Annoncé'), tone: 'soon' } : undefined,
  }))
  const shown = !compact && picture
  return (
    <section className={`mb mb--note mb--soon mb--${n.stage}${compact ? ' mb--compact' : ''}`} id={`modules-${n.id}`} aria-label={n.name}>
      {compact ? null : (
        <header className="mb-head">
          <p className="eyebrow">
            {n.maker}
            <span className="mods-flag mods-flag--soon">{flag}</span>
          </p>
          <h2>{n.name}</h2>
          <p className="mb-intro">{t(n.intro)}</p>
        </header>
      )}

      <div className={`mb-board${shown ? '' : ' mb-board--bare'}`}>
        {shown ? (
          <div className={`mb-stage ${cover ? 'mb-stage--photo' : 'mb-stage--render'}`}>
            <Pic src={picture} alt={n.name} icon="i-ship" sizes="(max-width: 760px) 92vw, 600px" />
          </div>
        ) : null}
        <div className="mb-side">
          <div className="mb-group">
            <h3 className="mb-label">{t('Où ça en est')}</h3>
            <p className="mb-stand">{t(n.stageText)}</p>
            {compact ? <p className="mb-intro">{t(n.intro)}</p> : null}
            {n.grid ? <p className="mb-empty">{t('{n} points d’attache', { n: n.grid })}</p> : null}
          </div>
          {n.roles ? (
            <div className="mb-group">
              <h3 className="mb-label">{t('Rôles possibles de la salle')}</h3>
              <ul className="mb-roles">
                {n.roles.map((r) => (
                  <li key={r}>{t(r)}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {rows.length ? (
        <div className="mb-group">
          <h3 className="mb-h">{t('Les modules en détail')}</h3>
          <ModuleTable rows={rows} t={t} />
        </div>
      ) : null}
    </section>
  )
}

// kits sold or built for a ship, not bays to swap but the same idea
export function ModuleKits() {
  return (
    <div className="mt-wrap">
      <table className="mt mt--kits">
        <thead>
          <tr>
            <th scope="col">{t('Kit')}</th>
            <th scope="col">{t('Vaisseau')}</th>
            <th scope="col">{t('À savoir')}</th>
            <th scope="col">{t('Boutique RSI')}</th>
          </tr>
        </thead>
        <tbody>
          {KITS.map((k) => (
            <tr key={k.id}>
              <th scope="row">
                <b className="mt-name">{k.name}</b>
              </th>
              <td data-label={t('Vaisseau')}>{k.ship}</td>
              <td data-label={t('À savoir')}>
                {k.note ? t(k.note) : '—'}
                {k.state === 'store' ? null : (
                  <span className={`mb-chip ${k.state === 'ingame' ? 'mb-chip--live' : 'mb-chip--soon'}`}>{t(KIT_STATE[k.state])}</span>
                )}
              </td>
              <td data-label={t('Boutique RSI')}>{k.usd ? <b className="mp">{k.usd}</b> : <span className="mp mp--none">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
