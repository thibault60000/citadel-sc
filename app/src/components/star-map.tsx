'use client'

import Link from '@/components/link'
import { useEffect, useMemo, useState } from 'react'
import { facets } from '@/lib/filters/facets'
import { CLAIM, GAME_SERVICE, KIND_LABEL, NEEDS, RARITY_LABEL, SERVICE, type Need, type PlaceLite } from '@/lib/starmap/needs'
import { orbit, polar, ringCount, SKETCH } from '@/lib/starmap/sketch'
import type { Body, StarSystem } from '@/lib/starmap/types'
import type { TableCell, TableColumn, TableRow } from '@/lib/table/types'
import { nb, num, plural } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { intlLocale, t } from '@/i18n/runtime'
import { DataTable } from './data-table'
import { Pic } from './pic'
import { G, StarGradient, WorldDisc } from './sketch-parts'
import { TABLE_CHOICE } from '@/lib/static-lists'
import { Section } from '@/components/section'
import '@/styles/star-map.css'

type BodyLite = Body

function ServiceIcons({ p, max = 7 }: { p: PlaceLite; max?: number }) {
  const on = (Object.keys(SERVICE) as (keyof typeof SERVICE)[]).filter((k) => p.services[k])
  return (
    <span className="sm-svc">
      {on.slice(0, max).map((k) => (
        <span key={k} title={GAME_SERVICE[k]} className={k === 'armistice' ? 'is-safe' : undefined}>
          <G name={SERVICE[k].glyph} size={14} />
        </span>
      ))}
      {on.length > max ? <span className="sm-svc-more">+{on.length - max}</span> : null}
    </span>
  )
}

export function PlaceCard({ p, color }: { p: PlaceLite; color?: string }) {
  const t = useT()
  return (
    <Link href={`/map/${p.slug}`} className="sm-place" style={color ? { '--sys': color } : undefined}>
      <span className="sm-place-pic">
        <Pic src={p.image} alt="" icon={p.kind === 'outpost' ? 'i-box' : 'i-orbit'} width={160} />
        <span className={`sm-kind sm-kind--${p.kind}`}>{t(KIND_LABEL[p.kind])}</span>
      </span>
      <span className="sm-place-body">
        <b>{t(p.name)}</b>
        <span className="muted">{t(p.where)}</span>
        <span className="sm-place-foot">
          <span className={`sm-claim sm-claim--${p.claim}`} title={t(CLAIM[p.claim].label)}>
            <G name={CLAIM[p.claim].glyph} size={13} /> {CLAIM[p.claim].short}
          </span>
          <ServiceIcons p={p} max={4} />
        </span>
      </span>
    </Link>
  )
}

// "lines" view with hangars and services side by side
const PLACE_COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Lieu' },
  { key: 'kind', label: 'Type' },
  { key: 'where', label: 'Où', minor: true },
  { key: 'claim', label: 'Hangar', numeric: true, hint: 'Taille maximale des vaisseaux qu’on peut y sortir' },
  { key: 'services', label: 'Services', numeric: true, hint: 'Nombre de services sur place' },
  { key: 'hab', label: GAME_SERVICE.hab, hint: SERVICE.hab.hint },
  { key: 'refinery', label: GAME_SERVICE.refinery, minor: true },
  { key: 'ships', label: 'Concession', numeric: true, hint: 'Vaisseaux en vente' },
  { key: 'rentals', label: 'Location', minor: true, hint: 'Location de vaisseaux' },
  { key: 'shops', label: GAME_SERVICE.shops, numeric: true, minor: true },
  { key: 'armistice', label: GAME_SERVICE.armistice, hint: SERVICE.armistice.hint },
]
const CLAIM_RANK = { none: 0, small: 1, large: 2, capital: 3 }
const KIND_RANK = { city: 0, station: 1, outpost: 2 }
const yes = (on: boolean): TableCell => (on ? { v: 1, t: t('Oui'), tone: 'green' } : { v: null, t: '—', tone: 'muted' })

function placeRow(p: PlaceLite): TableRow {
  const services = (Object.keys(SERVICE) as (keyof typeof SERVICE)[]).filter((k) => p.services[k]).length
  return {
    key: p.slug,
    href: `/map/${p.slug}`,
    image: p.image,
    cells: {
      name: { v: t(p.name) },
      kind: { v: KIND_RANK[p.kind], t: t(KIND_LABEL[p.kind]) },
      where: { v: p.where === p.system ? p.system : `${t(p.where)} · ${p.system}` },
      claim: { v: CLAIM_RANK[p.claim], t: CLAIM[p.claim].short, tone: p.claim === 'none' ? 'muted' : p.claim === 'capital' ? 'violet' : undefined },
      services: { v: services },
      hab: yes(Boolean(p.services.hab)),
      refinery: yes(Boolean(p.services.refinery)),
      ships: { v: p.ships || null, t: p.ships ? String(p.ships) : '—', tone: p.ships ? 'amber' : 'muted' },
      rentals: yes(p.rentals),
      shops: { v: p.shops || null, t: p.shops ? String(p.shops) : '—' },
      armistice: yes(Boolean(p.services.armistice)),
    },
  }
}

