'use client'

import { fitsBetween, gap, RSI_HANGAR_URL, RSI_STORE_URL, startCost, totals, warbondOff, worth, type CcuChain } from '@/lib/ccu/model'
import { insertStep, removeStep, updateChain, updateStep } from '@/lib/ccu/store'
import type { FleetCatalog, FleetCatShip } from '@/lib/fleet/catalog'
import { useT } from '@/i18n/client'
import { Icon } from './icon'
import { RsiLink } from './rsi-link'
import { money, PaidInput, ShipLink, ShipPick, Thumb, usd, type Names } from './ccu-shared'

export interface ChainProps {
  c: CcuChain
  cat: FleetCatalog
  by: Map<string, FleetCatShip>
  name: Names
}

// facts of one place in a chain (0 is the start, i is step i - 1)
function place(c: CcuChain, cat: FleetCatalog, i: number) {
  const p = cat.prices
  const tot = totals(c, p)
  const step = i === 0 ? null : c.steps[i - 1]
  const row = i === 0 ? null : tot.rows[i - 1]
  const slug = step ? step.slug : c.start.slug
  const warbond = step ? step.warbond : c.start.warbond
  const set = (patch: { done?: boolean; warbond?: boolean; paid?: number | null }) =>
    step ? updateStep(c.id, step.id, patch) : updateChain(c.id, { start: { ...c.start, ...patch } })
  return {
    step,
    row,
    slug,
    warbond,
    done: step ? step.done : c.start.done,
    paid: step ? step.paid : c.start.paid,
    cost: row ? row.cost : startCost(c, p),
    guess: row ? row.estimate.cents : worth(c.start.slug, p),
    off: warbond ? warbondOff(slug, p) : null,
    value: worth(slug, p),
    set,
  }
}

// one ship of a chain as a row (done, picture, name and value, price, warbond, paid)
export function Node({ c, cat, by, name, i, now }: ChainProps & { i: number; now: boolean }) {
  const t = useT()
  const x = place(c, cat, i)
  return (
    <div className={`cx-card${x.done ? ' is-done' : ''}${now ? ' is-now' : ''}`}>
      <button
        type="button"
        className="cx-check"
        aria-pressed={x.done}
        aria-label={x.done ? t('Fait : cliquer pour annuler') : t('Marquer comme fait')}
        onClick={() => x.set({ done: !x.done })}
      >
        {x.done ? <Icon name="i-check" size={15} /> : i === 0 ? <Icon name="i-pin" size={14} /> : <span>{i}</span>}
      </button>
      <Thumb by={by} slug={x.slug} />
      <span className="cx-who">
        <b>
          <ShipLink slug={x.slug} name={name} /> {i === 0 && c.start.lti ? <span className="ccu-lti-badge">LTI</span> : null}
        </b>
        <small>
          {i === 0 ? t('Départ') : null}
          {i === 0 && x.value != null ? ' · ' : ''}
          {x.value != null ? t('valeur {v}', { v: usd(x.value) }) : ''}
        </small>
        {x.row?.estimate.note === 'down' ? <small className="ccu-warn">{t('Un upgrade ne descend pas en gamme.')}</small> : null}
        {x.row?.estimate.note === 'unknown' ? <small className="ccu-warn">{t('Pas de prix connu : note celui que tu paies.')}</small> : null}
        {x.row?.estimate.note === 'no-warbond' ? <small className="ccu-warn">{t('Pas de Warbond en ce moment : prix standard.')}</small> : null}
      </span>
      <div className="cx-ctl">
        <span className="cx-money">
          <b className="cx-cost">{money(x.cost)}</b>
          {x.off ? <small className="cx-off">{t('−{off} Warbond', { off: usd(x.off) })}</small> : null}
        </span>
        <button type="button" className={`cx-wb${x.warbond ? ' is-on' : ''}`} aria-pressed={x.warbond} onClick={() => x.set({ warbond: !x.warbond })}>
          Warbond
        </button>
        <PaidInput cents={x.paid} placeholder={money(x.guess)} onSet={(cents) => x.set({ paid: cents })} />
      </div>
      {x.step ? (
        <button type="button" className="ccu-x" aria-label={t('Retirer cette étape')} onClick={() => removeStep(c.id, x.step!.id)}>
          ×
        </button>
      ) : (
        <span />
      )}
    </div>
  )
}

