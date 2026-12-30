import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { verifiedCrawler } from '../src/lib/crawler'

describe('verifiedCrawler', () => {
  it('does not take an address for a search engine whose name is another domain', async () => {
    assert.equal(await verifiedCrawler('127.0.0.1', ['googlebot.com']), false)
    assert.equal(await verifiedCrawler('192.0.2.1', ['googlebot.com']), false)
  })
})
