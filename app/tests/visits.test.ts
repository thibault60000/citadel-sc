import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { visitDays } from '../src/lib/analytics/visits'
import { pageType } from '../src/lib/analytics/page'

const store = new Map<string, string>()
;(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
} as Storage

describe('jours de visite sur 7', () => {
  beforeEach(() => store.clear())
  it('compte les jours différents, une seule fois par jour', () => {
    assert.equal(visitDays(new Date(2026, 9, 20, 9)), 1)
    assert.equal(visitDays(new Date(2026, 9, 20, 18)), 1)
    assert.equal(visitDays(new Date(2026, 9, 22)), 2)
    assert.equal(visitDays(new Date(2026, 9, 24)), 3)
  })
  it('oublie les jours de plus d’une semaine', () => {
    visitDays(new Date(2026, 9, 1))
    visitDays(new Date(2026, 9, 5))
    assert.equal(visitDays(new Date(2026, 9, 10)), 2)
  })
  it('repart de 1 si le stockage est illisible', () => {
    store.set('lc-visit-days', '{pas du json')
    assert.equal(visitDays(new Date(2026, 9, 20)), 1)
  })
})

describe('type de page', () => {
  it('regroupe les fiches et garde les pages juridiques', () => {
    assert.equal(pageType('/ships/drake-mule'), '/ships/:fiche')
    assert.equal(pageType('/legal'), '/legal')
    assert.equal(pageType('/'), '/')
  })
})