// between two ships: the value the upgrade adds, and a way to slip another ship in
export function Between({ c, cat, by, name, i, open, onToggle }: ChainProps & { i: number; open: boolean; onToggle: () => void }) {
  const t = useT()
  const p = cat.prices
  const path = [c.start.slug, ...c.steps.map((s) => s.slug)]
  const from = path[i - 1]
  const to = path[i]
  const g = gap(from, to, p)
  const inside = cat.ships
    .filter((s) => s.slug !== from && s.slug !== to && fitsBetween(s.slug, from, to, p))
    .sort((a, b) => (worth(a.slug, p) ?? 0) - (worth(b.slug, p) ?? 0))
  return (
    <div className="cx-link">
      <span className={`cx-gap${g != null && g < 0 ? ' is-down' : ''}`}>
        {g == null ? t('Écart inconnu') : g < 0 ? t('Descente de {gap}', { gap: usd(-g) }) : t('+{gap} de valeur', { gap: usd(g) })}
      </span>
      <button type="button" className="cx-ins" aria-expanded={open} onClick={onToggle}>
        <span aria-hidden="true">+</span> {t('Insérer un vaisseau')}
      </button>
      {open ? (
        <div className="cx-inserter">
          {inside.length ? (
            <ShipPick
              ships={inside}
              suggest={inside}
              by={by}
              suggestLabel={t('Entre {a} et {b}', {
                a: name(from),
                b: name(to),
              })}
              placeholder={t('Chercher un vaisseau intermédiaire…')}
              label={t('Insérer un vaisseau')}
              onPick={(s) => {
                insertStep(c.id, i - 1, s.slug, (p[s.slug]?.wb ?? null) != null)
                onToggle()
              }}
            />
          ) : (
            <p className="muted ccu-pick-none">
              {t('Aucun vaisseau de valeur intermédiaire entre {a} et {b}.', {
                a: name(from),
                b: name(to),
              })}
            </p>
          )}
        </div>
      ) : null}
    </div>
  )
}

// step mode: one step at a time, what to do at RSI, and a button to mark it done
export function Focus({ c, cat, by, name, i, onGo }: ChainProps & { i: number; onGo: (i: number | null) => void }) {
  const t = useT()
  const p = cat.prices
  const n = c.steps.length
  const x = place(c, cat, i)
  const g = x.row ? gap(x.row.from, x.slug, p) : null
  return (
    <section className={`cx-focus${x.done ? ' is-done' : ''}`} aria-live="polite">
      <header className="cx-focus-head">
        <b>{i === 0 ? t('Départ') : t('Étape {i} sur {n}', { i, n })}</b>
        {x.done ? (
          <span className="cx-done">
            <Icon name="i-check" size={13} /> {t('Fait')}
          </span>
        ) : null}
      </header>
      <div className="cx-focus-ships">
        {x.row ? (
          <>
            <figure>
              <Thumb by={by} slug={x.row.from} className="cx-pic--big" width={360} />
              <figcaption>{name(x.row.from)}</figcaption>
            </figure>
            <span className="cx-arrow" aria-hidden="true">
              →
            </span>
          </>
        ) : null}
        <figure>
          <Thumb by={by} slug={x.slug} className="cx-pic--big" width={360} />
          <figcaption>{name(x.slug)}</figcaption>
        </figure>
      </div>
      <dl className="cx-facts">
        <div>
          <dt>{i === 0 ? t('Prix du départ') : t('Prix de l’upgrade')}</dt>
          <dd>{money(x.cost)}</dd>
        </div>
        {g != null ? (
          <div>
            <dt>{t('Écart de valeur')}</dt>
            <dd>{g < 0 ? `−${usd(-g)}` : `+${usd(g)}`}</dd>
          </div>
        ) : null}
        {x.off ? (
          <div>
            <dt>{t('Remise Warbond')}</dt>
            <dd className="is-win">−{usd(x.off)}</dd>
          </div>
        ) : null}
        <div className="cx-facts-ctl">
          <button type="button" className={`cx-wb${x.warbond ? ' is-on' : ''}`} aria-pressed={x.warbond} onClick={() => x.set({ warbond: !x.warbond })}>
            Warbond
          </button>
          <PaidInput cents={x.paid} placeholder={money(x.guess)} onSet={(cents) => x.set({ paid: cents })} />
        </div>
      </dl>
      <div className="cx-todo">
        <a className="btn btn--ghost" href={RSI_STORE_URL} target="_blank" rel="noopener noreferrer">
          <b>1</b> {i === 0 ? t('Prendre le vaisseau') : t('Acheter l’upgrade')} <Icon name="i-external" size={13} />
        </a>
        {i > 0 ? (
          <RsiLink className="btn btn--ghost" href={RSI_HANGAR_URL} ship={name(x.row ? x.row.from : x.slug)}>
            <b>2</b> {t('Appliquer dans Mon hangar')} <Icon name="i-external" size={13} />
          </RsiLink>
        ) : null}
        <button
          type="button"
          className="btn"
          onClick={() => {
            x.set({ done: !x.done })
            // done: move on to the step the chain now points at
            onGo(x.done ? i : null)
          }}
        >
          <Icon name="i-check" size={15} /> {x.done ? t('Annuler « fait »') : t('C’est fait')}
        </button>
      </div>
      {i > 0 ? <p className="cx-hint">{t('Dans Mon hangar : menu de l’upgrade › « Apply Upgrade ».')}</p> : null}
      <nav className="cx-nav" aria-label={t('Les étapes')}>
        <button type="button" className="btn btn--ghost" disabled={i === 0} onClick={() => onGo(i - 1)}>
          <Icon name="i-chevron" size={14} style={{ transform: 'rotate(90deg)' }} /> {t('Précédent')}
        </button>
        <button type="button" className="btn btn--ghost" disabled={i >= n} onClick={() => onGo(i + 1)}>
          {t('Suivant')} <Icon name="i-chevron" size={14} style={{ transform: 'rotate(-90deg)' }} />
        </button>
      </nav>
    </section>
  )
}
