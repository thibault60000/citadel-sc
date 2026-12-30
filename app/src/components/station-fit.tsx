'use client'

import { useEffect, useMemo, useState } from 'react'
import { useFleet } from '@/lib/fleet/store'
import { num } from '@/lib/ui'
import type { PartView, Slot } from '@/lib/ships/upgrades'
import { useT } from '@/i18n/client'
import { Icon } from './icon'
import { Select } from './select'
import { Loader } from './loader'
import { Delta, fmt, loadSlots, PartHead, STATS, TYPE_LABEL } from './upgrade-dialog'
import '@/styles/upgrade-dialog.css'
import '@/styles/station-fit.css'

// « Pour mon vaisseau » on a shop page: for a chosen ship, what this place sells that beats each factory part
// options come from the ship's upgrade list (as in « Améliorer »), filtered to this place's shelves
const KEY = 'citadelle.fit.ship'
const gain = (v: number | undefined, base: number | undefined, low?: boolean) =>
  v == null || !base ? null : ((low ? base - v : v - base) / Math.abs(base)) * 100

interface Group {
  slot: Slot
  stat: (typeof STATS)[keyof typeof STATS][number]
  here: { part: PartView; gain: number | null; price: number }[]
  best: number
}

export function StationFit({ parts, ships }: { parts: Record<string, number>; ships: { slug: string; name: string }[] }) {
  const t = useT()
  const fleet = useFleet()
  const names = useMemo(() => new Map(ships.map((s) => [s.slug, s.name])), [ships])
  const owned = useMemo(() => [...new Set(fleet.ships.map((s) => s.slug))].filter((s) => names.has(s)), [fleet.ships, names])
  const [slug, setSlug] = useState<string>('')
  const [slots, setSlots] = useState<Slot[] | null | 'error'>(null)

  // last ship chosen, else the first of the fleet
  useEffect(() => {
    let saved = ''
    try {
      saved = localStorage.getItem(KEY) ?? ''
    } catch {
      // no storage, so the choice lasts for the visit
    }
    setSlug((cur) => cur || (names.has(saved) ? saved : (owned[0] ?? '')))
  }, [names, owned])

  useEffect(() => {
    if (!slug) {
      setSlots(null)
      return
    }
    let live = true
    setSlots(null)
    loadSlots(slug)
      .then((s) => live && setSlots(s))
      .catch(() => live && setSlots('error'))
    return () => {
      live = false
    }
  }, [slug])

  const pick = (s: string) => {
    setSlug(s)
    try {
      localStorage.setItem(KEY, s)
    } catch {
      // no storage
    }
  }

  const groups: Group[] = useMemo(() => {
    if (!Array.isArray(slots)) return []
    return slots
      .filter((s) => s.type !== 'mining' && s.type !== 'module' && s.stock)
      .map((slot) => {
        const stat = STATS[slot.type][0]
        const base = slot.stock!.stats[stat.key] as number | undefined
        const here = slot.options
          .filter((o) => parts[o.slug] != null)
          .map((part) => ({ part, gain: gain(part.stats[stat.key] as number | undefined, base, stat.low), price: parts[part.slug] }))
          .sort((a, b) => (b.gain ?? -Infinity) - (a.gain ?? -Infinity) || a.price - b.price)
        return { slot, stat, here, best: here[0]?.gain ?? -Infinity }
      })
      .filter((g) => g.here.length)
      .sort((a, b) => b.best - a.best)
  }, [slots, parts])

  const better = groups.filter((g) => g.best > 0).length

  return (
    <div className="panel sfit">
      <label className="sfit-pick">
        <span>{t('Mon vaisseau')}</span>
        <Select
          value={slug}
          onChange={pick}
          placeholder={t('Choisis un vaisseau…')}
          options={[
            ...owned.map((s) => ({ value: s, label: names.get(s) ?? s, icon: 'i-star' as const, tone: 'cyan' as const, group: t('Ma flotte') })),
            ...ships.map((s) => ({ value: s.slug, label: s.name, icon: 'i-ship' as const, group: t('Tous les vaisseaux') })),
          ]}
        />
      </label>
      {!owned.length ? <p className="muted sfit-hint">{t('Ajoute tes vaisseaux dans « Ma flotte » pour les retrouver en tête de cette liste.')}</p> : null}

      {!slug ? null : slots === null ? (
        <div className="sfit-wait">
          <Loader size="md" label={t('Lecture de la configuration…')} />
        </div>
      ) : slots === 'error' ? (
        <p className="muted">{t('Impossible de charger les pièces de ce vaisseau pour l’instant.')}</p>
      ) : groups.length ? (
        <>
          <p className="sfit-sum">
            {better
              ? t('{n} emplacements où cette station propose mieux que la configuration d’origine.', { n: better })
              : t('Rien ici ne bat la configuration d’origine de ce vaisseau.')}
          </p>
          <div className="sfit-groups">
            {groups.map((g) => {
              const top = g.here.slice(0, 3)
              const rest = g.here.slice(3)
              const base = g.slot.stock!.stats[g.stat.key] as number | undefined
              return (
                <section key={g.slot.id} className="sfit-group">
                  <h3>
                    {t(TYPE_LABEL[g.slot.type])} · S{g.slot.stock!.size}
                  </h3>
                  <div className="sfit-stock">
                    <span className="sfit-tag">{t('De série')}</span>
                    <PartHead p={g.slot.stock!} type={g.slot.type} />
                    <span className="sfit-stat">
                      {t(g.stat.label)} <b>{fmt(base, g.stat)}</b>
                      {g.stat.unit ? ` ${g.stat.unit}` : ''}
                    </span>
                  </div>
                  <ul className="sfit-opts">
                    {[...top, ...(rest.length ? [] : [])].map((o) => (
                      <Option key={o.part.slug} o={o} g={g} base={base} />
                    ))}
                  </ul>
                  {rest.length ? (
                    <details className="sfit-more">
                      <summary>{t('{n} autres pièces ici', { n: rest.length })}</summary>
                      <ul className="sfit-opts">
                        {rest.map((o) => (
                          <Option key={o.part.slug} o={o} g={g} base={base} />
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </section>
              )
            })}
          </div>
        </>
      ) : (
        <p className="muted">{t('Cette station ne vend aucune pièce compatible avec ce vaisseau.')}</p>
      )}
    </div>
  )
}

function Option({ o, g, base }: { o: Group['here'][number]; g: Group; base: number | undefined }) {
  const t = useT()
  const v = o.part.stats[g.stat.key] as number | undefined
  return (
    <li className={`sfit-opt${o.gain != null && o.gain > 0 ? ' is-better' : ''}`}>
      <PartHead p={o.part} type={g.slot.type} />
      <span className="sfit-stat">
        {t(g.stat.label)} <b>{fmt(v, g.stat)}</b>
        {g.stat.unit ? ` ${g.stat.unit}` : ''} <Delta v={v} base={base} low={g.stat.low} signed={g.stat.signed} />
      </span>
      <span className="sfit-price">
        <Icon name="i-coins" size={13} /> {num(o.price)} aUEC
      </span>
    </li>
  )
}
