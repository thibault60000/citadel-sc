import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react'
import { track } from '@/lib/analytics/client'
import type { Entry } from '@/lib/armada/entries'
import { around, holds } from '@/lib/armada/frames'
import { centre, freeze, reformat, type Box, type Layout, type Measure, type PlacedShip } from '@/lib/armada/layout'
import { MAX_EXTRA, MAX_FRAMES, newId, type FrameShape, type Scene, type SceneFrame, type SceneShip } from '@/lib/armada/model'
import { saveScene } from '@/lib/armada/store'
import { updateShip } from '@/lib/fleet/store'

// what the player does to a scene, with undo; selection ids are a ship's, « t:<id> » for a text, « f:<id> » for a frame

export const isText = (id: string) => id.startsWith('t:')
export const isFrame = (id: string) => id.startsWith('f:')
export const isShip = (id: string) => !isText(id) && !isFrame(id)
const withCaption = (p: PlacedShip, l: Layout, measure: Measure): Box => {
  if (!p.label) return p.box
  const f = l.font
  const w = Math.max(measure(p.label.name, f.name, 700), p.label.sub ? measure(p.label.sub, f.sub, 500) : 0)
  const x0 = Math.min(p.box.x, p.label.cx - w / 2)
  const x1 = Math.max(p.box.x + p.box.w, p.label.cx + w / 2)
  const y1 = Math.max(p.box.y + p.box.h, p.label.y + f.name * 1.3 + (p.label.sub ? f.sub * 1.2 : 0))
  return { x: x0, y: p.box.y, w: x1 - x0, h: y1 - p.box.y }
}

export const withShips = (base: Scene, ids: string[], p: Partial<SceneShip>): Scene => {
  const all = { ...base.ships }
  for (const id of ids) {
    const next: Record<string, unknown> = { ...all[id], ...p }
    for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k]
    if (Object.keys(next).length) all[id] = next as SceneShip
    else delete all[id]
  }
  return { ...base, ships: all }
}
export const dropExtras = (base: Scene, ids: string[]): Scene => {
  const all = { ...base.ships }
  for (const id of ids) delete all[id]
  return { ...base, extra: base.extra.filter((x) => !ids.includes(x.id)), ships: all }
}

export type SceneEditing = ReturnType<typeof useSceneEditing>

