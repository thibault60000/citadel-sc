import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { THEME_BOOT, THEME_COLOR, THEME_KEY } from '../src/lib/theme'

const css = (f: string) => fs.readFileSync(path.join(process.cwd(), 'src', f), 'utf8')
const names = (block: string) => new Set([...block.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]))

// the body of the first rule that opens with `selector {`
function rule(src: string, selector: string): string {
  const start = src.indexOf(`${selector} {`)
  assert.ok(start >= 0, `rule ${selector} not found`)
  let depth = 0
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++
    if (src[i] === '}' && --depth === 0) return src.slice(src.indexOf('{', start) + 1, i)
  }
  throw new Error('unclosed rule')
}

describe('theme', () => {
  it('the boot script puts the light theme on <html> only when this browser chose it', () => {
    const run = (stored: string | null) => {
      const html = { dataset: {} as Record<string, string> }
      const doc = { documentElement: html, addEventListener() {} }
      new Function('localStorage', 'document', THEME_BOOT)({ getItem: (k: string) => (k === THEME_KEY ? stored : null) }, doc)
      return html.dataset.theme
    }
    assert.equal(run('light'), 'light')
    assert.equal(run('dark'), undefined)
    assert.equal(run(null), undefined)
  })

  it('does not throw when storage is blocked', () => {
    const doc = { documentElement: { dataset: {} }, addEventListener() {} }
    const blocked = () => {
      throw new Error('blocked')
    }
    assert.doesNotThrow(() => new Function('localStorage', 'document', THEME_BOOT)({ getItem: blocked }, doc))
  })

  it('has a browser colour for each theme', () => {
    assert.match(THEME_COLOR.dark, /^#[0-9a-f]{6}$/)
    assert.match(THEME_COLOR.light, /^#[0-9a-f]{6}$/)
  })

  it('the light theme only overrides tokens the dark base defines', () => {
    const base = names(rule(css('app/[lang]/globals.css'), ':root'))
    const light = names(rule(css('styles/theme-light.css'), ":root[data-theme='light']"))
    const stray = [...light].filter((n) => !base.has(n) && !n.startsWith('--p-'))
    assert.deepEqual(stray, [], `defined in the light theme but not in :root: ${stray.join(', ')}`)
  })

  it('the dark islands reset every colour token the light theme changes', () => {
    const light = names(rule(css('styles/theme-light.css'), ":root[data-theme='light']"))
    const src = css('styles/theme-light.css')
    const island = names(src.slice(src.indexOf('GEN:islands'), src.indexOf('END:islands')))
    // the pale text colours too (a badge on a picture reads them): only --surface-rgb is meant to follow the page
    const missing = [...light].filter((n) => n !== '--surface-rgb' && !island.has(n))
    assert.deepEqual(missing, [], `not reset inside the dark islands: ${missing.join(', ')}`)
  })
})
