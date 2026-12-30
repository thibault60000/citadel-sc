'use client'

import Link from '@/components/link'
import { useEffect, useState } from 'react'
import { addRefineOrder, collectOrder, deleteOrder, orderEnd, useRefineOrders, type RefineLine, type RefineOrder } from '@/lib/mining/orders'
import { BASE_YIELD, METHODS, method as methodOf, RELATIVE_YIELD } from '@/lib/mining/refining'
import { clock, useNow } from '@/lib/timers/store'
import { compact, num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { InlineConfirm } from '../floating'
import { Icon } from '../icon'
import { Select, type SelectOption } from '../select'
import type { CalcData, CalcOre } from './types'

// a method picked for an ore in the comparison
export interface OrderDraft {
  station: string
  method: string
  ore: string
  scu: number
  minutes: number
  cost: number
}

const at = (ms: number) => new Date(ms).toLocaleString(intlLocale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' })

// the terminal's quote, else the method's estimate
function refinedOf(l: RefineLine, methodId: string) {
  if (l.refined != null) return { scu: l.refined, estimated: false }
  const m = methodOf(methodId)
  return { scu: l.scu * BASE_YIELD * (m ? RELATIVE_YIELD[m.yield] : 0.85), estimated: true }
}
// value at today's best price, and what is left after the fee
export function orderValue(o: RefineOrder, ores: CalcOre[]) {
  let gross = 0
  let estimated = false
  for (const l of o.lines) {
    const r = refinedOf(l, o.method)
    estimated ||= r.estimated
    gross += r.scu * (ores.find((x) => x.slug === l.ore)?.sell?.price ?? 0)
  }
  return { gross, net: gross - o.cost, estimated }
}

function OrderForm({ data, draft, onDone }: { data: CalcData; draft: OrderDraft | null; onDone: () => void }) {
  const t = useT()
  const [station, setStation] = useState(draft?.station ?? data.refineries[0] ?? '')
  const [method, setMethod] = useState(draft?.method ?? 'dinyx')
  const [lines, setLines] = useState<{ ore: string; scu: string; refined: string }[]>([
    { ore: draft?.ore ?? data.ores[0]?.slug ?? '', scu: String(draft?.scu ?? 32), refined: '' },
  ])
  const [cost, setCost] = useState(String(draft?.cost ?? ''))
  const [h, setH] = useState(Math.floor((draft?.minutes ?? 0) / 60))
  const [m, setM] = useState((draft?.minutes ?? 0) % 60)
  const [ago, setAgo] = useState(0)
  const ok = station && lines.some((l) => l.ore && Number(l.scu) > 0) && h * 60 + m > 0
  return (
    <form
      className="panel mc-box mc-order-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!ok) return
        const parsed = lines
          .filter((l) => l.ore && Number(l.scu) > 0)
          .map((l) => ({ ore: l.ore, scu: Number(l.scu), refined: l.refined.trim() === '' ? null : Math.max(0, Number(l.refined) || 0) }))
        const names = parsed.map((l) => t(data.ores.find((o) => o.slug === l.ore)?.name.replace(/ \(brut\)$/, '') ?? l.ore))
        addRefineOrder(
          { station, method, lines: parsed, cost: Math.max(0, Number(cost) || 0), minutes: h * 60 + m, at: Date.now() - ago * 60_000 },
          `${station.replace(/ (Station|Modern Icarus Station)$/, '')} · ${names.join(', ')}`,
        )
        onDone()
      }}
    >
      <h2>
        <Icon name="i-clock" size={18} /> {t('Nouvel ordre de raffinage')}
      </h2>
      <p className="mc-hint">{t('Recopie le devis du terminal : le site lance le chrono et te prévient quand c’est prêt.')}</p>
      <div className="mc-row3">
        <label className="mc-field">
          <span>{t('Raffinerie')}</span>
          <Select value={station} onChange={setStation} options={data.refineries.map((r) => ({ value: r, label: r, icon: 'i-recycle' as const }))} />
        </label>
        <label className="mc-field">
          <span>{t('Méthode')}</span>
          <Select value={method} onChange={setMethod} options={methodOptions(t)} />
        </label>
        <label className="mc-field">
          <span>{t('Frais payés (aUEC)')}</span>
          <input type="number" min={0} value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" />
        </label>
      </div>
      <div className="mc-lines">
        {lines.map((l, i) => (
          <div key={i} className="mc-line">
            <label className="mc-field">
              <span>{t('Minerai')}</span>
              <Select
                value={l.ore}
                onChange={(v) => setLines((all) => all.map((x, j) => (j === i ? { ...x, ore: v } : x)))}
                options={data.ores.map((o) => ({ value: o.slug, label: t(o.name), icon: 'i-gem' as const }))}
              />
            </label>
            <label className="mc-field">
              <span>{t('Brut (SCU)')}</span>
              <input
                type="number"
                min={0}
                step="any"
                value={l.scu}
                onChange={(e) => setLines((all) => all.map((x, j) => (j === i ? { ...x, scu: e.target.value } : x)))}
              />
            </label>
            <label className="mc-field">
              <span>{t('Raffiné annoncé (SCU)')}</span>
              <input
                type="number"
                min={0}
                step="any"
                value={l.refined}
                placeholder={t('estimé')}
                onChange={(e) => setLines((all) => all.map((x, j) => (j === i ? { ...x, refined: e.target.value } : x)))}
              />
            </label>
            {lines.length > 1 ? (
              <button type="button" className="mc-x" onClick={() => setLines((all) => all.filter((_, j) => j !== i))} aria-label={t('Retirer ce minerai')}>
                ×
              </button>
            ) : null}
          </div>
        ))}
        {lines.length < 12 ? (
          <button
            type="button"
            className="chip chip--link"
            onClick={() => setLines((all) => [...all, { ore: data.ores[0]?.slug ?? '', scu: '', refined: '' }])}
          >
            + {t('Un autre minerai')}
          </button>
        ) : null}
      </div>
      <div className="mc-row3">
        <div className="mc-field">
          <span>{t('Durée annoncée')}</span>
          <span className="mc-hm">
            <input type="number" min={0} max={336} value={h} onChange={(e) => setH(Math.max(0, Number(e.target.value) || 0))} aria-label={t('Heures')} />h
            <input
              type="number"
              min={0}
              max={59}
              value={m}
              onChange={(e) => setM(Math.min(59, Math.max(0, Number(e.target.value) || 0)))}
              aria-label={t('Minutes')}
            />
            min
          </span>
        </div>
        <label className="mc-field">
          <span>{t('Lancé il y a (min)')}</span>
          <input type="number" min={0} max={20000} value={ago} onChange={(e) => setAgo(Math.max(0, Number(e.target.value) || 0))} />
        </label>
      </div>
      <div className="mc-form-go">
        <button type="submit" className="btn" disabled={!ok}>
          <Icon name="i-clock" size={16} /> {t('Enregistrer et lancer le chrono')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onDone}>
          {t('Annuler')}
        </button>
      </div>
    </form>
  )
}

