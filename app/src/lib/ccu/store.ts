// CCU chains live in this browser only; the fleet's backup file carries them too
import { track } from '../analytics/client'
import { localStore } from '../local-store'
import { cleanCcu, newId, type CcuChain, type CcuStep, type CcuState, type OwnedUpgrade } from './model'

export { cleanCcu } from './model'

const EMPTY: CcuState = { v: 1, chains: [], upgrades: [] }

export const ccuStore = localStore<CcuState>('citadelle.ccu.v1', EMPTY, cleanCcu)
export const useCcu = ccuStore.use

export function addChain(
  start: string,
  target: string | null,
  steps: { slug: string; warbond: boolean }[] = [],
  origin: 'manual' | 'proposal' | 'lti' = 'manual',
  from: { lti?: boolean; paid?: number | null; warbond?: boolean } = {},
): string {
  const id = newId()
  const chain: CcuChain = {
    id,
    name: '',
    start: { slug: start, paid: from.paid ?? null, warbond: from.warbond ?? false, done: false, ...(from.lti ? { lti: true } : {}) },
    steps: steps.map((s) => ({ id: newId(), slug: s.slug, paid: null, warbond: s.warbond, done: false })),
    target,
    created: new Date().toISOString(),
  }
  ccuStore.update((s) => ({ ...s, chains: [...s.chains, chain] }))
  track('ccu_chain_added', { start, target, steps: steps.length, origin, lti: Boolean(from.lti) })
  return id
}

const patchChain = (id: string, fn: (c: CcuChain) => CcuChain) => ccuStore.update((s) => ({ ...s, chains: s.chains.map((c) => (c.id === id ? fn(c) : c)) }))

export const updateChain = (id: string, patch: Partial<Pick<CcuChain, 'name' | 'target' | 'start'>>) => patchChain(id, (c) => ({ ...c, ...patch }))
export function addStep(id: string, slug: string, warbond: boolean, origin: 'manual' | 'proposal' = 'manual') {
  patchChain(id, (c) => ({ ...c, steps: [...c.steps, { id: newId(), slug, paid: null, warbond, done: false }] }))
  track('ccu_step_added', { ship: slug, warbond, origin })
}
// `at` is the index in the steps (0 = right after the start)
export function insertStep(id: string, at: number, slug: string, warbond: boolean) {
  patchChain(id, (c) => {
    const i = Math.min(Math.max(at, 0), c.steps.length)
    const steps = [...c.steps]
    steps.splice(i, 0, { id: newId(), slug, paid: null, warbond, done: false })
    return { ...c, steps }
  })
  track('ccu_step_added', { ship: slug, warbond, origin: 'insert' })
}
export const updateStep = (id: string, stepId: string, patch: Partial<Omit<CcuStep, 'id'>>) =>
  patchChain(id, (c) => ({ ...c, steps: c.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)) }))
export const removeStep = (id: string, stepId: string) => patchChain(id, (c) => ({ ...c, steps: c.steps.filter((s) => s.id !== stepId) }))
export const removeChain = (id: string) => {
  ccuStore.update((s) => ({ ...s, chains: s.chains.filter((c) => c.id !== id) }))
  track('ccu_chain_removed', {})
}

export function addUpgrade(u: { from: string | null; to: string | null; paid: number | null; warbond: boolean; applied: boolean }): string {
  const id = newId()
  const up: OwnedUpgrade = { id, ...u, note: '', added: new Date().toISOString() }
  ccuStore.update((s) => ({ ...s, upgrades: [...s.upgrades, up] }))
  track('ccu_upgrade_added', { from: u.from, to: u.to, warbond: u.warbond, applied: u.applied, paid: u.paid != null })
  return id
}
export const updateUpgrade = (id: string, patch: Partial<Omit<OwnedUpgrade, 'id' | 'added'>>) =>
  ccuStore.update((s) => ({ ...s, upgrades: s.upgrades.map((u) => (u.id === id ? { ...u, ...patch } : u)) }))
export const removeUpgrade = (id: string) => ccuStore.update((s) => ({ ...s, upgrades: s.upgrades.filter((u) => u.id !== id) }))
