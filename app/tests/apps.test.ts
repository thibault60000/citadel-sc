import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { APPS, appOf, appsOf, DEFAULT_PINS, SECTORS } from '../src/lib/apps'

// pages reached another way: the header, the footer, « À moi », a button of their parent page, or kept private
const ELSEWHERE = [
  '/',
  '/account',
  '/admin',
  '/changelog',
  '/crafting/inventory',
  '/credits',
  '/dashboard',
  '/fleet/share',
  '/leaks',
  '/legal',
  '/mockups',
  '/orgs/new',
  '/privacy',
  '/search',
  '/terms',
  '/tracker',
  '/users',
]

function pages(dir: string, at = ''): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return e.name.startsWith('[') || e.name === 'static' ? [] : pages(path.join(dir, e.name), `${at}/${e.name}`)
    return e.name === 'page.tsx' && !/redirect\(/.test(fs.readFileSync(path.join(dir, e.name), 'utf8')) ? [at || '/'] : []
  })
}

describe('navigation catalogue', () => {
  it('lists every page of the site', () => {
    const known = new Set([...APPS.map((a) => a.href), ...ELSEWHERE])
    const lost = pages(path.join(process.cwd(), 'src/app/[lang]/(site)')).filter((p) => !known.has(p))
    assert.deepEqual(lost, [], `not in lib/apps.ts, nobody can find them: ${lost.join(', ')}`)
  })

  it('places each page once, and the home picks and default favourites exist', () => {
    const hrefs = APPS.map((a) => a.href)
    assert.equal(new Set(hrefs).size, hrefs.length)
    for (const s of SECTORS) {
      const own = appsOf(s).map((a) => a.href)
      for (const h of s.home) assert.ok(own.includes(h), `${h} is not in ${s.id}`)
    }
    for (const h of DEFAULT_PINS) assert.ok(hrefs.includes(h), h)
  })

  it('finds the page and category of an address', () => {
    assert.equal(appOf('/contracts/scenarios', null)?.href, '/contracts/scenarios')
    assert.equal(appOf('/contracts/abc', null)?.href, '/contracts')
    assert.equal(appOf('/guides/pledges', null)?.sector.id, 'boutique')
    assert.equal(appOf('/gear', 'weapon')?.href, '/weapons')
    assert.equal(appOf('/', null), undefined)
  })
})
