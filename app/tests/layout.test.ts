import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { LAYOUT_BOOT, layoutCss, mergeOrder } from '../src/lib/layout'

describe('mergeOrder', () => {
  it('keeps the saved order', () => {
    assert.deepEqual(mergeOrder(['c', 'a', 'b'], ['a', 'b', 'c']), ['c', 'a', 'b'])
  })
  it('puts a block it does not know after the one before it on the page', () => {
    assert.deepEqual(mergeOrder(['c', 'a'], ['a', 'b', 'c']), ['c', 'a', 'b'])
  })
  it('puts a new first block before the first known one', () => {
    assert.deepEqual(mergeOrder(['c', 'b'], ['a', 'b', 'c']), ['c', 'a', 'b'])
  })
  it('keeps the blocks another sheet of the same kind has', () => {
    assert.deepEqual(mergeOrder(['x', 'b', 'a'], ['a', 'b']), ['x', 'b', 'a'])
  })
  it('drops the duplicates of a hand edited storage', () => {
    assert.deepEqual(mergeOrder(['a', 'a', 'b'], ['a', 'b']), ['a', 'b'])
  })
})

describe('layoutCss', () => {
  it('orders the blocks and hides the hidden ones outside the edit mode', () => {
    const css = layoutCss('ore', { order: ['sell', 'how'], hidden: ['how'] })
    assert.ok(css.includes('[data-lay="ore"] [data-block="sell"]{order:1}'))
    assert.ok(css.includes('[data-lay="ore"] [data-block="how"]{order:2}'))
    assert.ok(css.includes('[data-lay="ore"]:not(.is-editing) [data-block="how"]{display:none!important}'))
  })
  it('cannot be made to write other CSS', () => {
    const css = layoutCss('ore"]{}*{x', { order: ['a"]}body{display:none'], hidden: [] })
    assert.ok(!css.includes('body{'))
    assert.ok(!css.includes('*{'))
  })
  it('survives a broken storage', () => {
    assert.equal(layoutCss('ore', { order: 'nope' as unknown as string[] }), '')
  })
})

describe('LAYOUT_BOOT', () => {
  it('writes the saved arrangements before the first paint', () => {
    const store = new Map([
      ['citadelle:layout:ship', JSON.stringify({ order: ['b', 'a'], hidden: ['a'] })],
      ['other', 'x'],
    ])
    const added: { attr: Record<string, string>; textContent: string }[] = []
    const g = globalThis as Record<string, unknown>
    g.localStorage = { length: store.size, key: (i: number) => [...store.keys()][i], getItem: (k: string) => store.get(k) ?? null }
    g.document = {
      createElement: () => {
        const el = { attr: {} as Record<string, string>, textContent: '', setAttribute: (k: string, v: string) => (el.attr[k] = v) }
        return el
      },
      head: { appendChild: (el: { attr: Record<string, string>; textContent: string }) => added.push(el) },
    }
    try {
      new Function(LAYOUT_BOOT)()
    } finally {
      delete g.localStorage
      delete g.document
    }
    assert.equal(added.length, 1)
    assert.equal(added[0].attr['data-lay-css'], 'ship')
    // the hand written script and layoutCss must agree
    assert.equal(added[0].textContent, layoutCss('ship', { order: ['b', 'a'], hidden: ['a'] }))
  })
  it('turns on the « ultra compact » look before the first paint', () => {
    const store = new Map([['citadelle:layout:ship', JSON.stringify({ order: [], hidden: [], compact: true })]])
    const html = { className: 'x' }
    const g = globalThis as Record<string, unknown>
    g.localStorage = { length: store.size, key: (i: number) => [...store.keys()][i], getItem: (k: string) => store.get(k) ?? null }
    g.document = { documentElement: html, createElement: () => ({ setAttribute: () => {} }), head: { appendChild: () => {} } }
    try {
      new Function(LAYOUT_BOOT)()
    } finally {
      delete g.localStorage
      delete g.document
    }
    assert.equal(html.className, 'x lay-compact-ship')
  })
})
