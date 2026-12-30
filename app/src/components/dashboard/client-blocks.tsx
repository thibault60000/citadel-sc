'use client'

import Link from '@/components/link'
import type { FleetCatShip, WkContract, WkItem } from '@/lib/fleet/catalog'
import { useFleet } from '@/lib/fleet/store'
import { focus, ownedTotals, totals, upgradeSaving, upgradeValue, type Prices } from '@/lib/ccu/model'
import { useCcu } from '@/lib/ccu/store'
import { useHydrated } from '@/lib/local-store'
import { dollars, num, plural } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { shareOut } from '@/lib/wikelo/progress'
import { useWikelo } from '@/lib/wikelo/store'
import { Icon } from '../icon'
import { Feature, Figs, Goal, Notches, Row, Rows } from './parts'
import { shipUrlSlug } from '@/lib/ships/url'

// dashboard blocks that read browser storage (followed wikelo contracts, fleet)

const Wait = () => <div className="dash-wait" aria-hidden="true" />

export function WikeloMineBlock({
  contracts,
  items,
  compact,
}: {
  contracts: WkContract[]
  items: Record<string, WkItem>
  // names and bars only, without what is missing
  compact: boolean
}) {
  const t = useT()
  const ready = useHydrated()
  const s = useWikelo()
  if (!ready) return <Wait />
  const byId = new Map(contracts.map((c) => [c.id, c]))
  const followed = s.tracked.map((id) => byId.get(id)).filter((c): c is WkContract => Boolean(c))
  if (!followed.length)
    return (
      <p className="muted dash-empty-line">
        {t('Tu ne suis aucun contrat.')} <Link href="/wikelo">{t('Choisis-en un sur Wikelo →')}</Link>
      </p>
    )
  const progress = shareOut(followed, s.inv)
  return (
    <ul className={`dgos${compact ? ' is-compact' : ''}`}>
      {followed.map((c, i) => {
        const p = progress[i]
        const missing = p.lines.filter((l) => l.got < l.need).slice(0, 3)
        return (
          <Goal
            key={c.id}
            href={`/wikelo/${c.id}`}
            image={c.image}
            icon="i-bookmark"
            name={c.reward}
            ready={p.ready}
            fig={p.ready ? t('Tout est réuni') : `${Math.round(p.ratio * 100)} %`}
            gauge={<Notches r={p.ratio} />}
            note={
              compact || p.ready ? null : (
                <>
                  {t('manque')}{' '}
                  {missing.map((l, j) => (
                    <span key={l.id}>
                      {j ? ', ' : ''}
                      {num(l.need - l.got)} {items[l.id]?.name ?? l.id}
                    </span>
                  ))}
                  {p.lines.length - p.done > missing.length ? '…' : ''}
                </>
              )
            }
          />
        )
      })}
    </ul>
  )
}

// compact lists the names only
export function FleetBlock({ ships, full, compact }: { ships: FleetCatShip[]; full: boolean; compact: boolean }) {
  const t = useT()
  const ready = useHydrated()
  const fleet = useFleet()
  if (!ready) return <Wait />
  const bySlug = new Map(ships.map((s) => [s.slug, s]))
  const rows = fleet.ships
    .map((f) => ({ f, s: bySlug.get(f.slug) }))
    .filter((r): r is { f: (typeof fleet.ships)[number]; s: FleetCatShip } => Boolean(r.s))
    .sort((a, b) => (b.s.size ?? 0) - (a.s.size ?? 0))
  if (!rows.length)
    return (
      <p className="muted dash-empty-line">
        {t('Ta flotte est vide.')} <Link href="/fleet">{t('Ajoute tes vaisseaux →')}</Link>
      </p>
    )
  const cargo = rows.reduce((n, r) => n + (r.s.cargo ?? 0), 0)
  if (compact)
    return (
      <Rows cols>
        {rows.map(({ f, s }) => (
          <Row
            key={f.id}
            href={`/ships/${shipUrlSlug(s.slug)}`}
            image={s.image}
            icon="i-ship"
            name={s.name}
            sub={[f.nickname ? `« ${f.nickname} »` : '', f.build?.label].filter(Boolean).join(' · ')}
            fig={s.cargo ? num(s.cargo) : null}
            unit="SCU"
          />
        ))}
      </Rows>
    )
  const max = full ? 12 : 6
  const crew = rows.reduce((n, r) => n + (r.s.crew ?? 0), 0)
  return (
    <div className="dfl">
      <Figs
        items={[
          { value: num(rows.length), label: plural(rows.length, 'vaisseau', 'vaisseaux') },
          ...(cargo ? [{ value: num(cargo), label: t('SCU de soute') }] : []),
          ...(crew ? [{ value: num(crew), label: t('places d’équipage') }] : []),
        ]}
      />
      <ul className="dfl-ships">
        {rows.slice(0, max).map(({ f, s }, i) => (
          <li key={f.id}>
            <Feature
              href={`/ships/${shipUrlSlug(s.slug)}`}
              image={s.image}
              icon="i-ship"
              small
              width={i ? 320 : 640}
              kicker={
                f.build ? (
                  <>
                    <Icon name="i-wrench" size={11} /> {f.build.label}
                  </>
                ) : null
              }
              title={s.name}
              sub={f.nickname ? `« ${f.nickname} »` : s.role ? t(s.role) : null}
            />
          </li>
        ))}
        {rows.length > max ? (
          <li>
            <Link href="/fleet" className="dfl-more">
              <b>+{rows.length - max}</b>
              <small>{t('Toute ta flotte')}</small>
            </Link>
          </li>
        ) : null}
      </ul>
    </div>
  )
}

