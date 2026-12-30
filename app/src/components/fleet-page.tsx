'use client'

import { FleetImport } from './fleet-import'
import Link from '@/components/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FleetCatalog, FleetCatShip } from '@/lib/fleet/catalog'
import { addShip, cleanFleet, fleetStore, removeShip, updateShip, useFleet, type FleetShip, type ShipOrigin } from '@/lib/fleet/store'
import { useHydrated } from '@/lib/local-store'
import { compact, dollars, nb, num } from '@/lib/ui'
import { useHref, useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { cleanWikelo, wikeloStore } from '@/lib/wikelo/store'
import { ccuStore, cleanCcu } from '@/lib/ccu/store'
import { CompareToggle } from './compare-buttons'
import { PriceChartButton } from './price-chart-button'
import { itemKey } from '@/lib/prices/history'
import { InlineConfirm } from './floating'
import { ShareFleet } from './fleet-share'
import { Icon, type IconName } from './icon'
import { Select, type SelectOption } from './select'
import { useOriginOptions } from './origin-select'
import { Loader } from './loader'
import { Pic } from './pic'
import { StatGlyph } from './stat-glyph'
import '@/styles/fleet-page.css'
import { shipUrlSlug } from '@/lib/ships/url'
import '@/styles/cards.css'

// « Ma flotte » lives in this browser; a file backs it up and carries it elsewhere
// old links to the former tabs (`?tab=ccu`, `?tab=wikelo`) go to the CCU and wikelo pages

export function FleetPage({ cat }: { cat: FleetCatalog }) {
  const t = useT()
  const ready = useHydrated()
  const fleet = useFleet()
  const router = useRouter()
  const href = useHref()

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('tab')
    if (q === 'ccu') router.replace(href('/ccu-chains'))
    if (q === 'wikelo') router.replace(href('/wikelo/inventory'))
  }, [router, href])

  if (!ready)
    return (
      <div className="flt-loading" aria-busy="true">
        <Loader size="lg" label={t('Ouverture du hangar…')} />
      </div>
    )

  return (
    <>
      <FleetTab cat={cat} ships={fleet.ships} />
      <Backup />
    </>
  )
}

// ---------------------------------------------------------------- ships --

type Sort = 'added' | 'name' | 'size'
const SORTS: [Sort, string, IconName][] = [
  ['added', 'Les plus récents', 'i-clock'],
  ['name', 'Par nom', 'i-news'],
  ['size', 'Par taille', 'i-ship'],
]

