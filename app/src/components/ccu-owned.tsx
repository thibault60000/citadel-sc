'use client'

import { Suspense, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ownedTotals, readsInEuros, RSI_HANGAR_URL, upgradeSaving, upgradeValue, type OwnedUpgrade } from '@/lib/ccu/model'
import { addUpgrade, removeUpgrade, updateUpgrade, useCcu } from '@/lib/ccu/store'
import type { FleetCatalog, FleetCatShip } from '@/lib/fleet/catalog'
import { useFleet } from '@/lib/fleet/store'
import { useT } from '@/i18n/client'
import { Chosen, day, money, PaidInput, ShipLink, ShipPick, StorePrice, Thumb, usd, type Names } from './ccu-shared'
import { useLang } from '@/i18n/client'
import { InlineConfirm } from './floating'
import { Icon } from './icon'
import { RsiLink } from './rsi-link'
import { ViewSwitch } from './view-switch'

// « Mes upgrades »: upgrades noted one by one, each with an optional start and arrival; no chain to build

export function OwnedUpgrades({ cat, by, name }: { cat: FleetCatalog; by: Map<string, FleetCatShip>; name: Names }) {
  const t = useT()
  const { upgrades } = useCcu()
  const fleet = useFleet()
  const sum = useMemo(() => ownedTotals(upgrades, cat.prices), [upgrades, cat.prices])
  const owned = useMemo(
    () => [...new Set(fleet.ships.map((s) => s.slug))].map((slug) => by.get(slug)).filter((s): s is FleetCatShip => Boolean(s)),
    [fleet.ships, by],
  )
  // reserve first, applied ones after, each in noting order
  const list = useMemo(() => [...upgrades].sort((a, b) => Number(a.applied) - Number(b.applied)), [upgrades])

  return (
    <div className="cu">
      {upgrades.length ? (
        <>
          <dl className="cu-sum">
            <div className="cu-sum-main">
              <dt>{t('En réserve')}</dt>
              <dd>{sum.reserve}</dd>
              <small>
                {sum.reserve
                  ? t('valeur {v} · payé {p}', {
                      v: money(sum.reserveValue),
                      p: money(sum.reservePaid),
                    })
                  : t('rien en attente')}
              </small>
            </div>
            <div>
              <dt>{t('Appliqués')}</dt>
              <dd>{sum.applied}</dd>
            </div>
            <div>
              <dt>{t('Payé au total')}</dt>
              <dd>{money(sum.paid)}</dd>
            </div>
            <div>
              <dt>{t('Valeur obtenue')}</dt>
              <dd>{money(sum.value)}</dd>
            </div>
            <div>
              <dt>{t('Économisé')}</dt>
              <dd className={sum.saved > 0 ? 'is-win' : ''}>{sum.saved > 0 ? `+${usd(sum.saved)}` : money(sum.saved)}</dd>
            </div>
          </dl>
          {sum.unknown ? (
            <p className="muted cu-note">{t('{n} sans chiffre complet : précise les deux vaisseaux et le prix payé pour les compter.', { n: sum.unknown })}</p>
          ) : null}
        </>
      ) : (
        <p className="muted cu-empty">
          {t(
            'Note ici les upgrades que tu as achetés, même sans objectif : le vaisseau de départ ou d’arrivée peut rester vide. Tu vois ce que chacun te fait gagner et ce qu’il te reste en réserve.',
          )}
        </p>
      )}

      <AddUpgrade cat={cat} by={by} owned={owned} />

      {list.length ? (
        // the view comes from the address (?view=table), like the other listings
        <Suspense fallback={<UpgradeCards list={list} cat={cat} by={by} name={name} owned={owned} />}>
          <UpgradeList list={list} cat={cat} by={by} name={name} owned={owned} />
        </Suspense>
      ) : null}
    </div>
  )
}

