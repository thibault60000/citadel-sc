import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { pageProps, pageType } from '../src/lib/analytics/page'

describe('pageType', () => {
  it('counts every sheet of a kind together', () => {
    assert.equal(pageType('/'), '/')
    assert.equal(pageType('/ships'), '/ships')
    assert.equal(pageType('/ships/drak-cutlass-black'), '/ships/:fiche')
    assert.equal(pageType('/mining/gear'), '/mining/gear')
    assert.equal(pageType('/mining/gear/lawson-mining-laser'), '/mining/gear/:fiche')
    assert.equal(pageType('/events/guide/rsi-discovery-month'), '/events/guide/:fiche')
    assert.equal(pageType('/events/past/supply-or-die'), '/events/past/:fiche')
    assert.equal(pageType('/guides/shortcuts'), '/guides/shortcuts')
  })
  it('names the app and the filters of a page', () => {
    const p = pageProps('/gear', new URLSearchParams('kind=weapon&q=p4&_rsc=x'))
    assert.equal(p.app, 'Armes')
    assert.deepEqual(p.filters, ['kind', 'q'])
  })
})
