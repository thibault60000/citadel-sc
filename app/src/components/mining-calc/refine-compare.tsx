'use client'

import { useState } from 'react'
import { compareMethods, RATING_LABEL } from '@/lib/mining/refining'
import { span } from '@/lib/timers/store'
import { compact, num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { Select } from '../select'
import Link, { MoreLink } from '../link'
import type { OrderDraft } from './orders'
import type { CalcData } from './types'

type Sort = 'net' | 'perHour' | 'minutes'
const SORTS: { id: Sort; label: string }[] = [
  { id: 'net', label: 'Ce qui rapporte le plus' },
  { id: 'perHour', label: 'Le plus par heure d’attente' },
  { id: 'minutes', label: 'Le plus rapide' },
]

// the nine methods for one ore at one refinery, with what is left after the fee, time and aUEC per hour
export function RefineCompare({ data, ore: oreArg, onStart }: { data: CalcData; ore?: string; onStart: (d: OrderDraft) => void }) {
  const t = useT()
  const priced = data.ores.filter((o) => o.sell)
  const [slug, setSlug] = useState(priced.find((o) => o.slug === oreArg)?.slug ?? priced.find((o) => o.slug.startsWith('quantainium'))?.slug ?? priced[0]?.slug)
  const [scu, setScu] = useState(32)
  const ore = priced.find((o) => o.slug === slug)
  const bestRef = ore?.refineries.reduce<(typeof ore.refineries)[number] | null>((a, r) => (!a || r.bonus > a.bonus ? r : a), null)
  const [station, setStation] = useState<string>('')
  const st = station || bestRef?.name || data.refineries[0] || ''
  const bonus = ore?.refineries.find((r) => r.name === st)?.bonus ?? 0
  const [sort, setSort] = useState<Sort>('net')
  if (!ore?.sell) return <p className="muted">{t('Aucun prix de vente connu pour le moment.')}</p>
  const rows = compareMethods(scu, ore.sell.price, bonus).sort((a, b) =>
    sort === 'minutes' ? a.minutes - b.minutes : sort === 'perHour' ? b.perHour - a.perHour : b.net - a.net,
  )
  const top = Math.max(...rows.map((r) => r.net), 1)
  const bestNet = rows.reduce((a, r) => (r.net > a.net ? r : a))
  const bestHour = rows.reduce((a, r) => (r.perHour > a.perHour ? r : a))
  const fastest = rows.reduce((a, r) => (r.minutes < a.minutes ? r : a))

  return (
    <div className="mc-refine">
      <section className="panel mc-box">
        <div className="mc-row3">
          <label className="mc-field">
            <span>{t('Minerai')}</span>
            <Select
              value={slug}
              onChange={setSlug}
              options={priced.map((o) => ({
                value: o.slug,
                label: t(o.name),
                icon: 'i-gem' as const,
                hint: o.sell ? `${compact(o.sell.price)} aUEC` : undefined,
              }))}
            />
          </label>
          <label className="mc-field">
            <span>{t('Quantité brute (SCU)')}</span>
            <input type="number" min={1} max={10000} value={scu} onChange={(e) => setScu(Math.max(1, Math.min(10_000, Number(e.target.value) || 1)))} />
          </label>
          <label className="mc-field">
            <span>{t('Raffinerie')}</span>
            <Select
              value={st}
              onChange={setStation}
              options={data.refineries.map((r) => {
                const b = ore.refineries.find((x) => x.name === r)?.bonus
                return {
                  value: r,
                  label: r,
                  icon: 'i-recycle' as const,
                  hint: b ? `${b > 0 ? '+' : ''}${b} %` : undefined,
                  tone: b ? (b > 0 ? ('green' as const) : ('red' as const)) : undefined,
                }
              })}
            />
          </label>
        </div>
        <p className="mc-hint">
          {t('Revendu à {price} aUEC le SCU raffiné ({place}).', {
            price: num(ore.sell.price),
            place: ore.sell.place,
          })}{' '}
          {bestRef && bestRef.bonus > 0 ? (
            <>
              {t('Raffinerie la plus douée pour ce minerai :')}{' '}
              {data.refineryHrefs?.[bestRef.name] ? <Link href={data.refineryHrefs[bestRef.name]}>{bestRef.name}</Link> : <b>{bestRef.name}</b>} (+
              {bestRef.bonus} %).
            </>
          ) : null}
        </p>
        <p className="mc-hint more-links">
          <MoreLink href={`/minerals/${ore.slug}`}>{t('Fiche du minerai')}</MoreLink>
          {data.refineryHrefs?.[st] ? <MoreLink href={data.refineryHrefs[st]}>{t('Fiche de la raffinerie')}</MoreLink> : null}
        </p>
      </section>

      <div className="mc-picks">
        <div className="mc-pick tone-green">
          <span>{t('Rapporte le plus')}</span>
          <b>{t(bestNet.m.name)}</b>
          <em>
            {compact(Math.round(bestNet.net))} aUEC · {span(bestNet.minutes * 60)}
          </em>
        </div>
        <div className="mc-pick tone-cyan">
          <span>{t('Le plus par heure')}</span>
          <b>{t(bestHour.m.name)}</b>
          <em>{compact(Math.round(bestHour.perHour))} aUEC / h</em>
        </div>
        <div className="mc-pick tone-amber">
          <span>{t('Le plus rapide')}</span>
          <b>{t(fastest.m.name)}</b>
          <em>
            {span(fastest.minutes * 60)}
            {fastest.vsBest < -0.005 ? ` · ${t('{n} % de moins', { n: Math.round(-fastest.vsBest * 100) })}` : ''}
          </em>
        </div>
      </div>

      <div className="mc-seg" role="radiogroup" aria-label={t('Classer par')}>
        {SORTS.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={sort === s.id} className={sort === s.id ? 'is-on' : ''} onClick={() => setSort(s.id)}>
            {t(s.label)}
          </button>
        ))}
      </div>

      <ol className="mc-methods">
        {rows.map((r) => (
          <li key={r.m.id}>
            <div className="mc-method-name">
              <b>{t(r.m.name)}</b>
              <span>
                {t('Rendement {v}', {
                  v: t(RATING_LABEL.yield[r.m.yield]).toLowerCase(),
                })}{' '}
                · {t(RATING_LABEL.speed[r.m.speed]).toLowerCase()} ·{' '}
                {t('coût {v}', {
                  v: t(RATING_LABEL.cost[r.m.cost]).toLowerCase(),
                })}
              </span>
            </div>
            <div className="mc-method-bar" aria-hidden="true">
              <span style={{ width: `${Math.max(2, (r.net / top) * 100)}%` }} />
            </div>
            <div className="mc-method-nums">
              <b>{compact(Math.round(r.net))}</b>
              <span>
                {num(Math.round(r.refined * 10) / 10)} SCU · {span(r.minutes * 60)} · {t('frais {n}', { n: num(Math.round(r.fee)) })}
              </span>
              <span className={r.vsBest < -0.005 ? 'is-bad' : 'is-good'}>{r.vsBest < -0.005 ? `${Math.round(r.vsBest * 100)} %` : t('meilleur')}</span>
            </div>
            <button
              type="button"
              className="mc-go"
              onClick={() =>
                onStart({
                  station: st,
                  method: r.m.id,
                  ore: ore.slug,
                  scu,
                  minutes: Math.round(r.minutes),
                  cost: Math.round(r.fee),
                })
              }
              title={t('Noter ce raffinage et lancer son chrono')}
            >
              <Icon name="i-clock" size={14} /> {t('Lancer')}
            </button>
          </li>
        ))}
      </ol>
      <p className="mc-note">
        {t(
          'Estimations : le jeu ne publie pas ces chiffres et ses infobulles sont fausses. Rendements relatifs (100 %, 85 %, 70 % de la meilleure méthode), temps et frais pour 32 SCU mis à l’échelle :',
        )}{' '}
        <a href="https://scminer.rocks/data/refineries">scminer.rocks</a> (4.10.2), {t('notes qualitatives')} <a href="https://uexcorp.space">UEX</a> {t('et')}{' '}
        <a href="https://starcitizen.tools/Refinery">starcitizen.tools</a>
        {t(', bonus des raffineries UEX. Le devis du terminal donne les vrais chiffres : choisis la méthode ici, vérifie le devis là-bas.')}
      </p>
    </div>
  )
}