export function Orders({
  data,
  draft,
  onDraftUsed,
  onShare,
}: {
  data: CalcData
  draft: OrderDraft | null
  onDraftUsed: () => void
  onShare: (total: number) => void
}) {
  const t = useT()
  const orders = useRefineOrders()
  const [form, setForm] = useState(Boolean(draft))
  useEffect(() => {
    if (draft) setForm(true)
  }, [draft])
  const running = orders.filter((o) => !o.collected)
  const past = orders.filter((o) => o.collected)
  const now = useNow(running.length > 0)
  const oreName = (slug: string) => t(data.ores.find((o) => o.slug === slug)?.name.replace(/ \(brut\)$/, '') ?? slug)

  const total = past.reduce((s, o) => s + orderValue(o, data.ores).net, 0)

  return (
    <div className="mc-orders">
      {form ? (
        <OrderForm
          data={data}
          draft={draft}
          onDone={() => {
            setForm(false)
            onDraftUsed()
          }}
        />
      ) : (
        <button type="button" className="btn mc-new" onClick={() => setForm(true)}>
          <Icon name="i-clock" size={16} /> {t('Noter un ordre de raffinage')}
        </button>
      )}

      <section className="mc-run" aria-label={t('En cours')}>
        <h2>
          {t('En cours')} {running.length ? <span className="chip mini chip--cyan">{running.length}</span> : null}
        </h2>
        {running.length ? (
          <ul className="mc-cards">
            {running.map((o) => {
              const end = orderEnd(o)
              const left = Math.max(0, (end - now) / 1000)
              const ready = left <= 0
              const v = orderValue(o, data.ores)
              const progress = o.minutes ? Math.min(1, 1 - left / (o.minutes * 60)) : 1
              return (
                <li key={o.id} className={`mc-card${ready ? ' is-ready' : ''}`}>
                  <div className="mc-card-top">
                    <div>
                      <b>{o.station}</b>
                      <span>
                        {t(methodOf(o.method)?.name ?? o.method)} · {o.lines.map((l) => `${num(l.scu)} SCU ${oreName(l.ore)}`).join(', ')}
                      </span>
                    </div>
                    <span className={`mc-clock${ready ? ' is-ready' : ''}`}>{ready ? t('Prêt') : clock(left)}</span>
                  </div>
                  <div className="mc-progress" aria-hidden="true">
                    <span style={{ width: `${progress * 100}%` }} />
                  </div>
                  <p className="mc-card-line">
                    {ready ? t('Terminé') : t('Prêt {at}', { at: at(end) })} · {v.estimated ? t('valeur estimée') : t('valeur')}{' '}
                    <b>{compact(Math.round(v.gross))} aUEC</b>
                    {o.cost ? ` − ${t('{n} de frais', { n: compact(o.cost) })}` : ''}
                  </p>
                  <div className="mc-card-acts">
                    <button type="button" className="btn btn--ghost" onClick={() => collectOrder(o.id)} disabled={!ready}>
                      <Icon name="i-check" size={14} /> {t('Récupéré')}
                    </button>
                    <button type="button" className="btn btn--ghost" onClick={() => onShare(Math.round(v.net))}>
                      <Icon name="i-coins" size={14} /> {t('Partager les gains')}
                    </button>
                    <InlineConfirm label={t('Supprimer')} question={t('Supprimer cet ordre ?')} yes={t('Supprimer')} onConfirm={() => deleteOrder(o.id)} />
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mc-empty">{t('Aucun raffinage en cours. Choisis une méthode dans « Quelle méthode ? », ou note directement le devis du terminal.')}</p>
        )}
      </section>

      {past.length ? (
        <section className="mc-run" aria-label={t('Récupérés')}>
          <h2>
            {t('Récupérés')} <span className="chip mini">{t('{n} aUEC nets', { n: compact(Math.round(total)) })}</span>
          </h2>
          <table className="mc-table">
            <thead>
              <tr>
                <th>{t('Date')}</th>
                <th>{t('Raffinerie')}</th>
                <th>{t('Minerais')}</th>
                <th className="num">{t('Net (aUEC)')}</th>
                <th aria-label={t('Actions')} />
              </tr>
            </thead>
            <tbody>
              {past.slice(0, 30).map((o) => {
                const v = orderValue(o, data.ores)
                return (
                  <tr key={o.id}>
                    <td>{new Date(o.collected!).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'short' })}</td>
                    <td>{o.station}</td>
                    <td>{o.lines.map((l) => oreName(l.ore)).join(', ')}</td>
                    <td className="num">
                      {num(Math.round(v.net))}
                      {v.estimated ? ' *' : ''}
                    </td>
                    <td className="mc-table-acts">
                      <button type="button" className="mc-x" onClick={() => deleteOrder(o.id)} aria-label={t('Retirer de l’historique')} title={t('Retirer')}>
                        ×
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="mc-note">{t('Valeurs au meilleur prix de vente actuel. * : quantité raffinée estimée, le devis n’a pas été noté.')}</p>
        </section>
      ) : null}
      <p className="mc-note">
        {t('Chaque ordre lance un chrono « Raffinage » : il apparaît dans')} <Link href="/timers">{t('Minuteurs')}</Link>
        {t(', sur le bouton flottant et sur ton tableau de bord. Tout reste dans ce navigateur.')}
      </p>
    </div>
  )
}

// yield, speed and price as three small gauges, coloured by yield
const gauge = (n: number) => '●'.repeat(n) + '○'.repeat(3 - n)
function methodOptions(t: ReturnType<typeof useT>): SelectOption[] {
  return METHODS.map((x) => ({
    value: x.id,
    label: t(x.name),
    icon: 'i-recycle',
    tone: x.yield === 3 ? 'green' : x.yield === 2 ? 'amber' : 'red',
    desc: t('Rendement {y} · vitesse {s} · prix {c}', { y: gauge(x.yield), s: gauge(x.speed), c: gauge(x.cost) }),
  }))
}