// shared with the listings' switch (the map has no URL state of its own)
const VUE_KEY = 'lc-vue'

function LinesToggle({ lines, onChange }: { lines: boolean; onChange: (lines: boolean) => void }) {
  const t = useT()
  const pick = (v: boolean) => {
    onChange(v)
    try {
      localStorage.setItem(VUE_KEY, v ? 'table' : 'cards')
    } catch {
      // storage blocked, so the choice lasts for the visit
    }
  }
  return (
    <span className="vs" role="group" aria-label={t('Affichage')}>
      <button type="button" className={!lines ? 'is-on' : ''} onClick={() => pick(false)} aria-pressed={!lines}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
        </svg>
        {t('Cartes')}
      </button>
      <button type="button" className={lines ? 'is-on' : ''} onClick={() => pick(true)} aria-pressed={lines}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
        </svg>
        {t('Lignes')}
      </button>
    </span>
  )
}

// top-down system sketch with one ring per world, worlds at their real angle
function Sketch({
  system,
  worlds,
  counts,
  selected,
  onPick,
}: {
  system: StarSystem
  worlds: BodyLite[]
  counts: Map<string, number> | null
  selected: string | null
  onPick: (slug: string | null) => void
}) {
  const t = useT()
  const n = ringCount(worlds)
  const c0 = SKETCH / 2
  return (
    <svg viewBox="0 0 600 600" className="sm-sketch" role="group" aria-label={t('Système {name}', { name: system.name })} style={{ '--sys': system.color }}>
      <defs>
        <StarGradient id={`star-${system.slug}`} color={system.color} />
      </defs>
      <rect width="600" height="600" fill="transparent" onClick={() => onPick(null)} />
      {worlds.map((w) => (
        <circle key={w.slug} cx="300" cy="300" r={orbit(w.ring, n)} className="sm-ring" />
      ))}
      <circle cx="300" cy="300" r="58" fill={`url(#star-${system.slug})`} className="sm-star" onClick={() => onPick(null)} />
      {worlds.map((w) => {
        const p = polar(w.angle, orbit(w.ring, n))
        const x = c0 + p.x
        const y = c0 + p.y
        const c = counts?.get(w.slug) ?? 0
        const on = w.slug === selected
        const dim = counts && !c
        const r = on ? 25 : 19
        return (
          <g
            key={w.slug}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            className={`sm-world${on ? ' is-on' : ''}${dim ? ' is-dim' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              onPick(on ? null : w.slug)
            }}
            role="button"
            tabIndex={0}
            aria-label={t(w.name)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(on ? null : w.slug)}
          >
            <WorldDisc id={`clip-${w.slug}`} image={w.image} r={r} />
            <text y={r + 18} textAnchor="middle" className="sm-world-name">
              {t(w.name)}
            </text>
            {counts && c ? (
              <g transform={`translate(${r * 0.75} ${-r * 0.75})`}>
                <circle r="11" className="sm-count" />
                <text y="4" textAnchor="middle" className="sm-count-n">
                  {c}
                </text>
              </g>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

export function StarMap({ systems, bodies, places }: { systems: StarSystem[]; bodies: BodyLite[]; places: PlaceLite[] }) {
  const t = useT()
  const live = systems.filter((s) => s.live)
  const [sys, setSys] = useState(live[0]?.slug ?? '')
  const [need, setNeed] = useState<string | null>(null)
  const [world, setWorld] = useState<string | null>(null)
  const [outposts, setOutposts] = useState(false)
  const [lines, setLines] = useState(false)
  // after hydration, ?view= in the URL wins over the remembered choice
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('view')
    try {
      setLines(v ? v === 'table' : TABLE_CHOICE.has(localStorage.getItem(VUE_KEY) ?? ''))
    } catch {
      setLines(v === 'table')
    }
  }, [])
  const system = live.find((s) => s.slug === sys) ?? live[0]
  const N = NEEDS.find((n) => n.id === need) ?? null

  const inSys = useMemo(() => {
    const b = bodies.filter((x) => x.system === system?.name)
    const p = places.filter((x) => x.system === system?.name)
    return {
      worlds: b.filter((x) => x.kind === 'planet'),
      moons: b.filter((x) => x.kind === 'moon'),
      // asteroid fields and mining sites that are not worlds (the Hathor caves)
      belts: b.filter((x) => x.kind === 'belt' || x.kind === 'site'),
      places: p,
    }
  }, [bodies, places, system])

  // a moon's places count for its planet on the sketch
  const planetOf = (slug: string | null) => {
    const b = bodies.find((x) => x.slug === slug)
    return b?.kind === 'moon' ? b.parent : (b?.slug ?? null)
  }
  const matches = N?.test ? inSys.places.filter(N.test) : null
  const count = (kind: string) => inSys.places.filter((p) => p.kind === kind).length
  const [cities, stations, posts] = [count('city'), count('station'), count('outpost')]
  const safe = inSys.places.filter((p) => p.services.armistice).length
  const counts = useMemo(() => {
    if (!N) return null
    const m = new Map<string, number>()
    if (N.id === 'miner') {
      for (const b of [...inSys.worlds, ...inSys.moons]) if (b.ores.length) m.set(planetOf(b.slug)!, (m.get(planetOf(b.slug)!) ?? 0) + 1)
    } else for (const p of matches ?? []) if (p.body) m.set(planetOf(p.body)!, (m.get(planetOf(p.body)!) ?? 0) + 1)
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps -- matches and planetOf only read N, inSys and the bodies inSys comes from
  }, [N, inSys])

  const W = inSys.worlds.find((w) => w.slug === world) ?? null
  const family = W ? [W, ...inSys.moons.filter((m) => m.parent === W.slug)] : []
  const famSlugs = new Set(family.map((b) => b.slug))
  // each need counts what it would show here, around the picked planet or in the whole system
  const here = facets(inSys.places, { world: W && ((p) => Boolean(p.body && famSlugs.has(p.body))) })
  const mines = (W ? family : [...inSys.worlds, ...inSys.moons, ...inSys.belts]).filter((b) => b.ores.length).length
  const needCount = (n: Need) => (n.test ? here.count('need', n.test) : mines)
  const shown = (matches ?? inSys.places).filter((p) => (W ? p.body && famSlugs.has(p.body) : true))
  const ORDER = { city: 0, station: 1, outpost: 2 }
  shown.sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.name.localeCompare(b.name, intlLocale()))
  // a whole system has over a hundred outposts, so they show on demand
  const folded = !W && !N && !outposts ? shown.filter((p) => p.kind === 'outpost').length : 0
  const list = folded ? shown.filter((p) => p.kind !== 'outpost') : shown

  const pickSystem = (slug: string) => {
    setSys(slug)
    setWorld(null)
    setOutposts(false)
  }

  return (
    <div className="sm" style={{ '--sys': system?.color }}>
      <div className="sm-systems" role="tablist" aria-label={t('Systèmes')}>
        {systems.map((s) => (
          <button
            key={s.slug}
            role="tab"
            aria-selected={s.slug === system?.slug}
            disabled={!s.live}
            className={`sm-sys${s.slug === system?.slug ? ' is-on' : ''}${s.live ? '' : ' is-soon'}`}
            style={{ '--c': s.color }}
            onClick={() => pickSystem(s.slug)}
          >
            <span className="sm-sys-dot" />
            <b>{t(s.name)}</b>
            <span>{s.live ? nb(bodies.filter((b) => b.system === s.name && b.kind === 'planet').length, 'planète') : t('Bientôt')}</span>
          </button>
        ))}
      </div>

      <div className="sm-needs" aria-label={t('Je veux…')}>
        <span className="sm-needs-lead">{t('Je veux…')}</span>
        {NEEDS.map((n) => {
          const c = needCount(n)
          return (
            <button
              key={n.id}
              className={`sm-need${need === n.id ? ' is-on' : ''}${c ? '' : ' is-empty'}`}
              aria-pressed={need === n.id}
              // none here, so dimmed; only the active one can still be switched off
              disabled={!c && need !== n.id}
              onClick={() => setNeed(need === n.id ? null : n.id)}
            >
              <G name={n.glyph} size={14} />
              {t(n.label)}
              <span className="sm-need-n">{c}</span>
            </button>
          )
        })}
      </div>

      <div className="sm-stage">
        <div className="sm-sketch-wrap panel">
          {system ? <Sketch system={system} worlds={inSys.worlds} counts={counts} selected={world} onPick={setWorld} /> : null}
        </div>

        <aside className="sm-side panel">
          {W ? (
            <>
              <div className="sm-side-head">
                <span className="sm-side-pic">
                  <Pic src={W.image} alt="" icon="i-orbit" width={96} />
                </span>
                <div>
                  <p className="eyebrow">
                    {t('Planète')} · {system?.name}
                  </p>
                  <h2>{t(W.name)}</h2>
                  <Link className="link-more" href={`/map/${W.slug}`}>
                    {t('Fiche complète →')}
                  </Link>
                </div>
              </div>
              {family.length > 1 ? (
                <div className="sm-moons">
                  {family.slice(1).map((m) => (
                    <Link key={m.slug} href={`/map/${m.slug}`} className="sm-moon">
                      <span className="sm-moon-pic">
                        <Pic src={m.image} alt="" icon="i-orbit" width={96} />
                      </span>
                      {t(m.name)}
                    </Link>
                  ))}
                </div>
              ) : null}
              <Ores bodies={family} />
            </>
          ) : (
            <>
              <p className="eyebrow">{t('Système')}</p>
              <h2>{t(system?.name)}</h2>
              <ul className="sm-facts">
                <li>
                  <b>{num(inSys.worlds.length)}</b> {plural(inSys.worlds.length, 'planète')}, <b>{num(inSys.moons.length)}</b>{' '}
                  {plural(inSys.moons.length, 'lune')}
                </li>
                <li>
                  <b>{cities}</b> {plural(cities, 'ville')}, <b>{stations}</b> {plural(stations, 'station')}, <b>{posts}</b> {plural(posts, 'avant-poste')}
                </li>
                <li>
                  <b>{safe}</b> {plural(safe, 'zone sûre', 'zones sûres')}
                </li>
              </ul>
              {inSys.belts.length ? (
                <div className="sm-belts">
                  <p className="eyebrow">
                    {inSys.belts.some((b) => b.kind === 'site') ? t('Champs d’astéroïdes et sites de minage') : t('Champs d’astéroïdes')}
                  </p>
                  {inSys.belts.map((b) => (
                    <Link key={b.slug} href={`/map/${b.slug}`} className="chip">
                      {t(b.name)}
                    </Link>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </aside>
      </div>

      {N?.id === 'miner' ? (
        <Section title={W ? t('Où miner autour de {name}', { name: W.name }) : t('Où miner dans {name}', { name: system?.name })}>
          <div className="sm-mine">
            {[...(W ? family : [...inSys.worlds, ...inSys.moons]), ...(W ? [] : inSys.belts)]
              .filter((b) => b.ores.length)
              .map((b) => (
                <Link key={b.slug} href={`/map/${b.slug}`} className="panel sm-mine-card">
                  <span className="sm-mine-head">
                    <span className="sm-moon-pic">
                      <Pic src={b.image} alt="" icon="i-orbit" width={96} />
                    </span>
                    <b>{t(b.name)}</b>
                  </span>
                  <span className="sm-ores">
                    {b.ores.slice(0, 6).map((o) => (
                      <span key={o.slug} className={`sm-ore sm-ore--${o.rarity}`} title={t(RARITY_LABEL[o.rarity] ?? o.rarity)}>
                        {t(o.name)}
                      </span>
                    ))}
                    {b.ores.length > 6 ? <span className="muted">+{b.ores.length - 6}</span> : null}
                  </span>
                </Link>
              ))}
          </div>
        </Section>
      ) : (
        <section className="section">
          <div className="section-head sm-head">
            <h2>
              {N ? t(N.label) : t('Les lieux')} {W ? `· ${W.name}` : `· ${system?.name}`}
            </h2>
            <span className="sf-right">
              <span className="muted">{nb(shown.length, 'lieu', 'lieux')}</span>
              <LinesToggle lines={lines} onChange={setLines} />
            </span>
          </div>
          {shown.length && lines ? (
            <DataTable columns={PLACE_COLUMNS.map((c) => ({ ...c, label: t(c.label), hint: c.hint && t(c.hint) }))} rows={shown.map(placeRow)} icon="i-orbit" />
          ) : shown.length ? (
            <div className="sm-places">
              {list.map((p) => (
                <PlaceCard key={p.slug} p={p} />
              ))}
            </div>
          ) : (
            <p className="muted">{t('Rien de tel ici. Essaie une autre planète, ou tout le système.')}</p>
          )}
          {folded && !lines ? (
            <button className="sm-more" onClick={() => setOutposts(true)}>
              {t('Voir aussi les {n} avant-postes', { n: folded })}
            </button>
          ) : null}
        </section>
      )}
    </div>
  )
}

function Ores({ bodies }: { bodies: BodyLite[] }) {
  const t = useT()
  const all = new Map<string, BodyLite['ores'][number]>()
  for (const b of bodies) for (const o of b.ores) all.set(o.slug, o)
  const list = [...all.values()]
  if (!list.length) return <p className="muted">{t('Pas de minerai répertorié ici.')}</p>
  return (
    <div className="sm-side-ores">
      <p className="eyebrow">{t('Ce qu’on y mine')}</p>
      <span className="sm-ores">
        {list.slice(0, 12).map((o) => (
          <Link key={o.slug} href={`/minerals/${o.slug}`} className={`sm-ore sm-ore--${o.rarity}`} title={t(RARITY_LABEL[o.rarity] ?? o.rarity)}>
            {t(o.name)}
          </Link>
        ))}
      </span>
    </div>
  )
}
