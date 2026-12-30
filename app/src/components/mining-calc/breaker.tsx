'use client'

import { useState } from 'react'
import { track } from '@/lib/analytics/client'
import { useFleet } from '@/lib/fleet/store'
import type { MiningGearFile } from '@/lib/mining/gear-types'
import { breakCheck, headSizes, setupStats, shipLasers, stockSetup, type BreakVerdict, type Rock, type ShipSetup } from '@/lib/mining/loadout'
import { deleteSetup, miningSetups, saveSetup } from '@/lib/mining/orders'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { InlineConfirm } from '../floating'
import { MoreLink } from '../link'
import { Icon } from '../icon'
import { Select } from '../select'
import type { CalcData } from './types'

const VERDICT: Record<BreakVerdict, { label: string; tone: string; text: string }> = {
  ok: {
    label: 'Ça casse',
    tone: 'green',
    text: 'Ta puissance couvre le rocher avec de la marge : monte doucement dans la zone verte.',
  },
  tight: {
    label: 'Délicat',
    tone: 'amber',
    text: 'Ça passe de justesse, ou avec beaucoup trop de puissance : dose le gaz au plus près.',
  },
  over: {
    label: 'Trop puissant',
    tone: 'amber',
    text: 'Même au minimum, tes lasers dépassent ce qu’il faut : coupe un laser ou change de tête.',
  },
  no: {
    label: 'Ça ne casse pas',
    tone: 'red',
    text: 'Il te manque de la puissance : regarde les pistes ci-dessous.',
  },
}
const BAND = {
  stable: { label: 'Stable', tone: 'green', text: 'La jauge reste calme.' },
  unstable: {
    label: 'Instable',
    tone: 'amber',
    text: 'La jauge bouge : garde le curseur au centre de la zone verte.',
  },
  extreme: {
    label: 'Très instable',
    tone: 'red',
    text: 'Risque d’explosion : monte très doucement, un gadget Boremax ou un module Rime calment le rocher.',
  },
}

const gearOf = (d: CalcData) => ({ ...d, handTools: [], pods: [], wear: [], version: '' }) as MiningGearFile
const pctText = (f: number) => {
  const v = Math.round((f - 1) * 1000) / 10
  return v === 0 ? '0 %' : `${v > 0 ? '+' : ''}${v.toLocaleString(intlLocale())} %`
}

// a module's change to the laser power, shown on the right of its line
const pct = (v: number | null) => (v ? `${v > 0 ? '+' : ''}${v} %` : undefined)

// the vehicle, then each head's laser and modules
function ShipEditor({ data, ship, onChange, onRemove }: { data: CalcData; ship: ShipSetup; onChange: (s: ShipSetup) => void; onRemove?: () => void }) {
  const t = useT()
  const gear = gearOf(data)
  const sizes = headSizes(gear, ship.vehicle)
  const lasers = (size: number) => data.lasers.filter((l) => l.size === size)
  const v = data.vehicles.find((x) => x.slug === ship.vehicle)
  return (
    <div className="mc-ship">
      <div className="mc-ship-head">
        <label className="mc-field">
          <span>{t('Vaisseau')}</span>
          <Select
            value={ship.vehicle}
            onChange={(slug) => onChange(stockSetup(gear, slug) ?? ship)}
            options={data.vehicles.map((x) => ({ value: x.slug, label: x.name, icon: 'i-ship' as const, hint: x.cargo ? `${num(x.cargo)} SCU` : undefined }))}
          />
        </label>
        {v?.cargo ? <span className="chip mini">{num(v.cargo)} SCU</span> : null}
        {onRemove ? (
          <button
            type="button"
            className="mc-x"
            onClick={onRemove}
            aria-label={v?.name ? t('Retirer {name}', { name: v.name }) : t('Retirer ce vaisseau')}
            title={t('Retirer ce vaisseau')}
          >
            ×
          </button>
        ) : null}
      </div>
      {ship.heads.map((h, i) => {
        const laser = data.lasers.find((l) => l.slug === h.laser)
        const slots = laser?.moduleSlots ?? 0
        const setHead = (patch: Partial<ShipSetup['heads'][number]>) =>
          onChange({
            ...ship,
            heads: ship.heads.map((x, j) => (j === i ? { ...x, ...patch } : x)),
          })
        return (
          <div key={i} className="mc-head">
            <label className="mc-field">
              <span>{ship.heads.length > 1 ? t('Tête {n}', { n: i + 1 }) : t('Tête de minage')}</span>
              <Select
                value={h.laser ?? ''}
                onChange={(v) => setHead({ laser: v || null, modules: [] })}
                options={lasers(sizes[i] ?? 1).map((l) => ({
                  value: l.slug,
                  label: l.name.replace(/ Mining Laser$/, ''),
                  icon: 'i-pick' as const,
                  hint: `S${l.size}`,
                }))}
              />
            </label>
            {Array.from({ length: slots }, (_, k) => (
              <label key={k} className="mc-field">
                <span>{t('Module {n}', { n: k + 1 })}</span>
                <Select
                  value={h.modules[k] ?? ''}
                  onChange={(v) =>
                    setHead({
                      modules: Array.from({ length: slots }, (_, j) => (j === k ? v : (h.modules[j] ?? ''))),
                    })
                  }
                  options={[
                    { value: '', label: t('Aucun'), icon: 'i-undo' },
                    ...data.modules
                      .filter((m) => m.kind === 'passive')
                      .map((m) => ({
                        value: m.slug,
                        label: m.name.replace(/ Module$/, ''),
                        icon: 'i-chip' as const,
                        hint: pct(m.power),
                        group: t('Passifs (toujours actifs)'),
                      })),
                    ...data.modules
                      .filter((m) => m.kind === 'active')
                      .map((m) => ({
                        value: m.slug,
                        label: m.name.replace(/ Module$/, ''),
                        icon: 'i-clock' as const,
                        hint: pct(m.power),
                        group: t('Actifs (le temps de leur effet)'),
                      })),
                  ]}
                />
              </label>
            ))}
          </div>
        )
      })}
    </div>
  )
}