export function useSceneEditing({
  viewer,
  scene,
  setGuestScene,
  layout,
  measure,
  byId,
  extraIds,
  selected,
  setSelected,
}: {
  viewer: boolean
  scene: Scene | null
  // a shared scene is edited in the page only
  setGuestScene: (scene: Scene) => void
  layout: Layout | null
  measure: { fn: Measure }
  byId: Map<string, Entry>
  extraIds: Set<string>
  selected: string[]
  setSelected: Dispatch<SetStateAction<string[]>>
}) {
  const history = useRef<{ id: string; past: Scene[]; future: Scene[]; tag: string; at: number }>({ id: '', past: [], future: [], tag: '', at: 0 })

  const save = useCallback(
    (next: Scene) => {
      if (viewer) setGuestScene(next)
      else saveScene(next)
    },
    [viewer, setGuestScene],
  )
  // kept for « undo »; quick changes of one kind (a slider, a typed word) count as one
  const commit = useCallback(
    (next: Scene, tag = '') => {
      if (!scene) return
      const h = history.current
      if (h.id !== scene.id) Object.assign(h, { id: scene.id, past: [], future: [] })
      const now = Date.now()
      if (!(tag && tag === h.tag && now - h.at < 900)) h.past.push(scene)
      if (h.past.length > 60) h.past.shift()
      h.future = []
      h.tag = tag
      h.at = now
      save(next)
    },
    [scene, save],
  )
  const patch = useCallback(
    (p: Partial<Scene>, tag?: string) => {
      if (!scene) return
      // a new format keeps what was placed by hand inside the stage
      const { format, ...rest } = p
      commit({ ...(format ? reformat(scene, format) : scene), ...rest }, tag)
    },
    [scene, commit],
  )
  const undo = useCallback(() => {
    const h = history.current
    const prev = scene && h.id === scene.id ? h.past.pop() : undefined
    if (!prev || !scene) return
    h.future.push(scene)
    h.tag = ''
    save(prev)
  }, [scene, save])
  const redo = useCallback(() => {
    const h = history.current
    const next = scene && h.id === scene.id ? h.future.pop() : undefined
    if (!next || !scene) return
    h.past.push(scene)
    h.tag = ''
    save(next)
  }, [scene, save])

  const patchShips = useCallback(
    (ids: string[], p: Partial<SceneShip>) => {
      if (!scene) return
      commit(withShips(scene, ids, p))
      if (p.hidden) setSelected((s) => s.filter((id) => !ids.includes(id)))
    },
    [scene, commit, setSelected],
  )
  // add a ship of the game to this scene, or take it off
  const addExtra = useCallback(
    (slug: string) => {
      if (!scene || scene.extra.length >= MAX_EXTRA) return
      commit({ ...scene, extra: [...scene.extra, { id: newId(), slug, nickname: '' }] })
    },
    [scene, commit],
  )
  const removeExtra = useCallback(
    (ids: string[]) => {
      if (!scene) return
      commit(dropExtras(scene, ids))
      setSelected((s) => s.filter((id) => !ids.includes(id)))
    },
    [scene, commit, setSelected],
  )
  // on the ship itself when it is in the fleet, on the scene when it was added there
  const setPaint = useCallback(
    (e: Entry, slug: string | null) => {
      if (viewer || !scene) return
      const mine = e.ids.filter((id) => !extraIds.has(id))
      for (const id of mine) updateShip(id, { paint: slug ?? undefined })
      if (mine.length < e.ids.length)
        commit({
          ...scene,
          extra: scene.extra.map((x) => (e.ids.includes(x.id) ? { id: x.id, slug: x.slug, nickname: x.nickname, ...(slug ? { paint: slug } : {}) } : x)),
        })
      if (slug) track('armada_paint', { ship: e.ship.slug, paint: slug })
    },
    [viewer, scene, extraIds, commit],
  )
  // ids of the ships behind the selected drawings
  const idsOf = useCallback((sel: string[]) => sel.flatMap((id) => byId.get(id)?.ids ?? []), [byId])

  // turns the current layout into hand-set positions
  const freed = useCallback((): Scene | null => {
    if (!scene || !layout) return null
    return scene.arrange === 'free' ? scene : { ...scene, ...freeze(scene, layout, newId) }
  }, [scene, layout])
  const tidy = useCallback(() => {
    if (!scene) return
    const kept: Scene['ships'] = {}
    for (const [id, s] of Object.entries(scene.ships)) {
      const { x: _x, y: _y, z: _z, s: _s, ...rest } = s
      if (Object.keys(rest).length) kept[id] = rest
    }
    commit({ ...scene, arrange: 'auto', ships: kept })
  }, [scene, commit])

  // a ship of the layout or a free text
  const boxOf = useCallback(
    (id: string): Box | null => {
      if (!layout || !scene) return null
      if (isText(id)) {
        const x = scene.texts.find((y) => `t:${y.id}` === id)
        return x ? { x: x.x, y: x.y, w: measure.fn(x.text, x.size, 700), h: x.size * 1.15 } : null
      }
      if (isFrame(id)) {
        const f = scene.frames.find((y) => `f:${y.id}` === id)
        return f ? { x: f.x, y: f.y, w: f.w, h: f.h } : null
      }
      return layout.ships.find((p) => p.id === id)?.box ?? null
    },
    [layout, scene, measure],
  )

  // ships, texts and frames inside the selected frames, not selected themselves
  const carried = useCallback(
    (sel: string[]): string[] => {
      if (!scene || !layout) return []
      const frames = scene.frames.filter((f) => sel.includes(`f:${f.id}`))
      if (!frames.length) return []
      const inside = (b: Box | null) => Boolean(b) && frames.some((f) => holds(f, b!.x + b!.w / 2, b!.y + b!.h / 2))
      const all = [...layout.ships.map((p) => p.id), ...scene.texts.map((x) => `t:${x.id}`), ...scene.frames.map((f) => `f:${f.id}`)]
      return all.filter((id) => !sel.includes(id) && inside(boxOf(id)))
    },
    [scene, layout, boxOf],
  )

  // the ships inside become hand placed; texts and frames follow
  const moveBy = useCallback(
    (picked: string[], dx: number, dy: number, tag = '') => {
      if (!scene || (!dx && !dy)) return
      const sel = [...picked, ...carried(picked)]
      // only frames and texts: the ships keep the layout they have
      const base = sel.some(isShip) ? freed() : scene
      if (!base) return
      let next = base
      for (const id of sel.filter(isShip)) {
        const at = base.ships[id]
        if (at?.x === undefined || at.y === undefined) continue
        next = withShips(next, [id], { x: Math.round((at.x + dx) * 10) / 10, y: Math.round((at.y + dy) * 10) / 10 })
      }
      const texts = new Set(sel.filter(isText).map((s) => s.slice(2)))
      if (texts.size) next = { ...next, texts: next.texts.map((x) => (texts.has(x.id) ? { ...x, x: Math.round(x.x + dx), y: Math.round(x.y + dy) } : x)) }
      const frames = new Set(sel.filter(isFrame).map((s) => s.slice(2)))
      if (frames.size)
        next = {
          ...next,
          frames: next.frames.map((f) => (frames.has(f.id) ? { ...f, x: Math.round((f.x + dx) * 10) / 10, y: Math.round((f.y + dy) * 10) / 10 } : f)),
        }
      commit(next, tag)
    },
    [scene, carried, freed, commit],
  )

  // a frame around the selected ships and their captions; the scene goes free so it stays around them
  const frameSelection = useCallback(
    (shape: FrameShape) => {
      const base = freed()
      if (!base || !layout || base.frames.length >= MAX_FRAMES) return
      const boxes = layout.ships.filter((p) => selected.includes(p.id)).map((p) => withCaption(p, layout, measure.fn))
      if (!boxes.length) return
      const size = Math.round(34 * layout.u)
      const frame: SceneFrame = { id: newId(), shape, ...around(boxes, shape, size, 26 * layout.u), label: '', size }
      commit({ ...base, frames: [...base.frames, frame] })
      setSelected([`f:${frame.id}`])
      track('armada_frame', { shape })
    },
    [freed, layout, selected, measure, commit, setSelected],
  )
  const patchFrames = useCallback(
    (ids: string[], p: Partial<SceneFrame>, tag?: string) => {
      if (!scene) return
      commit(
        {
          ...scene,
          frames: scene.frames.map((f) => {
            if (!ids.includes(f.id)) return f
            const next: Record<string, unknown> = { ...f, ...p }
            for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k]
            return next as unknown as SceneFrame
          }),
        },
        tag,
      )
    },
    [scene, commit],
  )

  const align = useCallback(
    (how: 'left' | 'cx' | 'right' | 'top' | 'cy' | 'bottom' | 'spreadX' | 'spreadY') => {
      const base = freed()
      const sel = selected.filter(isShip)
      const boxes = sel.map((id) => ({ id, b: boxOf(id) })).filter((x): x is { id: string; b: Box } => Boolean(x.b))
      if (!base || boxes.length < 2) return
      const min = (f: (b: Box) => number) => Math.min(...boxes.map((x) => f(x.b)))
      const max = (f: (b: Box) => number) => Math.max(...boxes.map((x) => f(x.b)))
      let next = base
      const put = (id: string, b: Box, x: number | null, y: number | null) => {
        const c = centre(b)
        next = withShips(next, [id], { x: Math.round((x ?? c.x) * 10) / 10, y: Math.round((y ?? c.y) * 10) / 10 })
      }
      if (how === 'spreadX' || how === 'spreadY') {
        const horizontal = how === 'spreadX'
        const sorted = [...boxes].sort((a, b) => (horizontal ? a.b.x - b.b.x : a.b.y - b.b.y))
        const size = (b: Box) => (horizontal ? b.w : b.h)
        const from = horizontal ? min((b) => b.x) : min((b) => b.y)
        const to = horizontal ? max((b) => b.x + b.w) : max((b) => b.y + b.h)
        const gap = (to - from - sorted.reduce((a, x) => a + size(x.b), 0)) / (sorted.length - 1)
        let at = from
        for (const x of sorted) {
          put(x.id, x.b, horizontal ? at + x.b.w / 2 : null, horizontal ? null : at + x.b.h / 2)
          at += size(x.b) + gap
        }
      } else
        for (const x of boxes) {
          if (how === 'left') put(x.id, x.b, min((b) => b.x) + x.b.w / 2, null)
          if (how === 'right') put(x.id, x.b, max((b) => b.x + b.w) - x.b.w / 2, null)
          if (how === 'cx') put(x.id, x.b, (min((b) => b.x) + max((b) => b.x + b.w)) / 2, null)
          if (how === 'top') put(x.id, x.b, null, min((b) => b.y) + x.b.h / 2)
          if (how === 'bottom') put(x.id, x.b, null, max((b) => b.y + b.h) - x.b.h / 2)
          if (how === 'cy') put(x.id, x.b, null, (min((b) => b.y) + max((b) => b.y + b.h)) / 2)
        }
      commit(next)
    },
    [freed, selected, boxOf, commit],
  )
  const stack = useCallback(
    (front: boolean) => {
      const base = freed()
      if (!base) return
      const zs = Object.values(base.ships).map((s) => s.z ?? 0)
      const z = front ? Math.max(0, ...zs) + 1 : Math.min(0, ...zs) - 1
      commit(withShips(base, selected.filter(isShip), { z }))
    },
    [freed, selected, commit],
  )
  // scales the selected ships against the scene (a ship meant nearer, or further)
  const resize = useCallback(
    (factor: number) => {
      const base = freed()
      if (!base) return
      let next = base
      for (const id of selected.filter(isShip)) {
        const s = factor ? Math.min(8, Math.max(0.1, (base.ships[id]?.s ?? 1) * factor)) : 1
        next = withShips(next, [id], { s: Math.abs(s - 1) < 0.01 ? undefined : Math.round(s * 1000) / 1000 })
      }
      commit(next, factor ? 'resize' : '')
    },
    [freed, selected, commit],
  )

  return {
    history,
    commit,
    patch,
    undo,
    redo,
    patchShips,
    addExtra,
    removeExtra,
    setPaint,
    idsOf,
    tidy,
    boxOf,
    carried,
    moveBy,
    frameSelection,
    patchFrames,
    align,
    stack,
    resize,
  }
}