// progress of each CCU chain, its next purchase and what is left to pay
// figures are the chains page estimates (store price list); compact shows one line per chain
export function CcuMineBlock({ ships, prices, compact }: { ships: { slug: string; name: string; image: string | null }[]; prices: Prices; compact: boolean }) {
  const t = useT()
  const ready = useHydrated()
  const { chains } = useCcu()
  if (!ready) return <Wait />
  if (!chains.length)
    return (
      <p className="muted dash-empty-line">
        {t('Tu n’as aucune chaîne CCU.')} <Link href="/ccu-chains">{t('Crée ta première chaîne →')}</Link>
      </p>
    )
  const by = new Map(ships.map((s) => [s.slug, s]))
  const name = (slug: string) => by.get(slug)?.name ?? slug
  const usd = (cents: number) => dollars(cents / 100)
  const rows = chains.map((c) => {
    const tt = totals(c, prices)
    const at = focus(c)
    const parts = c.steps.length + 1
    const done = tt.doneSteps + (c.start.done ? 1 : 0)
    const goal = c.target ?? tt.last
    const label = c.name || `${name(c.start.slug)} → ${name(goal)}`
    // the start pledge, else the first step not done
    const next =
      at === null ? null : at === 0 ? { slug: c.start.slug, cost: null as number | null } : { slug: c.steps[at - 1].slug, cost: tt.rows[at - 1].cost }
    return { c, tt, done, parts, label, next }
  })
  return (
    <ul className={`dgos${compact ? ' is-compact' : ''}`}>
      {rows.map(({ c, tt, done, parts, label, next }) => (
        <Goal
          key={c.id}
          href="/ccu-chains"
          image={by.get(c.target ?? tt.last)?.image}
          icon="i-ship"
          name={label}
          ready={!next}
          fig={next ? usd(tt.left) : t('Terminée')}
          unit={next ? t('à payer') : null}
          gauge={<Notches r={done / parts} of={parts} />}
          note={
            <>
              <b>{t('Étape {a} sur {b}', { a: done, b: parts })}</b>
              {next && !compact
                ? ` · ${
                    c.start.done || next.slug !== c.start.slug
                      ? t('Prochain : {ship}', { ship: name(next.slug) })
                      : t('Départ : {ship}', { ship: name(next.slug) })
                  }${next.cost != null ? ` · ${usd(next.cost)}` : ''}`
                : ''}
              {!compact && tt.saving != null && tt.saving > 0 ? ` · ${t('Économie {n}', { n: usd(tt.saving) })}` : ''}
            </>
          }
        />
      ))}
    </ul>
  )
}

// upgrades held (« Mes upgrades » on the CCU page), one line per upgrade still in reserve
// applied ones only count in the totals
export function CcuOwnedBlock({
  ships,
  prices,
  full,
  compact,
}: {
  ships: { slug: string; name: string; image: string | null }[]
  prices: Prices
  full: boolean
  compact: boolean
}) {
  const t = useT()
  const ready = useHydrated()
  const { upgrades } = useCcu()
  if (!ready) return <Wait />
  if (!upgrades.length)
    return (
      <p className="muted dash-empty-line">
        {t('Tu n’as noté aucun upgrade.')} <Link href="/ccu-chains">{t('Note le premier →')}</Link>
      </p>
    )
  const by = new Map(ships.map((s) => [s.slug, s]))
  const name = (slug: string | null) => (slug ? (by.get(slug)?.name ?? slug) : '?')
  const usd = (cents: number) => dollars(cents / 100)
  const sum = ownedTotals(upgrades, prices)
  const reserve = upgrades.filter((u) => !u.applied)
  const max = compact ? 3 : full ? 8 : 5
  return (
    <div className="dow">
      <Figs
        items={[
          { value: num(sum.reserve), label: t('en réserve') },
          { value: usd(sum.paid), label: t('payés') },
          ...(sum.saved > 0 ? [{ value: usd(sum.saved), label: t('économisés'), good: true }] : []),
        ]}
      />
      {reserve.length ? (
        <Rows cols>
          {reserve.slice(0, max).map((u) => {
            const saving = upgradeSaving(u, prices)
            const value = upgradeValue(u, prices)
            return (
              <Row
                key={u.id}
                href="/ccu-chains"
                image={(u.to && by.get(u.to)?.image) || null}
                icon="i-ship"
                name={
                  <>
                    {name(u.from)} → {name(u.to)}
                  </>
                }
                sub={`${u.paid != null ? t('payé {n}', { n: usd(u.paid) }) : t('prix payé inconnu')}${value != null ? ` · ${t('valeur {n}', { n: usd(value) })}` : ''}`}
                fig={saving != null && saving > 0 ? `+${usd(saving)}` : null}
                good
              />
            )
          })}
        </Rows>
      ) : (
        <p className="muted dash-empty-line">{t('Rien en réserve : tout est appliqué.')}</p>
      )}
      {reserve.length > max ? (
        <Link href="/ccu-chains" className="link-more">
          {t('Et {n} de plus →', { n: reserve.length - max })}
        </Link>
      ) : null}
    </div>
  )
}