function FleetTab({ cat, ships }: { cat: FleetCatalog; ships: FleetShip[] }) {
  const t = useT()
  const bySlug = useMemo(() => new Map(cat.ships.map((s) => [s.slug, s])), [cat])
  const [sort, setSort] = useState<Sort>('added')
  const [fresh, setFresh] = useState<string | null>(null)
  const rows = ships
    .map((f) => ({ f, s: bySlug.get(f.slug) }))
    .filter((r): r is { f: FleetShip; s: FleetCatShip } => Boolean(r.s))
    .sort((a, b) =>
      sort === 'name'
        ? a.s.name.localeCompare(b.s.name, intlLocale())
        : sort === 'size'
          ? (b.s.size ?? 0) - (a.s.size ?? 0) || a.s.name.localeCompare(b.s.name, intlLocale())
          : b.f.added.localeCompare(a.f.added),
    )

  const add = (slug: string) => {
    setFresh(addShip(slug))
    setSort('added')
  }

  return (
    <section className="flt-pane" aria-label={t('Vaisseaux')}>
      <div className="flt-bar">
        <ShipSearch ships={cat.ships} onPick={add} />
        <div className="flt-bar-end">
          {rows.length > 1 ? (
            <Select
              size="sm"
              className="flt-sort"
              prefix={t('Trier')}
              aria-label={t('Trier')}
              value={sort}
              onChange={setSort}
              options={SORTS.map(([k, label, icon]) => ({ value: k, label: t(label), icon }))}
            />
          ) : null}
          {rows.length ? <ShareFleet ships={ships} /> : null}
        </div>
      </div>

      <FleetImport ships={cat.ships} />

      {rows.length ? (
        <div className="flt-grid">
          {rows.map(({ f, s }) => (
            <ShipCard key={f.id} f={f} s={s} fresh={fresh === f.id} />
          ))}
        </div>
      ) : (
        <div className="panel flt-empty">
          <span className="flt-empty-icon">
            <Icon name="i-ship" size={30} />
          </span>
          <div>
            <h2>{t('Ton hangar est vide')}</h2>
            <div className="chips">
              <Link href="/ships" className="btn">
                <Icon name="i-ship" size={15} /> {t('Parcourir les vaisseaux')}
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function ShipSearch({ ships, onPick }: { ships: FleetCatShip[]; onPick: (slug: string) => void }) {
  const t = useT()
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const needle = q.trim().toLowerCase()
  const found = needle.length >= 2 ? ships.filter((s) => `${s.name} ${s.maker ?? ''}`.toLowerCase().includes(needle)).slice(0, 8) : []
  const pick = (slug: string) => {
    onPick(slug)
    setQ('')
    setHi(0)
  }
  return (
    <div className="flt-search" ref={box}>
      <Icon name="i-search" size={16} />
      <input
        type="search"
        value={q}
        placeholder={t('Ajouter un vaisseau : Cutlass, Carrack, Hull C…')}
        aria-label={t('Ajouter un vaisseau à ma flotte')}
        aria-expanded={found.length > 0}
        aria-controls="flt-found"
        onChange={(e) => {
          setQ(e.target.value)
          setHi(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setHi((h) => Math.min(found.length - 1, h + 1))
          if (e.key === 'ArrowUp') setHi((h) => Math.max(0, h - 1))
          if (e.key === 'Enter' && found[hi]) pick(found[hi].slug)
          if (e.key === 'Escape') setQ('')
        }}
      />
      {found.length ? (
        <ul id="flt-found" className="panel flt-found" role="listbox">
          {found.map((s, i) => (
            <li key={s.slug} role="option" aria-selected={i === hi}>
              <button type="button" className={i === hi ? 'is-hi' : ''} onMouseEnter={() => setHi(i)} onClick={() => pick(s.slug)}>
                <span className="flt-found-pic">
                  <Pic src={s.image} alt="" icon="i-ship" width={96} />
                </span>
                <span>
                  <b>{s.name}</b>
                  <small>
                    {s.maker}
                    {s.cargo ? ` · ${num(s.cargo)} SCU` : ''}
                    {s.concept ? <span className="flt-concept-tag">{t('Concept')}</span> : null}
                  </small>
                </span>
                <span className="flt-found-add">
                  <Icon name="i-check" size={13} /> {t('Ajouter')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : needle.length >= 2 ? (
        <p className="panel flt-found flt-none muted">{t('Aucun vaisseau ne porte ce nom.')}</p>
      ) : null}
    </div>
  )
}

function ShipCard({ f, s, fresh }: { f: FleetShip; s: FleetCatShip; fresh: boolean }) {
  const t = useT()
  const origins: SelectOption<ShipOrigin | ''>[] = [...useOriginOptions(), { value: '', label: t('Ne pas préciser'), icon: 'i-undo' }]
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (fresh) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [fresh])
  const configure = `/ships/${shipUrlSlug(s.slug)}?${f.build ? `${f.build.q}&` : ''}f=${f.id}#weapons`
  return (
    <article ref={ref} className={`panel flt-card${fresh ? ' is-fresh' : ''}${f.build ? ' is-built' : ''}`}>
      <Link href={`/ships/${shipUrlSlug(s.slug)}`} className="flt-card-pic" tabIndex={-1} aria-hidden="true">
        <Pic src={s.image} alt="" icon="i-ship" width={420} />
        {f.build ? (
          <span className="flt-badge">
            <Icon name="i-wrench" size={12} /> {t(f.build.label)}
          </span>
        ) : s.concept ? (
          <span className="flt-badge flt-badge--concept">{t('En concept')}</span>
        ) : null}
      </Link>
      <div className="flt-card-body">
        <Link href={`/ships/${shipUrlSlug(s.slug)}`} className="flt-name">
          {s.name}
        </Link>
        <input
          className="flt-nick"
          defaultValue={f.nickname}
          placeholder={t('+ un surnom')}
          maxLength={40}
          aria-label={t('Surnom du {name}', { name: s.name })}
          onBlur={(e) => e.target.value.trim() !== f.nickname && updateShip(f.id, { nickname: e.target.value.trim() })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
        {/* pledge, bought in game, reward… (the shared fleet shows it too) */}
        <Select
          size="chip"
          className="flt-origin"
          value={f.origin ?? ''}
          onChange={(v) => updateShip(f.id, { origin: v || null })}
          aria-label={t('D’où vient ce vaisseau ?')}
          placeholder={t('Origine ?')}
          options={origins}
        />
        <div className="flt-stats">
          {s.size ? <span title={t('Taille')}>T{s.size}</span> : null}
          <span title={t('Soute')}>
            <StatGlyph name="cargo" size={13} /> {s.cargo ? `${num(s.cargo)} SCU` : '—'}
          </span>
          <span title={t('Équipage max')}>
            <StatGlyph name="crew" size={13} /> {s.crew ?? 1}
          </span>
          {s.concept && s.msrp ? (
            <span title={t('Prix réel (USD)')}>
              <StatGlyph name="price" size={13} /> {dollars(s.msrp)}
            </span>
          ) : null}
          {s.price ? (
            <span title={t('Prix en jeu le plus bas')}>
              <StatGlyph name="price" size={13} /> <Link href={`/ships/${shipUrlSlug(s.slug)}#price`}>{compact(s.price)} aUEC</Link>
              <PriceChartButton kind="item" id={itemKey('ship', s.slug)} title={s.name} sub={t('Achat en jeu')} />
            </span>
          ) : null}
        </div>
      </div>
      <div className="flt-actions">
        {s.buildable ? (
          <Link href={configure} className="flt-act">
            <Icon name="i-wrench" size={14} /> {f.build ? t('Modifier la config') : t('Configurer')}
          </Link>
        ) : (
          <span className="muted flt-act-none">{s.concept ? t('Pas encore jouable') : t('Rien à configurer')}</span>
        )}
        {s.cmp ? <CompareToggle cref={s.cmp} /> : null}
        <InlineConfirm
          label=""
          hint={t('Retirer {name} de ma flotte', { name: s.name })}
          question={t('Retirer ?')}
          yes={t('Oui')}
          onConfirm={() => removeShip(f.id)}
        />
      </div>
    </article>
  )
}

// ---------------------------------------------------------------- backup --

function Backup() {
  const t = useT()
  const [msg, setMsg] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const save = () => {
    const data = { app: 'la-citadelle', v: 1, at: new Date().toISOString(), fleet: fleetStore.get(), wikelo: wikeloStore.get(), ccu: ccuStore.get() }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `ma-flotte-${data.at.slice(0, 10)}.json` })
    a.click()
    URL.revokeObjectURL(url)
    setMsg(t('Sauvegarde téléchargée.'))
  }
  const load = async (f: File | undefined) => {
    if (!f) return
    try {
      const data = JSON.parse(await f.text())
      if (data?.app !== 'la-citadelle') throw new Error('format')
      const fleet = cleanFleet(data.fleet)
      const wk = cleanWikelo(data.wikelo)
      fleetStore.set(fleet)
      wikeloStore.set(wk)
      // a backup older than the chains leaves the ones in this browser alone
      const chains = data.ccu === undefined ? null : cleanCcu(data.ccu)
      if (chains) ccuStore.set(chains)
      setMsg(
        t('Restauré : {ships}, {items} Wikelo.', { ships: nb(fleet.ships.length, 'vaisseau', 'vaisseaux'), items: nb(Object.keys(wk.inv).length, 'objet') }) +
          (chains ? ` ${t('{n} chaînes CCU.', { n: chains.chains.length })}` : ''),
      )
    } catch {
      setMsg(t('Ce fichier n’est pas une sauvegarde de La Citadelle.'))
    }
    if (file.current) file.current.value = ''
  }
  // with accounts on, the account is the backup
  if (process.env.NEXT_PUBLIC_ACCOUNTS) return null
  return (
    <div className="flt-backup">
      <Icon name="i-db" size={16} />
      <button type="button" className="btn btn--ghost" onClick={save}>
        <Icon name="i-download" size={14} /> {t('Sauvegarder')}
      </button>
      <label className="btn btn--ghost">
        {t('Restaurer')}
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => load(e.target.files?.[0])} />
      </label>
      {msg ? (
        <span className="flt-backup-msg" role="status">
          {msg}
        </span>
      ) : null}
    </div>
  )
}
