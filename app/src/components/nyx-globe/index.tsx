'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { num } from '@/lib/ui'
import { bestPlaces, shareAt, BIOMES, FAMILIES, RESOURCES, type MapPlace, type NyxMap, type NyxResource, type PlaceKind } from '@/lib/nyx1/map'
import { biomeAt, biomePlane, drawOutline, groundAt, H, loadRaster, maskOf, placesInBiome, W, type Ground, type Raster } from './raster'
import { buildGlobe, type GlobeScene, type LatLon } from './scene'
import '@/styles/nyx-globe.css'

// Nyx I as a globe that lights up the ground where a resource grows. three.js loads only here; without a GPU, or on
// demand, the same map lies flat

const TINT = '#f2c230'
type View = 'loading' | 'globe' | 'flat'
type Marker = LatLon & { key: string; kind: PlaceKind | 'sector'; name: string; note?: string; place?: MapPlace }

export function NyxGlobe({ map, names, hrefs }: { map: NyxMap; names: Record<string, string>; hrefs: Record<string, string> }) {
  const t = useT()
  const stage = useRef<HTMLDivElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const globe = useRef<GlobeScene | null>(null)
  const pins = useRef(new Map<string, HTMLElement>())
  const spot = useRef<LatLon | null>(null)
  const outline = useRef<HTMLCanvasElement>(null)
  const hoverEl = useRef<HTMLSpanElement>(null)
  const widths = useRef(new Map<string, number>())
  const spotEl = useRef<HTMLSpanElement>(null)
  const [view, setView] = useState<View>('loading')
  const [noGpu, setNoGpu] = useState(false)
  const [raster, setRaster] = useState<Raster | null>(null)
  const [failed, setFailed] = useState(false)
  const [res, setRes] = useState<NyxResource | null>(RESOURCES[0])
  const [biome, setBiome] = useState<number | null>(null)
  const [layers, setLayers] = useState<Record<'hub' | 'science' | 'cave', boolean>>({ hub: true, science: false, cave: false })
  const [over, setOver] = useState(-1)
  const [point, setPoint] = useState<(Ground & LatLon & { name?: string; place?: MapPlace }) | null>(null)

  const nameOf = (r: NyxResource) => r.name ?? names[r.id] ?? r.id

  const markers = useMemo<Marker[]>(
    () => [
      ...map.sectors.map((s) => ({
        key: `s-${s.name}`,
        kind: 'sector' as const,
        name: s.name,
        note: t('Secteur'),
        lat: s.lat,
        lon: s.lon,
      })),
      ...map.places.flatMap((p, i) =>
        p.kind !== 'area' && layers[p.kind] ? [{ key: `p-${i}`, kind: p.kind, name: p.name ?? t('Grotte'), lat: p.lat, lon: p.lon, place: p }] : [],
      ),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the language never changes on a mounted page
    [layers],
  )
  const markersRef = useRef(markers)
  markersRef.current = markers

  // the pins follow the planet without going through React
  const place = useCallback(() => {
    const host = stage.current
    if (!host) return
    const g = globe.current
    const put = (el: HTMLElement | null | undefined, p: LatLon) => {
      if (!el) return null
      const at = g ? g.project(p) : { x: ((((p.lon / 360) % 1) + 1) % 1) * host.clientWidth, y: (0.5 - p.lat / 180) * host.clientHeight }
      el.style.visibility = at ? 'visible' : 'hidden'
      if (at) el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`
      return at
    }
    // names show as long as they cover no other name or mark: sectors first, then the bases (right side, else left)
    type Box = [number, number, number, number]
    const apart = (a: Box, b: Box) => a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]
    const seen = markersRef.current.flatMap((m) => {
      const el = pins.current.get(m.key)
      const at = put(el, m)
      return el && at ? [{ m, el, ...at }] : []
    })
    const wide = host.clientWidth
    const [top, foot] = wide < 600 ? [46, 16] : [62, 24]
    const marks = seen.filter((s) => s.m.kind !== 'sector')
    const taken: Box[] = []
    for (const { m, el, x, y } of seen) {
      let w = widths.current.get(m.key)
      if (!w) widths.current.set(m.key, (w = (el.firstElementChild as HTMLElement).offsetWidth))
      const sector = m.kind === 'sector'
      // a sector whose centre is in view keeps its whole name in view
      const cx = sector && x > 0 && x < wide ? Math.max(w / 2 + 6, Math.min(wide - w / 2 - 6, x)) : x
      if (sector) (el.firstElementChild as HTMLElement).style.left = `${(cx - x).toFixed(1)}px`
      // a sector's name steps aside from the marks: above, higher, then below
      const lifts = [-top, -top - 22, 14, 34]
      const boxes: Box[] = sector
        ? lifts.map((d) => [cx - w / 2, y + d, cx + w / 2, y + d + top - foot])
        : [
            [x + 11, y - 12, x + w + 14, y + 12],
            [x - w - 14, y - 12, x - 11, y + 12],
          ]
      const clear = (b: Box) => marks.every((o) => o.el === el || apart(b, [o.x - 9, o.y - 9, o.x + 9, o.y + 9]))
      const free = (b: Box) => taken.every((o) => apart(b, o))
      const inView = (b: Box) => (sector ? b[1] > 0 && b[3] < host.clientHeight : b[0] > 0 && b[2] < wide)
      const at = boxes.findIndex((b) => free(b) && clear(b) && inView(b))
      if (sector && at >= 0) (el.firstElementChild as HTMLElement).style.top = `${lifts[at]}px`
      el.dataset.named = at < 0 ? 'no' : at && !sector ? 'left' : 'yes'
      if (at >= 0) taken.push(boxes[at])
    }
    if (spot.current) put(spotEl.current, spot.current)
    else if (spotEl.current) spotEl.current.style.visibility = 'hidden'
  }, [])
  useEffect(place, [markers, view, point, place])

  useEffect(() => {
    let stop = false
    loadRaster().then(
      (r) => !stop && setRaster(r),
      () => !stop && setFailed(true),
    )
    return () => {
      stop = true
    }
  }, [])

  const flat = view === 'flat'
  useEffect(() => {
    if (flat || !stage.current) return
    let stop = false
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    buildGlobe(stage.current, place, still).then(
      (g) => {
        if (stop) return g.dispose()
        globe.current = g
        setView('globe')
      },
      () => {
        if (stop) return
        setNoGpu(true)
        setView('flat')
      },
    )
    return () => {
      stop = true
      globe.current?.dispose()
      globe.current = null
    }
  }, [flat, place])

  useEffect(() => {
    if (!flat || !stage.current) return
    const ro = new ResizeObserver(place)
    ro.observe(stage.current)
    return () => ro.disconnect()
  }, [flat, place])

  useEffect(() => {
    if (!raster || view === 'loading') return
    const mask = biome != null ? maskOf(raster, { biome }) : res ? maskOf(raster, { zones: res.zones }) : null
    if (globe.current) return globe.current.setMask(mask, TINT)
    const cv = overlay.current
    const g = cv?.getContext('2d')
    if (!cv || !g) return
    const img = g.createImageData(W, H)
    const [r, gr, b] = [1, 3, 5].map((i) => parseInt(TINT.slice(i, i + 2), 16))
    if (mask) for (let i = 0; i < mask.length; i += 1) img.data.set(mask[i] ? [r, gr, b, 215] : [12, 11, 9, 120], i * 4)
    g.putImageData(img, 0, 0)
  }, [raster, view, res, biome])

  useEffect(() => {
    if (raster && view === 'globe') globe.current?.setBiomes(biomePlane(raster))
  }, [raster, view])
  useEffect(() => {
    if (view === 'globe') return globe.current?.setHover(over)
    const g = outline.current?.getContext('2d')
    if (g && raster) drawOutline(g, raster, over)
    if (over >= 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      outline.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 })
  }, [over, raster, view])

  // lat/lon under a point of the stage
  const under = (x: number, y: number, r: DOMRect): LatLon | null =>
    globe.current ? globe.current.pick(x, y) : flat ? { lat: (0.5 - y / r.height) * 180, lon: (x / r.width) * 360 } : null
  const onMove = (e: React.PointerEvent) => {
    if (!raster || e.pointerType === 'touch') return
    const onPin = (e.target as HTMLElement).closest('button, a')
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const p = onPin || e.buttons ? null : under(x, y, r)
    setOver(p ? biomeAt(raster, p.lat, p.lon) : -1)
    if (hoverEl.current) {
      const flip = x > r.width - 190
      hoverEl.current.style.transform = `translate(${x + (flip ? -16 : 16)}px, ${y + 18}px)${flip ? ' translateX(-100%)' : ''}`
    }
  }

  const inspect = (p: LatLon, name?: string, near?: MapPlace) => {
    if (!raster) return
    spot.current = p
    setPoint({ ...groundAt(raster, p.lat, p.lon), lat: p.lat, lon: p.lon, name, place: near })
  }
  const go = (p: LatLon, name?: string, near?: MapPlace) => {
    globe.current?.flyTo(p, true)
    inspect(p, name, near)
    if (window.innerWidth < 900) stage.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  // a click, not the end of a drag
  const down = useRef({ x: 0, y: 0 })
  const onUp = (e: React.PointerEvent) => {
    if (e.button > 0 || Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 5) return
    if ((e.target as HTMLElement).closest('button, a')) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const p = under(x, y, r)
    if (p) {
      if (raster) setOver(biomeAt(raster, p.lat, p.lon))
      return inspect(p)
    }
    setOver(-1)
    spot.current = null
    setPoint(null)
  }

  const chooseRes = (r: NyxResource) => {
    const off = biome == null && res?.id === r.id
    setBiome(null)
    setRes(off ? null : r)
    // turn to where it grows best, unless a point is being read
    const first = off || point ? null : bestPlaces(map.places, r.zones, 1)[0]
    if (first) globe.current?.flyTo(first.place)
  }
  const chooseBiome = (i: number) => {
    const off = biome === i
    setBiome(off ? null : i)
    if (off || !raster) return
    const first = placesInBiome(map.places, raster, i, 1)[0]
    if (first) globe.current?.flyTo(first.place)
    else if (i === 9) globe.current?.flyTo({ lat: 80, lon: 0 })
  }
  const best = useMemo(() => {
    if (biome != null) return raster && biome > 0 && biome < 9 ? placesInBiome(map.places, raster, biome) : []
    return res ? bestPlaces(map.places, res.zones) : []
  }, [res, biome, raster, map])
  const landShare = res
    ? Math.min(
        100,
        res.zones.reduce((n, z) => n + (map.zoneShare[z] ?? 0), 0),
      )
    : 0
  // a place tells what lies around it, a bare point what lies right there
  const near = point?.place
  const here = near
    ? RESOURCES.map((r) => ({ r, share: shareAt(near, r.zones) }))
        .filter((x) => x.share >= 5)
        .sort((a, b) => b.share - a.share)
    : point
      ? RESOURCES.filter((r) => r.zones.some(point.has)).map((r) => ({ r, share: null }))
      : []
  const biomeHere = near?.biome ?? point?.biome ?? 0
  const LAYERS = [
    ['hub', t('Bases avec Guild Hall')],
    ['science', t('Sites de recherche')],
    ['cave', t('Grottes')],
  ] as const

  const where = (
    <>
      <h3>{t('Où aller')}</h3>
      <ol className="nyxg-best">
        {best.map(({ place: p, share }) => (
          <li key={`${p.kind}-${p.name}`}>
            <button type="button" onClick={() => go(p, p.name!, p)}>
              <b>{p.name}</b>
              <small>{p.kind === 'hub' ? `${t('Base')} · ${p.sector}` : `${t('Zone')} · ${p.sector}`}</small>
              <span>{share} %</span>
            </button>
            {p.kind === 'hub' && hrefs[p.name!] ? (
              <Link href={hrefs[p.name!]} aria-label={t('Fiche de {name}', { name: p.name! })}>
                {t('Voir le lieu')}
              </Link>
            ) : null}
          </li>
        ))}
      </ol>
      <p className="muted nyxg-note">
        {biome == null ? t('Le pourcentage : la part des terres favorables à moins de 20 km.') : t('Le pourcentage : la part de ce biome à moins de 20 km.')}
      </p>
    </>
  )

  return (
    <div className="nyxg">
      <div className="nyxg-main">
        <div
          ref={stage}
          className={flat ? 'nyxg-stage nyxg-stage--flat' : 'nyxg-stage'}
          role="group"
          aria-label={t('Carte de Nyx I')}
          onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
          onPointerUp={onUp}
          onPointerMove={onMove}
          onPointerLeave={(e) => e.pointerType !== 'touch' && setOver(-1)}
        >
          {flat ? (
            <>
              <img className="nyxg-flat" src="/nyx-i/surface.webp" alt="" draggable={false} />
              <canvas ref={overlay} className="nyxg-flat" width={W} height={H} aria-hidden />
              <canvas ref={outline} className="nyxg-flat" width={W} height={H} aria-hidden />
            </>
          ) : null}
          <div className="nyxg-pins" hidden={view === 'loading'}>
            {markers.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`nyxg-pin nyxg-pin--${m.kind}`}
                ref={(el) => {
                  if (el) pins.current.set(m.key, el)
                  else pins.current.delete(m.key)
                }}
                onClick={() => go(m, m.name, m.place)}
              >
                <span>
                  {m.name}
                  {m.note ? <small>{m.note}</small> : null}
                </span>
              </button>
            ))}
            <span ref={spotEl} className="nyxg-spot" aria-hidden />
          </div>
          <span ref={hoverEl} className="nyxg-hover" hidden={over < 0} aria-hidden>
            <i className="nyxg-swatch" style={{ background: BIOMES[Math.max(0, over)].color }} />
            <small>{t('Biome')}</small>
            {t(BIOMES[Math.max(0, over)].label)}
          </span>
          {view === 'loading' || (!raster && !failed) ? <p className="nyxg-wait">{t('Chargement de la planète…')}</p> : null}
          {failed ? <p className="nyxg-wait">{t('Les zones n’ont pas pu se charger. Recharge la page.')}</p> : null}
          {view === 'globe' ? (
            <div className="nyxg-zoom">
              <button type="button" aria-label={t('Zoomer')} onClick={() => globe.current?.zoom(0.7)}>
                +
              </button>
              <button type="button" aria-label={t('Dézoomer')} onClick={() => globe.current?.zoom(1.4)}>
                −
              </button>
            </div>
          ) : null}
        </div>

        <section className="nyxg-biomes" aria-label={t('Biomes')}>
          <h3>{t('Biomes')}</h3>
          <div className="nyxg-chips">
            {BIOMES.map((b, i) => (
              <button key={b.id} type="button" className="nyxg-chip" aria-pressed={biome === i} onClick={() => chooseBiome(i)}>
                <i className="nyxg-swatch" style={{ background: b.color }} aria-hidden />
                {t(b.label)}
                {i > 0 && i < 9 ? <small>{(map.biomeShare[b.id] ?? 0) < 1 ? '< 1' : num(map.biomeShare[b.id] ?? 0, 0)} %</small> : null}
              </button>
            ))}
          </div>
        </section>

        <div className="nyxg-bar">
          {LAYERS.map(([k, label]) => (
            <button key={k} type="button" className="nyxg-chip" aria-pressed={layers[k]} onClick={() => setLayers({ ...layers, [k]: !layers[k] })}>
              <i className={`nyxg-dot nyxg-dot--${k}`} aria-hidden />
              {label}
            </button>
          ))}
          {noGpu ? null : (
            <button type="button" className="nyxg-chip nyxg-flatten" aria-pressed={flat} onClick={() => setView(flat ? 'loading' : 'flat')}>
              {t('Carte à plat')}
            </button>
          )}
        </div>

        <section className="nyxg-point panel" aria-live="polite">
          {point ? (
            <>
              <h2>{point.name ?? t(BIOMES[biomeHere].label)}</h2>
              <p className="nyxg-facts">
                {point.name ? <span>{t(BIOMES[biomeHere].label)}</span> : null}
                {point.altitude > 0 ? (
                  <>
                    <span>{t('{n} m d’altitude', { n: num(point.altitude) })}</span>
                    <span>{t('{n} °C en moyenne', { n: num(point.temperature) })}</span>
                    <span>{t('{n} mm de pluie par an', { n: num(point.rain) })}</span>
                  </>
                ) : null}
                <span>
                  {num(point.lat, 1)}° / {num(point.lon > 180 ? point.lon - 360 : point.lon, 1)}°
                </span>
              </p>
              {here.length ? (
                <div className="nyxg-chips">
                  {here.map(({ r, share }) => (
                    <button key={r.id} type="button" className="nyxg-chip" aria-pressed={biome == null && res?.id === r.id} onClick={() => chooseRes(r)}>
                      {nameOf(r)}
                      {share != null ? <small>{share} %</small> : null}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted">{t('Rien de connu à cet endroit précis.')}</p>
              )}
            </>
          ) : (
            <p className="muted">{t('Clique n’importe où sur la planète pour savoir ce qu’on y trouve.')}</p>
          )}
        </section>
      </div>

      <div className="nyxg-side">
        {res && biome == null ? (
          <section className="nyxg-card panel">
            <h2>{nameOf(res)}</h2>
            <p>{t(res.where)}</p>
            {res.tip ? <p className="muted">{t(res.tip)}</p> : null}
            <p className="nyxg-share">
              <b>{num(landShare, landShare < 10 ? 1 : 0)} %</b> {t('des terres de la planète')}
            </p>
            {best.length ? where : <p className="muted">{t('Aucune base n’est tout près : vise une zone allumée sur la planète.')}</p>}
          </section>
        ) : biome != null ? (
          <section className="nyxg-card panel">
            <h2>{t(BIOMES[biome].label)}</h2>
            <p>{t(BIOMES[biome].hint)}</p>
            {best.length ? where : null}
          </section>
        ) : null}

        {FAMILIES.map((f) => (
          <section key={f.id}>
            <h3>{t(f.label)}</h3>
            <div className="nyxg-chips">
              {RESOURCES.filter((r) => r.family === f.id).map((r) => (
                <button key={r.id} type="button" className="nyxg-chip" aria-pressed={biome == null && res?.id === r.id} onClick={() => chooseRes(r)}>
                  {nameOf(r)}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
