'use client'

import { Pic } from '@/components/pic'
import { Icon } from '@/components/icon'
import { StatGlyph } from '@/components/stat-glyph'
import { UpgradeOpen } from '@/components/upgrade-dialog'
import { ItemLink } from '@/components/item-menu'
import { MOUNT_GLYPH } from '@/components/power-glyph'
import { MOUNT_LABEL } from '@/lib/ships/ports'
import { joinSlot, resetPart, splitSlot, useShipBuild } from '@/lib/ships/build-store'
import { HP_UNIT, unitId } from '@/lib/ships/fit-units'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { swapped } from './swap'
import type { FitCard } from './types'

function Switch({ name, count, off, onSet }: { name: string; count: number; off: number; onSet: (off: number) => void }) {
  const t = useT()
  const n = count || 1
  const on = n - off
  const step = n > 1 && n <= 4
  const label = !on ? t('Rallumer {name}', { name }) : step && on > 1 ? t('Éteindre un des {n} {name}', { n: on, name }) : t('Éteindre {name}', { name })
  return (
    <button
      type="button"
      className={`hp-power${on ? '' : ' is-off'}${on && on < n ? ' is-part' : ''}`}
      aria-pressed={on > 0}
      aria-label={label}
      title={label}
      onClick={() => onSet(!on ? 0 : step ? off + 1 : n)}
    >
      <StatGlyph name="power" size={16} />
      {n > 1 ? (
        <small>
          {on}/{n}
        </small>
      ) : null}
    </button>
  )
}

// unit: one mount of a split slot (its index and the slot's mount count); onSplit runs before the card
// gives way to one card per mount
export function Card({
  slug,
  kind,
  c: stock,
  off,
  onOff,
  unit,
  onSplit,
}: {
  slug: string
  kind: string
  c: FitCard
  off: number
  onOff: (n: number) => void
  unit?: { u: number; of: number }
  onSplit?: () => void
}) {
  const t = useT()
  const b = useShipBuild(slug)
  const mod = swapped(stock, kind, b, t, unit?.u)
  const c = mod ?? stock
  const live = c.count - off > 0
  const name = unit ? t('{name} n° {n}', { name: c.name, n: unit.u + 1 }) : c.name
  const [one, many] = HP_UNIT[kind] ?? HP_UNIT.part
  return (
    <li className={`hp${live ? '' : ' is-off'}${c.units.length ? ' has-power' : ''}${mod ? ' is-mod' : ''}${unit ? ' hp-unit' : ''}`}>
      {/* --sz: the outline of the size square thickens from S1 to S10 (design/HANGAR.md §4) */}
      <span
        className="hp-size"
        title={c.size ? t('Taille {n}', { n: c.size }) : t('Taille inconnue')}
        style={c.size ? { '--sz': Math.min(10, Math.max(1, c.size)) } : undefined}
      >
        <small>{t('Taille')}</small>
        <b>{c.size ?? '?'}</b>
      </span>
      <div className="hp-body">
        {c.mounts.length || unit ? (
          <p className="hp-mounts">
            {unit ? (
              <b className="hp-unit-no">
                {kind === 'gun' ? t('Monture {n}/{of}', { n: unit.u + 1, of: unit.of }) : t('Emplacement {n}/{of}', { n: unit.u + 1, of: unit.of })}
              </b>
            ) : null}
            {c.mounts.map((m) => (
              <span key={`${m.kind}|${m.name}|${m.size}`} className="hp-mount">
                <StatGlyph name={MOUNT_GLYPH[m.kind]} size={13} />
                <span className="hp-mount-name">
                  {c.mounts.length > 1 || m.n > 1 ? `${m.n}× ` : ''}
                  {m.name || t(MOUNT_LABEL[m.kind])}
                </span>
                {m.name ? <em>{t(MOUNT_LABEL[m.kind])}</em> : null}
                {m.size && c.size && m.size !== c.size ? <em>S{m.size}</em> : null}
              </span>
            ))}
          </p>
        ) : null}
        <div className="hp-part">
          {c.image ? (
            <span className="hp-thumb">
              <Pic src={c.image} alt="" icon="i-chip" width={52} />
            </span>
          ) : null}
          <span className="hp-name">
            {c.count > 1 ? <b className="hp-count">{c.count}×</b> : null}
            {c.href ? (
              <ItemLink href={c.href} name={c.name} menu={c.menu} className="ilink">
                {c.name}
              </ItemLink>
            ) : (
              c.name
            )}
          </span>
          <span className="hp-meta">
            {c.grade ? <span className={`grade grade--${c.grade}`}>{c.grade}</span> : null}
            {c.cls ? <span className="hp-cls">{c.cls}</span> : null}
            {c.dps ? <span className="hp-dps">{num(c.dps)} DPS</span> : null}
          </span>
        </div>
        {c.stats.length ? (
          <p className="hp-stats">
            {c.stats.map(([icon, text, title]) => (
              <span key={title} title={title}>
                <StatGlyph name={icon} size={12} />
                <span className="sr-only">{title} : </span>
                {text}
              </span>
            ))}
          </p>
        ) : null}
        {mod ? (
          <p className="hp-was">
            <span>{t('De série : {name}', { name: stock.name })}</span>
            <button
              type="button"
              onClick={() => resetPart(slug, { id: unit ? null : (stock.upgrade?.id ?? null), slot: stock.slot, unit: unit?.u })}
              title={t('Remettre la pièce de série')}
              aria-label={t('Remettre la pièce de série')}
            >
              <Icon name="i-undo" size={12} />
            </button>
          </p>
        ) : null}
        {stock.split && !unit ? (
          <p className="hp-split">
            <button
              type="button"
              onClick={() => {
                if (stock.slot == null) return
                onSplit?.()
                void splitSlot(slug, stock.slot)
              }}
              title={t('Choisir une pièce différente pour chacun des {n} emplacements', { n: c.count })}
            >
              <Icon name="i-grid" size={12} />
              {t('Dissocier les {n} {parts}', { n: c.count, parts: t(c.count > 1 ? many : one) })}
            </button>
          </p>
        ) : null}
      </div>
      {/* both columns always render, empty when there is no change or switch, so the cards line up */}
      {c.upgrade ? <UpgradeOpen id={c.upgrade.id} slot={c.slot} unit={unit?.u} count={c.upgrade.count} change name={name} /> : <span className="hp-gap" />}
      {c.units.length ? <Switch name={name} count={c.count} off={off} onSet={onOff} /> : <span className="hp-power-gap" />}
    </li>
  )
}