type ListProps = { list: OwnedUpgrade[]; cat: FleetCatalog; by: Map<string, FleetCatShip>; name: Names; owned: FleetCatShip[] }

function UpgradeList(props: ListProps) {
  const t = useT()
  const lines = useSearchParams().get('view') === 'table'
  return (
    <>
      <div className="cu-listbar">
        <span className="muted">{props.list.length === 1 ? t('1 upgrade') : t('{n} upgrades', { n: props.list.length })}</span>
        <ViewSwitch />
      </div>
      {lines ? <UpgradeTable {...props} /> : <UpgradeCards {...props} />}
      <PriceNote eur={props.cat.eur} />
    </>
  )
}

// the store's price, turned into euros for the euro languages
function PriceNote({ eur }: { eur: { rate: number; date: string } | null }) {
  const t = useT()
  const lang = useLang()
  return (
    <p className="muted cu-note cu-pricenote">
      {eur && readsInEuros(lang, eur)
        ? t(
            'Sous chaque vaisseau : son prix dans la boutique, converti en euros au taux de la Banque centrale européenne du {d}. Montant indicatif, hors taxes.',
            { d: day(eur.date) },
          )
        : t('Sous chaque vaisseau : son prix dans la boutique, hors taxes.')}
    </p>
  )
}

const UpgradeCards = ({ list, cat, by, name, owned }: ListProps) => (
  <ul className="cu-list">
    {list.map((u) => (
      <li key={u.id}>
        <UpgradeCard u={u} cat={cat} by={by} name={name} owned={owned} />
      </li>
    ))}
  </ul>
)

// ---------------------------------------------------------------- table --

type SortKey = 'from' | 'to' | 'state' | 'value' | 'paid' | 'saving'
type Sort = { key: SortKey; dir: 'asc' | 'desc' } | null

const gain = (saving: number | null) => (saving == null ? '—' : saving > 0 ? `+${usd(saving)}` : saving === 0 ? usd(0) : `−${usd(-saving)}`)

