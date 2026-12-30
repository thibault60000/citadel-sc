import { useCallback, useEffect, useMemo, useState } from 'react'
import { useT } from '@/i18n/client'
import { buildEntries, HOLO, paintKey, type ArmadaShip, type Entry, type PaintedRender, type ShipMedia } from '@/lib/armada/entries'
import type { Scene } from '@/lib/armada/model'
import type { PaintProgress } from '@/lib/armada/paint-render'
import type { SharedScene } from '@/lib/armada/share'
import type { FleetShip } from '@/lib/fleet/model'
import { num } from '@/lib/ui'

// what the scene's ships look like: renders fetched from FleetYards, paints and models rendered by the browser

type PaintState = PaintedRender | 'rendering' | 'failed'

export function useRenders({
  ready,
  viewer,
  guest,
  ships,
  scene,
  byShip,
}: {
  ready: boolean
  viewer: boolean
  guest: SharedScene | 'broken' | null
  ships: FleetShip[]
  scene: Scene | null
  byShip: Map<string, ArmadaShip>
}) {
  const t = useT()
  const [media, setMedia] = useState<Map<string, ShipMedia>>(new Map())
  const [mediaState, setMediaState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [painted, setPainted] = useState<Map<string, PaintState>>(new Map())
  const [progress, setProgress] = useState<Map<string, PaintProgress>>(new Map())

  // renders and paints of this scene's ships, asked once per ship
  const slugs = useMemo(() => [...new Set(ships.map((s) => s.slug))].sort().join(','), [ships])
  useEffect(() => {
    if (!ready || (viewer && !guest)) return
    const missing = slugs.split(',').filter((s) => s && !media.has(s))
    if (!missing.length) {
      setMediaState('ready')
      return
    }
    let live = true
    fetch(`/api/armada/media?ships=${missing.join(',')}`)
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, ShipMedia>>) : Promise.reject(new Error(String(r.status)))))
      .then((got) => {
        if (!live) return
        setMedia((m) => {
          const next = new Map(m)
          // remember ships FleetYards has not drawn too, so they are not asked again
          for (const s of missing) next.set(s, got[s] ?? { dims: null, flight: {}, landed: {}, model: null, paints: [] })
          return next
        })
        setMediaState('ready')
      })
      .catch(() => live && setMediaState('error'))
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- media is filled by this fetch, so watching it would ask again
  }, [ready, slugs, viewer, guest])

  const done = useMemo(() => {
    const m = new Map<string, PaintedRender>()
    for (const [k, v] of painted) if (typeof v === 'object') m.set(k, v)
    return m
  }, [painted])
  const built = useMemo(
    () =>
      scene
        ? buildEntries(ships, scene, byShip, media, { metres: (n) => `${num(n, n % 1 ? 1 : 0)} m`, other: t('Autres') }, done)
        : { entries: [], missing: [] },
    [ships, scene, byShip, media, done, t],
  )
  const { entries } = built
  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries])

  // what the browser renders itself: a ship's official paint, or the whole ship from its holoviewer model
  const paintOf = (e: Entry) => (e.paint ? paintKey(e.ship.slug, e.paint, e.view) : e.holo ? paintKey(e.ship.slug, HOLO, e.view) : '')
  // paint files fetched together, rendered by the browser one after another, each once
  useEffect(() => {
    for (const e of entries) {
      const key = paintOf(e)
      if (!key || painted.has(key)) continue
      const m = media.get(e.ship.slug)
      const p = e.paint ? m?.paints.find((x) => x.slug === e.paint) : null
      // a paint on the textured model, or a ship not in the game yet from its holoviewer model
      const job =
        p && m?.model
          ? { model: m.model, base: p.base, orm: p.orm, stencil: p.stencil }
          : e.holo && m?.holo
            ? { model: m.holo, base: null, orm: null, stencil: null }
            : null
      if (!job) continue
      setPainted((s) => new Map(s).set(key, 'rendering'))
      const tell = (at: PaintProgress) => setProgress((s) => new Map(s).set(key, at))
      void import('@/lib/armada/paint-render')
        .then((r) => r.paintedSprite({ ...job, view: e.view, key }, tell))
        .catch(() => null)
        .then((made) => {
          setPainted((s) => new Map(s).set(key, made ?? 'failed'))
          setProgress((s) => {
            const next = new Map(s)
            next.delete(key)
            return next
          })
        })
    }
  }, [entries, media, painted])
  const progressText = useCallback(
    (key: string): string | null => {
      if (painted.get(key) !== 'rendering') return null
      const at = progress.get(key)
      return at?.step === 'render' ? t('rendu…') : t('téléchargement {n} %', { n: Math.round((at?.ratio ?? 0) * 100) })
    },
    [painted, progress, t],
  )
  const paintNote = useCallback((e: Entry) => (e.paint ? progressText(paintKey(e.ship.slug, e.paint, e.view)) : null), [progressText])
  const paintFailed = useCallback((e: Entry) => Boolean(e.paint) && painted.get(paintKey(e.ship.slug, e.paint!, e.view)) === 'failed', [painted])
  const warm = useCallback((model: string) => void import('@/lib/armada/paint-render').then((r) => r.warmPaints(model)).catch(() => null), [])

  return { media, mediaState, painted, built, entries, byId, paintOf, progressText, paintNote, paintFailed, warm }
}
