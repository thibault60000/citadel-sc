'use client'

import { Fragment, useState } from 'react'
import { climb, focus, gap, totals, worth } from '@/lib/ccu/model'
import { addStep, removeChain, updateChain } from '@/lib/ccu/store'
import type { FleetCatShip } from '@/lib/fleet/catalog'
import { useT } from '@/i18n/client'
import { InlineConfirm } from './floating'
import { Icon } from './icon'
import { Chosen, money, ShipPick, usd } from './ccu-shared'
import { ProposalView } from './ccu-start'
import { Between, Focus, Node, type ChainProps } from './ccu-steps'

type Mode = 'line' | 'steps'

export function ChainCard({ c, cat, by, name }: ChainProps) {
  const t = useT()
  const p = cat.prices
  const tot = totals(c, p)
  const next = tot.last === c.target ? null : climb(tot.last, c.target, p)
  const path = [c.start.slug, ...c.steps.map((s) => s.slug)]
  const dones = [c.start.done, ...c.steps.map((s) => s.done)]
  const now = focus(c)
  const finished = c.target != null && tot.last === c.target && now === null
  const [mode, setMode] = useState<Mode>('line')
  // the step mode follows the chain's current step until the player moves
  const [seen, setSeen] = useState<number | null>(null)
  // the place where a ship is being slipped in (the step before it, as the connector numbers them)
  const [open, setOpen] = useState<number | null>(null)
  const at = Math.min(seen ?? now ?? path.length - 1, path.length - 1)
  // at the end of the chain: anything worth as much as the last ship, or with no price (the amount paid is typed in)
  const vLast = worth(tot.last, p)
  const reach = (s: FleetCatShip) => vLast == null || worth(s.slug, p) == null || worth(s.slug, p)! >= vLast
  const doneN = dones.filter(Boolean).length
  const props = { c, cat, by, name }
  const toGoal = c.target && tot.last !== c.target ? gap(tot.last, c.target, p) : null
  return (
    <article className={`ccu-card ccu-chain${finished ? ' is-done' : ''}`}>
      <header className="ccu-chain-head">
        <input
          className="flt-nick ccu-name"
          key={c.name}
          defaultValue={c.name}
          maxLength={60}
          placeholder={path.map(name).join(' → ')}
          aria-label={t('Nom de la chaîne')}
          onBlur={(e) => e.target.value.trim() !== c.name && updateChain(c.id, { name: e.target.value.trim() })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
        <span
          className="cx-count"
          title={t('{done} sur {n} faits', { done: doneN, n: path.length })}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={path.length}
          aria-valuenow={doneN}
          aria-label={t('Avancement de la chaîne')}
        >
          {doneN}/{path.length}
        </span>
        <div className="cx-modes" role="group" aria-label={t('Affichage de la chaîne')}>
          <button type="button" aria-pressed={mode === 'line'} className={mode === 'line' ? 'is-on' : ''} onClick={() => setMode('line')}>
            {t('Frise')}
          </button>
          <button type="button" aria-pressed={mode === 'steps'} className={mode === 'steps' ? 'is-on' : ''} onClick={() => setMode('steps')}>
            {t('Pas à pas')}
          </button>
        </div>
        <InlineConfirm label="" hint={t('Supprimer cette chaîne')} question={t('Supprimer ?')} yes={t('Oui')} onConfirm={() => removeChain(c.id)} />
      </header>

      {mode === 'line' ? (
        <>
          <ol className="cx-line" aria-label={t('Le chemin')}>
            {path.map((slug, i) => (
              <Fragment key={i === 0 ? 'start' : c.steps[i - 1].id}>
                {i > 0 ? (
                  <li className="cx-li">
                    <Between {...props} i={i} open={open === i - 1} onToggle={() => setOpen(open === i - 1 ? null : i - 1)} />
                  </li>
                ) : null}
                <li className="cx-li">
                  <Node {...props} i={i} now={i === now} />
                </li>
              </Fragment>
            ))}
          </ol>

          <div className="cx-end">
            <ShipPick
              ships={cat.ships.filter(reach)}
              by={by}
              placeholder={t('Ajouter à la suite : le vaisseau suivant…')}
              label={t('Ajouter une étape')}
              onPick={(s) => addStep(c.id, s.slug, (p[s.slug]?.wb ?? null) != null)}
            />
            {!c.target ? (
              <ShipPick
                ships={cat.ships.filter(reach)}
                by={by}
                placeholder={t('Définir l’objectif…')}
                label={t('Vaisseau visé')}
                onPick={(s) => updateChain(c.id, { target: s.slug })}
              />
            ) : (
              <div className="cx-goal">
                <Chosen name={`${t('Objectif')} : ${name(c.target)}`} onClear={() => updateChain(c.id, { target: null })} />
                {toGoal != null && toGoal > 0 ? (
                  <small className="muted">
                    {t('Il reste {gap} de valeur à monter depuis {ship}.', {
                      gap: usd(toGoal),
                      ship: name(tot.last),
                    })}
                  </small>
                ) : null}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="cx-stepper">
          <ol className="cx-dots" aria-label={t('Les étapes')}>
            {path.map((slug, i) => (
              <li key={i === 0 ? 'start' : c.steps[i - 1].id}>
                <button
                  type="button"
                  className={`${dones[i] ? 'is-done' : ''}${i === at ? ' is-at' : ''}`}
                  aria-current={i === at ? 'step' : undefined}
                  onClick={() => setSeen(i)}
                >
                  {dones[i] ? <Icon name="i-check" size={13} /> : i === 0 ? <Icon name="i-pin" size={12} /> : i}
                  <span>{name(slug)}</span>
                </button>
              </li>
            ))}
          </ol>
          <Focus {...props} i={at} onGo={setSeen} />
        </div>
      )}

      <footer className="ccu-sum">
        <div>
          <span>{t('Total de la chaîne')}</span>
          <b>{tot.complete ? usd(tot.total) : `≥ ${usd(tot.total)}`}</b>
        </div>
        <div>
          <span>{t('Déjà payé')}</span>
          <b>{usd(tot.spent)}</b>
        </div>
        <div>
          <span>{t('Reste à payer')}</span>
          <b>{usd(tot.left)}</b>
        </div>
        <div>
          <span>{t('Valeur du vaisseau final')}</span>
          <b>{money(tot.value)}</b>
        </div>
        <div className={tot.saving != null && tot.saving > 0 ? 'is-win' : ''}>
          <span>{t('Économie')}</span>
          <b>{tot.saving == null ? '—' : usd(tot.saving)}</b>
        </div>
      </footer>

      {finished ? (
        <p className="ccu-finish">
          <Icon name="i-check" size={14} /> {t('Chaîne terminée : {n} étapes faites.', { n: tot.doneSteps })}
        </p>
      ) : next ? (
        <div className="ccu-next">
          <p className="ccu-next-h">{t('Proposition selon les promos du moment')}</p>
          <ProposalView p={next} from={tot.last} name={name} by={by} />
          <button type="button" className="btn btn--ghost" onClick={() => next.steps.forEach((s) => addStep(c.id, s.slug, s.warbond, 'proposal'))}>
            <Icon name="i-arrow-up" size={14} /> {t('Ajouter ces étapes')}
          </button>
        </div>
      ) : (
        <p className="muted ccu-nonext">{t('Aucun upgrade Warbond en vente au-dessus de {ship} pour le moment.', { ship: name(tot.last) })}</p>
      )}
    </article>
  )
}
