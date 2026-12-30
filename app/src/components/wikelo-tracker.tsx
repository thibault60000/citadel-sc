'use client'

import Link from '@/components/link'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { FleetCatalog, WkContract } from '@/lib/fleet/catalog'
import { addShip } from '@/lib/fleet/store'
import { nb, num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { demand, shareOut, type ContractProgress, type Demand } from '@/lib/wikelo/progress'
import { handIn, moveTracked, setCount, track, undoHandIn, untrack, useWikelo, type WikeloState } from '@/lib/wikelo/store'
import { Icon } from './icon'
import { Pic } from './pic'
import { QtyStep } from './qty-step'
import '@/styles/wikelo-tracker.css'

// glow like its ship card, in the career colour of the reward ship, else Wikelo amber
const glowOf = (c: WkContract) => ({ '--glow': c.glow ?? 'var(--amber)' })

// Wikelo tracker of « Ma flotte »: followed contracts in priority order on the left, the checklist of the picked one
// (or of every item) on the right

type View = 'all' | string

export function WikeloTracker({ cat }: { cat: FleetCatalog }) {
  const t = useT()
  const s = useWikelo()
  const byId = useMemo(() => new Map(cat.contracts.map((c) => [c.id, c])), [cat])
  const followed = s.tracked.map((id) => byId.get(id)).filter((c): c is WkContract => Boolean(c))
  const progress = shareOut(followed, s.inv)
  const needs = demand(followed, s.inv)
  const [view, setView] = useState<View | null>(null)
  const [picking, setPicking] = useState(false)

  // the picked contract while still followed, else the first one
  const current = view === 'all' ? 'all' : view && s.tracked.includes(view) ? view : (followed[0]?.id ?? null)
  const done = Object.entries(s.done)
    .map(([id, at]) => ({ c: byId.get(id), at }))
    .filter((d): d is { c: WkContract; at: string } => Boolean(d.c))
    .sort((a, b) => b.at.localeCompare(a.at))

  const follow = (id: string) => {
    track(id)
    setView(id)
    setPicking(false)
  }

  if (!followed.length)
    return (
      <section className="flt-pane" aria-label={t('Inventaire Wikelo')}>
        <div className="panel wk-start">
          <span className="flt-empty-icon flt-empty-icon--amber">
            <Icon name="i-bookmark" size={30} />
          </span>
          <div>
            <h2>{t('Quels échanges vises-tu ?')}</h2>
          </div>
        </div>
        <ContractGrid cat={cat} skip={new Set(Object.keys(s.done))} onPick={follow} />
        <DoneList done={done} />
      </section>
    )

  const missingAll = needs.filter((d) => d.missing).length
  return (
    <section className="flt-pane" aria-label={t('Inventaire Wikelo')}>
      <div className="wk-layout">
        <aside className="wk-side" aria-label={t('Mes contrats suivis')}>
          <div className="wk-side-head">
            <h2>{t('Mes contrats')}</h2>
            <button type="button" className="wk-add" onClick={() => setPicking(true)}>
              {t('+ Suivre')}
            </button>
          </div>
          <button type="button" className={`wk-tab wk-tab--all${current === 'all' ? ' is-on' : ''}`} onClick={() => setView('all')}>
            <span className="wk-tab-ico">
              <Icon name="i-box" size={18} />
            </span>
            <span className="wk-tab-body">
              <b>{t('Tous mes objets')}</b>
              <small>
                {missingAll
                  ? missingAll > 1
                    ? t('{n} objets à trouver', { n: missingAll })
                    : t('{n} objet à trouver', { n: missingAll })
                  : t('Tout est réuni')}
              </small>
            </span>
          </button>
          <ol className="wk-tabs">
            {followed.map((c, i) => {
              const p = progress[i]
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`wk-tab${current === c.id ? ' is-on' : ''}${p.ready ? ' is-ready' : ''}`}
                    onClick={() => setView(c.id)}
                    aria-current={current === c.id}
                  >
                    <span className="wk-tab-pic" style={glowOf(c)}>
                      <Pic src={c.image} alt="" tone="amber" icon="i-ship" width={160} />
                    </span>
                    <span className="wk-tab-body">
                      <b>{c.reward}</b>
                      <span className="wk-mini" style={{ '--r': p.ratio }}>
                        <i />
                      </span>
                      <small>
                        {p.ready
                          ? t('Prêt à rendre')
                          : t('{pct} % · {done}/{total} objets', { pct: Math.round(p.ratio * 100), done: p.done, total: p.lines.length })}
                      </small>
                    </span>
                    <span className="wk-tab-n" aria-label={t('Priorité {n}', { n: i + 1 })}>
                      {i + 1}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </aside>

        <div className="wk-main">
          {current === 'all' ? (
            <AllItems cat={cat} needs={needs} s={s} byId={byId} />
          ) : current ? (
            <ContractSheet
              key={current}
              c={byId.get(current)!}
              p={progress[followed.findIndex((c) => c.id === current)]}
              rank={followed.findIndex((c) => c.id === current)}
              count={followed.length}
              cat={cat}
              inv={s.inv}
              onAll={() => setView('all')}
            />
          ) : null}
        </div>
      </div>

      <DoneList done={done} />

      {picking ? (
        <Modal title={t('Suivre un contrat')} onClose={() => setPicking(false)}>
          <ContractGrid cat={cat} skip={new Set([...s.tracked, ...Object.keys(s.done)])} onPick={follow} />
        </Modal>
      ) : null}
    </section>
  )
}

// ---------------------------------------------------------------- one contract --

function ContractSheet({
  c,
  p,
  rank,
  count,
  cat,
  inv,
  onAll,
}: {
  c: WkContract
  p: ContractProgress
  rank: number
  count: number
  cat: FleetCatalog
  inv: Record<string, number>
  onAll: () => void
}) {
  const t = useT()
  const [asking, setAsking] = useState(false)
  const [spend, setSpend] = useState(true)
  const [keep, setKeep] = useState(true)
  const left = p.lines.length - p.done
  return (
    <article className={`panel wk-sheet${p.ready ? ' is-ready' : ''}`}>
      <header className="wk-sheet-head">
        <span className="wk-sheet-art" style={glowOf(c)}>
          <Pic src={c.image} alt="" tone="amber" icon="i-ship" width={640} />
        </span>
        <div className="wk-sheet-title">
          <span className="eyebrow eyebrow--amber">
            {t('Contrat n°{n}', { n: rank + 1 })} · {t(c.category)}
            {c.rank ? ` · ${t('rang {rank}', { rank: c.rank })}` : ''}
          </span>
          <h3>{c.reward}</h3>
          {c.title !== c.reward ? <p className="muted">« {t(c.title)} »</p> : null}
          <div className="wk-progress" style={{ '--r': p.ratio }}>
            <span className="wk-bar" aria-hidden="true" />
            <span className="wk-pct">
              {p.ready ? (
                <b className="wk-ready">
                  <Icon name="i-check" size={13} /> {t('Tout est réuni')}
                </b>
              ) : (
                <>
                  <b>{Math.round(p.ratio * 100)} %</b> · {t('encore {what}', { what: nb(left, 'objet') })}
                </>
              )}
            </span>
          </div>
        </div>
      </header>

      {asking ? (
        <div className="wk-handin" role="group" aria-label={t('Contrat rendu')}>
          <b>{t('Tu as rendu ce contrat à Wikelo ?')}</b>
          <label>
            <input type="checkbox" checked={spend} onChange={(e) => setSpend(e.target.checked)} /> {t('Retirer ces objets de mon inventaire')}
          </label>
          {c.ship ? (
            <label>
              <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> {t('Ajouter le {ship} à ma flotte', { ship: c.reward })}
            </label>
          ) : null}
          <span className="wk-handin-btns">
            <button
              type="button"
              className="btn"
              onClick={() => {
                handIn(c.id, c.orders, spend)
                if (c.ship && keep) addShip(c.ship, null, 'wikelo')
              }}
            >
              <Icon name="i-check" size={14} /> {t('Valider')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setAsking(false)}>
              {t('Annuler')}
            </button>
          </span>
        </div>
      ) : null}

      <div className="wk-sheet-bar">
        <span className="eyebrow">{t('À rapporter')}</span>
        <span className="muted">{nb(p.lines.length, 'objet')}</span>
      </div>
      <ul className="wk-check">
        {p.lines.map((l) => {
          const it = cat.items[l.id]
          const ok = l.got >= l.need
          const taken = Math.max(0, Math.min(l.have, l.need) - l.got)
          return (
            <li key={l.id} className={ok ? 'is-ok' : ''}>
              <span className={`wk-state${ok ? ' is-ok' : ''}`} aria-label={ok ? t('Complet') : t('Il en manque')}>
                {ok ? <Icon name="i-check" size={14} /> : num(l.need - l.got)}
              </span>
              <span className="wk-check-pic">
                <Pic src={it?.image} alt="" tone="amber" icon="i-box" width={96} />
              </span>
              <span className="wk-check-body">
                <Link href={it?.href ?? `/items/${l.id}`}>{it?.name ?? l.id}</Link>
                <small>
                  {ok ? t('{n} requis, c’est bon', { n: num(l.need) }) : t('{got} sur {need}', { got: num(l.got), need: num(l.need) })}
                  {taken
                    ? ` · ${taken > 1 ? t('{n} réservés par un contrat avant', { n: num(taken) }) : t('{n} réservé par un contrat avant', { n: num(taken) })}`
                    : ''}
                </small>
              </span>
              <QtyStep value={inv[l.id] ?? 0} onChange={(n) => setCount(l.id, n)} label={it?.name ?? l.id} />
            </li>
          )
        })}
      </ul>

      <footer className="wk-sheet-foot">
        {p.ready && !asking ? (
          <button type="button" className="btn" onClick={() => setAsking(true)}>
            <Icon name="i-check" size={14} /> {t('Je l’ai rendu')}
          </button>
        ) : null}
        <Link href={`/wikelo/${c.id}`} className="btn btn--ghost">
          {t('Où trouver les objets')}
        </Link>
        <span className="wk-sheet-tools">
          {count > 1 ? (
            <span className="wk-prio" role="group" aria-label={t('Priorité')}>
              <button type="button" onClick={() => moveTracked(c.id, -1)} disabled={rank === 0} title={t('Passer avant')}>
                <Icon name="i-arrow-up" size={13} />
              </button>
              <button type="button" onClick={() => moveTracked(c.id, 1)} disabled={rank === count - 1} title={t('Passer après')}>
                <Icon name="i-arrow-down" size={13} />
              </button>
            </span>
          ) : null}
          <button
            type="button"
            className="wk-link"
            onClick={() => {
              untrack(c.id)
              onAll()
            }}
          >
            {t('Ne plus suivre')}
          </button>
        </span>
      </footer>
    </article>
  )
}

// ---------------------------------------------------------------- every item --

type Show = 'missing' | 'full' | 'all'

function AllItems({ cat, needs, s, byId }: { cat: FleetCatalog; needs: Demand[]; s: WikeloState; byId: Map<string, WkContract> }) {
  const t = useT()
  const missing = needs.filter((d) => d.missing).length
  const [show, setShow] = useState<Show>(missing ? 'missing' : 'all')
  const list = needs
    .filter((d) => (show === 'missing' ? d.missing : show === 'full' ? !d.missing : true))
    .sort((a, b) => Number(!a.missing) - Number(!b.missing) || b.missing / b.need - a.missing / a.need)
  const needed = new Set(needs.map((d) => d.id))
  const spare = Object.entries(s.inv).filter(([id]) => !needed.has(id) && cat.items[id])
  return (
    <article className="panel wk-sheet">
      <header className="wk-sheet-plain">
        <div>
          <span className="eyebrow eyebrow--amber">{t('Vue d’ensemble')}</span>
          <h3>{t('Tous mes objets')}</h3>
        </div>
        <div className="flt-seg" role="group" aria-label={t('Afficher')}>
          {(
            [
              ['missing', t('À trouver · {n}', { n: missing })],
              ['full', t('Réunis · {n}', { n: needs.length - missing })],
              ['all', t('Tout')],
            ] as [Show, string][]
          ).map(([k, label]) => (
            <button key={k} type="button" className={show === k ? 'is-on' : ''} aria-pressed={show === k} onClick={() => setShow(k)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      <ul className="wk-check">
        {list.map((d) => {
          const it = cat.items[d.id]
          return (
            <li key={d.id} className={d.missing ? '' : 'is-ok'}>
              <span className={`wk-state${d.missing ? '' : ' is-ok'}`} aria-label={d.missing ? t('Il en manque') : t('Complet')}>
                {d.missing ? num(d.missing) : <Icon name="i-check" size={14} />}
              </span>
              <span className="wk-check-pic">
                <Pic src={it?.image} alt="" tone="amber" icon="i-box" width={96} />
              </span>
              <span className="wk-check-body">
                <Link href={it?.href ?? `/items/${d.id}`}>{it?.name ?? d.id}</Link>
                <small>
                  {t('{got} sur {need}', { got: num(Math.min(d.have, d.need)), need: num(d.need) })} ·{' '}
                  {t('pour {who}', { who: d.for.map((id) => byId.get(id)?.reward ?? id).join(', ') })}
                </small>
              </span>
              <QtyStep value={s.inv[d.id] ?? 0} onChange={(n) => setCount(d.id, n)} label={it?.name ?? d.id} />
            </li>
          )
        })}
        {!list.length ? <li className="wk-check-none muted">{show === 'missing' ? t('Il ne te manque rien, bravo.') : t('Rien ici.')}</li> : null}
      </ul>
      {spare.length ? (
        <>
          <div className="wk-sheet-bar">
            <span className="eyebrow">{t('En stock, plus demandé')}</span>
            <span className="muted">{t('aucun contrat suivi ne les prend')}</span>
          </div>
          <ul className="wk-check">
            {spare.map(([id, n]) => (
              <li key={id} className="is-spare">
                <span className="wk-state is-spare" aria-hidden="true">
                  ·
                </span>
                <span className="wk-check-pic">
                  <Pic src={cat.items[id].image} alt="" tone="amber" icon="i-box" width={96} />
                </span>
                <span className="wk-check-body">
                  <Link href={cat.items[id].href}>{cat.items[id].name}</Link>
                </span>
                <QtyStep value={n} onChange={(v) => setCount(id, v)} label={cat.items[id].name} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </article>
  )
}

// ---------------------------------------------------------------- picking --

function ContractGrid({ cat, skip, onPick }: { cat: FleetCatalog; skip: Set<string>; onPick: (id: string) => void }) {
  const t = useT()
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const list = cat.contracts.filter(
    (c) => !skip.has(c.id) && (!needle || `${c.reward} ${c.title} ${t(c.title)} ${t(c.category)}`.toLowerCase().includes(needle)),
  )
  return (
    <div className="wk-pick">
      <div className="flt-search wk-pick-search">
        <Icon name="i-search" size={16} />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('Vaisseau, armure, arme…')}
          aria-label={t('Chercher un échange')}
        />
      </div>
      <div className="wk-pick-grid">
        {list.map((c) => (
          <button key={c.id} type="button" className="panel wk-pick-card" onClick={() => onPick(c.id)}>
            <span className="wk-pick-pic" style={glowOf(c)}>
              <Pic src={c.image} alt="" tone="amber" icon="i-ship" width={240} />
              <span className="wk-pick-cat">{t(c.category)}</span>
            </span>
            <span className="wk-pick-body">
              <b>{c.reward}</b>
              {c.title !== c.reward ? <small>« {t(c.title)} »</small> : null}
              <small>{c.orders.length > 1 ? t('{n} objets à rapporter', { n: c.orders.length }) : t('{n} objet à rapporter', { n: c.orders.length })}</small>
            </span>
            <span className="wk-pick-add">{t('+ Suivre')}</span>
          </button>
        ))}
        {!list.length ? <p className="muted">{t('Aucun échange avec ce nom.')}</p> : null}
      </div>
    </div>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const t = useT()
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    document.addEventListener('keydown', onKey)
    const was = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = was
    }
  }, [])
  return (
    <div className="wk-modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel wk-modal-card">
        <div className="wk-modal-head">
          <h2>{title}</h2>
          <button type="button" className="wk-x" onClick={onClose} aria-label={t('Fermer')}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function DoneList({ done }: { done: { c: WkContract; at: string }[] }) {
  const t = useT()
  if (!done.length) return null
  return (
    <details className="wk-more">
      <summary>
        <Icon name="i-check" size={15} /> {t('Contrats rendus')} <span className="flt-tab-n">{done.length}</span>
      </summary>
      <ul className="wk-done">
        {done.map(({ c, at }) => (
          <li key={c.id}>
            <Link href={`/wikelo/${c.id}`}>{c.reward}</Link>
            <span className="muted">{new Date(at).toLocaleDateString(intlLocale())}</span>
            <button type="button" className="wk-link" onClick={() => undoHandIn(c.id)}>
              {t('Annuler')}
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