export function Breaker({ data, ore: oreArg }: { data: CalcData; ore?: string }) {
  const t = useT()
  const gear = gearOf(data)
  const fleet = useFleet()
  const saved = miningSetups.use()
  const first = data.ores.find((o) => o.slug === oreArg)
  const [ships, setShips] = useState<ShipSetup[]>(() => [stockSetup(gear, 'misc-prospector') ?? stockSetup(gear, data.vehicles[0].slug)!])
  const [gadget, setGadget] = useState<string>('')
  const [oreSlug, setOreSlug] = useState(first?.slug ?? '')
  const [rock, setRock] = useState<Rock>({
    mass: 8000,
    resistance: first?.resistance ?? 30,
    instability: first?.instability ?? 100,
    gadgetScanned: false,
  })
  const [name, setName] = useState('')
  const [savedId, setSavedId] = useState<string | null>(null)

  const g = data.gadgets.find((x) => x.slug === gadget) ?? null
  const lasers = ships.flatMap((s) => shipLasers(gear, s))
  const stats = setupStats(lasers, g)
  const check = breakCheck(stats, rock, g)

  // the gadgets that would make it break, when it does not
  const fixes =
    check.verdict !== 'no' || g
      ? []
      : data.gadgets
          .map((x) => ({ x, c: breakCheck(setupStats(lasers, x), rock, x) }))
          .filter((r) => r.c.verdict === 'ok' || r.c.verdict === 'tight')
          .sort((a, b) => (a.x.price ?? 0) - (b.x.price ?? 0))

  const mine = fleet.ships.map((f) => data.vehicles.find((v) => v.slug === f.slug)).filter((v, i, all) => v && all.indexOf(v) === i)
  const v = VERDICT[check.verdict]
  const band = BAND[check.band]
  const req = check.required
  // the gauge runs from 0 to a little past the need or the setup's power
  const top = Math.max(stats.powerMax, req ?? 0) * 1.15 || 1
  const x = (n: number) => `${Math.min(100, (n / top) * 100)}%`

  return (
    <div className="mc-grid">
      <section className="panel mc-box" aria-label={t('Ton équipement')}>
        <div className="mc-box-head">
          <h2>
            <Icon name="i-wrench" size={18} /> {t('Ton équipement')}
          </h2>
          {saved.length ? (
            <Select
              size="sm"
              className="mc-select-mini"
              icon="i-bookmark"
              value={savedId ?? ''}
              placeholder={t('Mes configurations…')}
              onChange={(id) => {
                const s = saved.find((x) => x.id === id)
                if (!s) return
                setSavedId(s.id)
                setName(s.name)
                setShips(
                  s.ships.map((sh) => ({
                    ...sh,
                    heads: sh.heads.map((h) => ({ ...h })),
                  })),
                )
                setGadget(s.gadget ?? '')
              }}
              aria-label={t('Mes configurations')}
              options={saved.map((s) => ({ value: s.id, label: s.name, icon: 'i-bookmark' as const }))}
            />
          ) : null}
        </div>
        {mine.length ? (
          <p className="mc-fleet">
            {t('Depuis ma flotte :')}
            {mine.map((vv) => (
              <button key={vv!.slug} type="button" className="chip chip--link" onClick={() => setShips([stockSetup(gear, vv!.slug)!])}>
                {vv!.name}
              </button>
            ))}
          </p>
        ) : null}
        {ships.map((s, i) => (
          <ShipEditor
            key={i}
            data={data}
            ship={s}
            onChange={(n) => setShips((all) => all.map((x, j) => (j === i ? n : x)))}
            onRemove={ships.length > 1 ? () => setShips((all) => all.filter((_, j) => j !== i)) : undefined}
          />
        ))}
        {ships.length < 4 ? (
          <button type="button" className="chip chip--link mc-add" onClick={() => setShips((all) => [...all, stockSetup(gear, 'misc-prospector')!])}>
            + {t('Un vaisseau de plus sur le même rocher')}
          </button>
        ) : null}
        <label className="mc-field mc-gadget">
          <span>{t('Gadget posé sur le rocher')}</span>
          <Select
            value={gadget}
            onChange={setGadget}
            options={[
              { value: '', label: t('Aucun'), icon: 'i-undo' },
              ...data.gadgets.map((x) => ({
                value: x.slug,
                label: x.name,
                icon: 'i-box' as const,
                hint: x.resistance ? t('résistance {v} %', { v: `${x.resistance > 0 ? '+' : ''}${x.resistance}` }) : undefined,
                tone: x.resistance ? (x.resistance < 0 ? ('green' as const) : ('red' as const)) : undefined,
              })),
            ]}
          />
        </label>
        <dl className="mc-stats">
          <div>
            <dt>{t('Puissance')}</dt>
            <dd>
              {t('{min} à {max}', {
                min: num(Math.round(stats.powerMin)),
                max: num(Math.round(stats.powerMax)),
              })}
            </dd>
          </div>
          <div>
            <dt>{t('Résistance')}</dt>
            <dd className={stats.resistance <= 1 ? 'is-good' : 'is-bad'}>{pctText(stats.resistance)}</dd>
          </div>
          <div>
            <dt>{t('Instabilité')}</dt>
            <dd className={stats.instability <= 1 ? 'is-good' : 'is-bad'}>{pctText(stats.instability)}</dd>
          </div>
          <div>
            <dt>{t('Zone verte')}</dt>
            <dd className={stats.window >= 1 ? 'is-good' : 'is-bad'}>{pctText(stats.window)}</dd>
          </div>
        </dl>
        <form
          className="mc-save"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            setSavedId(
              saveSetup({
                id: savedId ?? undefined,
                name: name.trim(),
                ships,
                gadget: gadget || null,
              }),
            )
            track('mining_setup_saved', { ships: ships.length })
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('Nom de la configuration')}
            maxLength={50}
            aria-label={t('Nom de la configuration')}
          />
          <button type="submit" className="btn btn--ghost" disabled={!name.trim()}>
            {savedId ? t('Mettre à jour') : t('Enregistrer')}
          </button>
          {savedId ? (
            <InlineConfirm
              label={t('Supprimer')}
              question={t('Supprimer cette configuration ?')}
              yes={t('Supprimer')}
              onConfirm={() => {
                deleteSetup(savedId)
                setSavedId(null)
                setName('')
              }}
            />
          ) : null}
        </form>
      </section>

      <section className="panel mc-box" aria-label={t('Le rocher')}>
        <h2>
          <Icon name="i-gem" size={18} /> {t('Le rocher')}
        </h2>
        <label className="mc-field">
          <span>{t('Minerai principal (facultatif)')}</span>
          <Select
            value={oreSlug}
            placeholder={t('Choisir…')}
            onChange={(slug) => {
              setOreSlug(slug)
              const o = data.ores.find((x) => x.slug === slug)
              if (o)
                setRock((r) => ({
                  ...r,
                  resistance: o.resistance,
                  instability: o.instability,
                }))
            }}
            options={data.ores.map((o) => ({ value: o.slug, label: t(o.name), icon: 'i-gem' as const, hint: t('résistance {v} %', { v: o.resistance }) }))}
          />
        </label>
        {oreSlug ? <MoreLink href={`/minerals/${oreSlug}`}>{t('Fiche du minerai')}</MoreLink> : null}
        <p className="mc-hint">{t('Reprends les trois valeurs de ton scanner : le minerai ne donne qu’un point de départ.')}</p>
        <div className="mc-row3">
          <label className="mc-field">
            <span>{t('Masse (kg)')}</span>
            <input
              type="number"
              min={0}
              step={100}
              value={rock.mass}
              onChange={(e) =>
                setRock({
                  ...rock,
                  mass: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </label>
          <label className="mc-field">
            <span>{t('Résistance (%)')}</span>
            <input
              type="number"
              min={0}
              max={100}
              value={rock.resistance}
              onChange={(e) =>
                setRock({
                  ...rock,
                  resistance: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                })
              }
            />
          </label>
          <label className="mc-field">
            <span>{t('Instabilité')}</span>
            <input
              type="number"
              min={0}
              value={rock.instability}
              onChange={(e) =>
                setRock({
                  ...rock,
                  instability: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </label>
        </div>
        {g ? (
          <label className="mc-check">
            <input type="checkbox" checked={Boolean(rock.gadgetScanned)} onChange={(e) => setRock({ ...rock, gadgetScanned: e.target.checked })} />
            {t('Le gadget était déjà posé quand j’ai scanné')}
          </label>
        ) : null}

        <div className={`mc-verdict tone-${v.tone}`} role="status" aria-live="polite">
          <div className="mc-verdict-head">
            <b>{t(v.label)}</b>
            <span className={`chip mini mc-band tone-${band.tone}`}>{t(band.label)}</span>
          </div>
          <p>{t(v.text)}</p>
          <div className="mc-gauge" aria-hidden="true">
            <span
              className="mc-gauge-have"
              style={{
                left: x(stats.powerMin),
                width: `calc(${x(stats.powerMax)} - ${x(stats.powerMin)})`,
              }}
            />
            {req != null ? <span className="mc-gauge-need" style={{ left: x(req) }} /> : null}
          </div>
          <dl className="mc-stats mc-stats--result">
            <div>
              <dt>{t('Il faut')}</dt>
              <dd>{req == null ? t('impossible') : num(Math.round(req))}</dd>
            </div>
            <div>
              <dt>{t('Tu as')}</dt>
              <dd>{num(Math.round(stats.powerMax))}</dd>
            </div>
            <div>
              <dt>{t('Résistance finale')}</dt>
              <dd>{Math.round(check.resistance)} %</dd>
            </div>
            <div>
              <dt>{t('Instabilité finale')}</dt>
              <dd>{num(Math.round(check.instability))}</dd>
            </div>
          </dl>
          <p className="mc-max">
            {t('À cette résistance, ta configuration casse les rochers jusqu’à')} <b>{num(Math.round(check.maxMass))} kg</b>. {t(band.text)}
          </p>
        </div>

        {fixes.length ? (
          <div className="mc-fixes">
            <h3>{t('Pour que ça casse')}</h3>
            <ul>
              {fixes.slice(0, 3).map((f) => (
                <li key={f.x.slug}>
                  <button type="button" className="chip chip--link" onClick={() => setGadget(f.x.slug)}>
                    {t('Poser un {name}', { name: f.x.name })}
                  </button>
                  <span>
                    {t('il faudra alors {n} de puissance', {
                      n: num(Math.round(f.c.required ?? 0)),
                    })}
                    {f.x.price ? ` · ${num(f.x.price)} aUEC` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : check.verdict === 'no' ? (
          <p className="mc-hint">
            {t('Aucun gadget ne suffit seul : ajoute un vaisseau sur le même rocher, change de tête (Helix, Klein), ou vise un rocher plus petit.')}
          </p>
        ) : null}
        <p className="mc-note">
          {t(
            'Estimation : la formule (masse ÷ (1 − résistance) ÷ 5) est celle des calculateurs de la communauté, le jeu ne la publie pas. Les modules d’un même laser s’additionnent, les lasers et le gadget se multiplient.',
          )}
        </p>
      </section>
    </div>
  )
}