// one upgrade per line, sortable; ships are changed in the cards view
function UpgradeTable({ list, cat, by, name }: ListProps) {
  const t = useT()
  const [sort, setSort] = useState<Sort>(null)
  const rows = useMemo(() => {
    const r = list.map((u) => ({ u, value: upgradeValue(u, cat.prices), saving: upgradeSaving(u, cat.prices) }))
    if (!sort) return r
    const key = (x: (typeof r)[number]): string | number | null => {
      if (sort.key === 'from') return x.u.from ? name(x.u.from) : null
      if (sort.key === 'to') return x.u.to ? name(x.u.to) : null
      if (sort.key === 'state') return Number(x.u.applied)
      if (sort.key === 'paid') return x.u.paid
      return sort.key === 'value' ? x.value : x.saving
    }
    // the lines with no figure stay at the bottom, whatever the direction
    return [...r].sort((a, b) => {
      const ka = key(a)
      const kb = key(b)
      if (ka == null || kb == null) return ka == null ? (kb == null ? 0 : 1) : -1
      const c = typeof ka === 'number' && typeof kb === 'number' ? ka - kb : String(ka).localeCompare(String(kb))
      return sort.dir === 'asc' ? c : -c
    })
  }, [list, cat.prices, sort, name])
  const sum = useMemo(() => ownedTotals(list, cat.prices), [list, cat.prices])
  const head = (key: SortKey, label: string, num = false) => (
    <th className={num ? 'is-num' : ''} aria-sort={sort?.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() =>
          // first click: biggest figures (or a to z) first, then the other way, then list order
          setSort((s) => (s?.key !== key ? { key, dir: num ? 'desc' : 'asc' } : s.dir === (num ? 'desc' : 'asc') ? { key, dir: num ? 'asc' : 'desc' } : null))
        }
      >
        {label}
        <i className={`cu-arrow${sort?.key === key ? ` is-${sort.dir}` : ''}`} aria-hidden="true" />
      </button>
    </th>
  )
  const ship = (slug: string | null, empty: string) =>
    slug ? (
      <span className="cu-tship">
        <Thumb by={by} slug={slug} className="cu-tpic" width={96} />
        <span className="cu-tname">
          <ShipLink slug={slug} name={name} />
          <StorePrice slug={slug} prices={cat.prices} eur={cat.eur} />
        </span>
      </span>
    ) : (
      <span className="muted">{empty}</span>
    )
  return (
    <div className="cu-twrap">
      <table className="cu-table">
        <thead>
          <tr>
            {head('from', t('Départ'))}
            <th aria-hidden="true" />
            {head('to', t('Arrivée'))}
            {head('state', t('État'))}
            {head('value', t('Valeur'), true)}
            {head('paid', t('Payé'), true)}
            {head('saving', t('Tu gagnes'), true)}
            <th>
              <span className="sr-only">{t('Actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ u, value, saving }) => (
            <tr key={u.id} className={u.applied ? 'is-applied' : ''}>
              <td>{ship(u.from, t('Départ non précisé'))}</td>
              <td className="cu-tarrow" aria-hidden="true">
                →
              </td>
              <td>{ship(u.to, t('Arrivée non précisée'))}</td>
              <td>
                <span className="cu-tstate">
                  <button
                    type="button"
                    className={`chip cu-state${u.applied ? '' : ' chip--cyan'}`}
                    title={u.applied ? t('Remettre en réserve') : t('Marquer appliqué')}
                    onClick={() => updateUpgrade(u.id, { applied: !u.applied })}
                  >
                    {u.applied ? t('Appliqué') : t('En réserve')}
                  </button>
                  <button
                    type="button"
                    className={`cx-wb${u.warbond ? ' is-on' : ''}`}
                    aria-pressed={u.warbond}
                    onClick={() => updateUpgrade(u.id, { warbond: !u.warbond })}
                  >
                    WB
                  </button>
                </span>
              </td>
              <td className="is-num">{money(value)}</td>
              <td className="is-num">
                <PaidInput cents={u.paid} placeholder="10" onSet={(c) => updateUpgrade(u.id, { paid: c })} />
              </td>
              <td className={`is-num${saving != null && saving > 0 ? ' is-win' : ''}`}>{gain(saving)}</td>
              <td>
                <span className="cu-tact">
                  {!u.applied && u.from ? (
                    <RsiLink className="cu-ticon" href={RSI_HANGAR_URL} ship={name(u.from)}>
                      <Icon name="i-external" size={14} />
                      <span className="sr-only">{t('Appliquer dans Mon hangar')}</span>
                    </RsiLink>
                  ) : null}
                  <InlineConfirm label="" hint={t('Retirer cet upgrade')} question={t('Retirer ?')} yes={t('Oui')} onConfirm={() => removeUpgrade(u.id)} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={4}>{t('Total')}</th>
            <td className="is-num">{money(sum.value)}</td>
            <td className="is-num">{money(sum.paid)}</td>
            <td className={`is-num${sum.saved > 0 ? ' is-win' : ''}`}>{gain(sum.saved)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

// ---------------------------------------------------------------- add --

function AddUpgrade({ cat, by, owned }: { cat: FleetCatalog; by: Map<string, FleetCatShip>; owned: FleetCatShip[] }) {
  const t = useT()
  const [from, setFrom] = useState<FleetCatShip | null>(null)
  const [to, setTo] = useState<FleetCatShip | null>(null)
  const [paid, setPaid] = useState<number | null>(null)
  const [warbond, setWarbond] = useState(false)
  const [applied, setApplied] = useState(false)
  // a new key after a reset makes the paid box start empty again
  const [round, setRound] = useState(0)
  // folded until asked, since the list is what the page is for
  const [open, setOpen] = useState(false)
  const reset = () => {
    setFrom(null)
    setTo(null)
    setPaid(null)
    setWarbond(false)
    setApplied(false)
    setRound((n) => n + 1)
    setOpen(false)
  }
  if (!open)
    return (
      <button type="button" className="btn cu-open" aria-expanded="false" onClick={() => setOpen(true)}>
        {t('Ajouter un upgrade')}
      </button>
    )
  return (
    <section className="ccu-card cu-add" aria-label={t('Ajouter un upgrade')}>
      <header className="cu-add-head">
        <h2>{t('Ajouter un upgrade')}</h2>
        <button type="button" className="btn btn--ghost" aria-expanded="true" onClick={() => setOpen(false)}>
          {t('Replier')}
        </button>
      </header>
      <div className="cu-add-ships">
        <div>
          <h3>{t('Départ (facultatif)')}</h3>
          {from ? (
            <Chosen name={from.name} onClear={() => setFrom(null)} />
          ) : (
            <ShipPick ships={cat.ships} suggest={owned} by={by} placeholder={t('Wolf, Meteor, Aurora…')} label={t('Vaisseau de départ')} onPick={setFrom} />
          )}
        </div>
        <div>
          <h3>{t('Arrivée (facultatif)')}</h3>
          {to ? (
            <Chosen name={to.name} onClear={() => setTo(null)} />
          ) : (
            <ShipPick ships={cat.ships} by={by} placeholder={t('Alpha Wolf, Eclipse, Carrack…')} label={t('Vaisseau d’arrivée')} onPick={setTo} />
          )}
        </div>
      </div>
      <div className="cu-add-go">
        <PaidInput key={round} cents={paid} placeholder="10" onSet={setPaid} />
        <button type="button" className={`cx-wb${warbond ? ' is-on' : ''}`} aria-pressed={warbond} onClick={() => setWarbond(!warbond)}>
          Warbond
        </button>
        <label className="cu-check">
          <input type="checkbox" checked={applied} onChange={(e) => setApplied(e.target.checked)} /> {t('Déjà appliqué à un vaisseau')}
        </label>
        <button
          type="button"
          className="btn"
          disabled={!from && !to}
          onClick={() => {
            if (!from && !to) return
            addUpgrade({
              from: from?.slug ?? null,
              to: to?.slug ?? null,
              paid,
              warbond,
              applied,
            })
            reset()
          }}
        >
          <Icon name="i-check" size={15} /> {t('Ajouter à mes upgrades')}
        </button>
      </div>
      {!from && !to ? <p className="muted cu-hint">{t('Choisis au moins un vaisseau : le départ ou l’arrivée.')}</p> : null}
    </section>
  )
}

// ---------------------------------------------------------------- card --

type Side = 'from' | 'to'

function UpgradeCard({ u, cat, by, name, owned }: { u: OwnedUpgrade; cat: FleetCatalog; by: Map<string, FleetCatShip>; name: Names; owned: FleetCatShip[] }) {
  const t = useT()
  const [edit, setEdit] = useState<Side | null>(null)
  const value = upgradeValue(u, cat.prices)
  const saving = upgradeSaving(u, cat.prices)
  const set = (side: Side, slug: string | null) => {
    // an upgrade keeps at least one ship
    if (!slug && !(side === 'from' ? u.to : u.from)) return
    updateUpgrade(u.id, { [side]: slug })
    setEdit(null)
  }
  const slot = (side: Side) => {
    const slug = side === 'from' ? u.from : u.to
    const empty = side === 'from' ? t('Départ non précisé') : t('Arrivée non précisée')
    return (
      <div className={`cu-ship${slug ? '' : ' is-empty'}`}>
        {slug ? <Thumb by={by} slug={slug} className="cx-pic--big" width={300} /> : <span className="cx-pic cx-pic--big cu-blank" aria-hidden="true" />}
        <p>{slug ? <ShipLink slug={slug} name={name} /> : <span className="muted">{empty}</span>}</p>
        {slug ? <StorePrice slug={slug} prices={cat.prices} eur={cat.eur} /> : null}
        <button type="button" className="cu-link" onClick={() => setEdit(edit === side ? null : side)} aria-expanded={edit === side}>
          {slug ? t('Changer') : t('Préciser')}
        </button>
      </div>
    )
  }
  return (
    <article className={`ccu-card cu-card${u.applied ? ' is-applied' : ''}`}>
      <header>
        <span className={`chip cu-state${u.applied ? '' : ' chip--cyan'}`}>{u.applied ? t('Appliqué') : t('En réserve')}</span>
        {u.warbond ? <span className="chip cu-wb">Warbond</span> : null}
      </header>
      <div className="cu-ships">
        {slot('from')}
        <span className="cx-arrow" aria-hidden="true">
          →
        </span>
        {slot('to')}
      </div>
      {edit ? (
        <div className="cu-edit">
          <ShipPick
            ships={cat.ships}
            suggest={edit === 'from' ? owned : undefined}
            by={by}
            placeholder={edit === 'from' ? t('Wolf, Meteor, Aurora…') : t('Alpha Wolf, Eclipse, Carrack…')}
            label={edit === 'from' ? t('Vaisseau de départ') : t('Vaisseau d’arrivée')}
            onPick={(s) => set(edit, s.slug)}
          />
          {(edit === 'from' ? u.from : u.to) ? (
            <button type="button" className="cu-link" onClick={() => set(edit, null)}>
              {edit === 'from' ? t('Retirer le départ') : t('Retirer l’arrivée')}
            </button>
          ) : null}
        </div>
      ) : null}
      <dl className="cx-facts cu-facts">
        <div>
          <dt>{t('Valeur de l’upgrade')}</dt>
          <dd>{money(value)}</dd>
        </div>
        <div>
          <dt>{t('Payé')}</dt>
          <dd>
            <PaidInput cents={u.paid} placeholder="10" onSet={(c) => updateUpgrade(u.id, { paid: c })} />
          </dd>
        </div>
        <div>
          <dt>{t('Tu gagnes')}</dt>
          <dd className={saving != null && saving > 0 ? 'is-win' : ''}>
            {saving == null ? '—' : saving > 0 ? `+${usd(saving)}` : saving === 0 ? usd(0) : `−${usd(-saving)}`}
          </dd>
        </div>
      </dl>
      {value == null ? (
        <p className="muted cu-hint">
          {u.from && u.to
            ? t('Un des deux vaisseaux n’a pas de prix connu : le gain ne peut pas être calculé.')
            : t('Précise le départ et l’arrivée pour voir la valeur de cet upgrade.')}
        </p>
      ) : null}
      <div className="cu-act">
        <label className="cu-check">
          <input type="checkbox" checked={u.warbond} onChange={(e) => updateUpgrade(u.id, { warbond: e.target.checked })} /> Warbond
        </label>
        {u.applied ? (
          <button type="button" className="btn btn--ghost" onClick={() => updateUpgrade(u.id, { applied: false })}>
            {t('Remettre en réserve')}
          </button>
        ) : (
          <>
            {u.from ? (
              <RsiLink className="btn btn--ghost" href={RSI_HANGAR_URL} ship={name(u.from)}>
                {t('Appliquer dans Mon hangar')} <Icon name="i-external" size={13} />
              </RsiLink>
            ) : null}
            <button type="button" className="btn" onClick={() => updateUpgrade(u.id, { applied: true })}>
              <Icon name="i-check" size={15} /> {t('Marquer appliqué')}
            </button>
          </>
        )}
        <InlineConfirm label="" hint={t('Retirer cet upgrade')} question={t('Retirer ?')} yes={t('Oui')} onConfirm={() => removeUpgrade(u.id)} />
      </div>
    </article>
  )
}
