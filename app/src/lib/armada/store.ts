// Armada scenes, kept in this browser and synced to the account with the fleet they show
import { localStore } from '../local-store'
import { cleanArmada, defaultScene, MAX_SCENES, newId, type Armada, type Scene } from './model'

const ARMADA_KEY = 'citadelle.armada.v1'
const EMPTY: Armada = { v: 1, scenes: [], current: '' }

const armadaStore = localStore<Armada>(ARMADA_KEY, EMPTY, cleanArmada)
export const useArmada = armadaStore.use

export const saveScene = (scene: Scene) =>
  armadaStore.update((a) => {
    const known = a.scenes.some((s) => s.id === scene.id)
    return { ...a, scenes: known ? a.scenes.map((s) => (s.id === scene.id ? scene : s)) : [...a.scenes, scene].slice(-MAX_SCENES), current: scene.id }
  })

export const openScene = (id: string) => armadaStore.update((a) => (a.scenes.some((s) => s.id === id) ? { ...a, current: id } : a))

export function addScene(from?: Scene, name = ''): Scene {
  const scene: Scene = from ? { ...from, id: newId(), name } : defaultScene(name)
  saveScene(scene)
  return scene
}

export const removeScene = (id: string) =>
  armadaStore.update((a) => {
    const scenes = a.scenes.filter((s) => s.id !== id)
    return { ...a, scenes, current: a.current === id ? (scenes[0]?.id ?? '') : a.current }
  })