// a slot split by mount: a line on what the mounts carry and how to put one part on all again,
// then one card per mount with its own « Changer » and switch
export function SplitSet({
  slug,
  kind,
  c,
  split,
  offs,
  setOff,
  clearOffs,
}: {
  slug: string
  kind: string
  c: FitCard
  split: string[]
  offs: Record<string, number>
  setOff: (id: string, n: number) => void
  clearOffs: (ids: string[]) => void
}) {
  const t = useT()
  const b = useShipBuild(slug)
  const nameOf = (x: string) => b.d?.parts[x]?.name ?? x
  const tally = new Map<string, number>()
  for (const x of split) tally.set(x, (tally.get(x) ?? 0) + 1)
  const keep = [...tally].reduce((a, x) => (x[1] > a[1] ? x : a))[0]
  const [one, many] = HP_UNIT[kind] ?? HP_UNIT.part
  const unit = (u: number): FitCard => ({
    ...c,
    id: unitId(c.id, u),
    count: 1,
    mounts: c.mounts.length === 1 ? [{ ...c.mounts[0], n: 1 }] : [],
    units: c.units.some((x) => x.key === `s${c.slot}`) ? [{ key: `s${c.slot}.${u}`, n: 1 }] : [],
  })
  return (
    <>
      <li className="hp-split-head">
        <span className="hp-split-what">
          <Icon name="i-grid" size={13} />
          {t('{n} {parts} dissociés', { n: split.length, parts: t(split.length > 1 ? many : one) })}
        </span>
        <span className="hp-split-mix">
          {[...tally].map(([x, n]) => (
            <span key={x}>
              <b>{n}×</b> {nameOf(x)}
            </span>
          ))}
        </span>
        <button
          type="button"
          onClick={() => {
            clearOffs(split.map((_, u) => unitId(c.id, u)))
            if (c.slot != null) joinSlot(slug, c.slot)
          }}
          title={t('Regrouper : {name} partout', { name: nameOf(keep) })}
        >
          <Icon name="i-layout" size={12} />
          {t('Regrouper')}
        </button>
      </li>
      {split.map((_, u) => {
        const id = unitId(c.id, u)
        return <Card key={id} slug={slug} kind={kind} c={unit(u)} unit={{ u, of: split.length }} off={offs[id] ?? 0} onOff={(n) => setOff(id, n)} />
      })}
    </>
  )
}
