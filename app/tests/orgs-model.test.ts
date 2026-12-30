import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cleanLink, cleanRequirements, cleanSlots, cleanTag, cleanUrl, linkSlug, requestGroup, slugify } from '../src/lib/orgs/model'

describe('organisations: what a member types', () => {
  it('keeps only links inside the site', () => {
    assert.deepEqual(cleanLink({ k: 'ship', t: ' Prospector ', h: '/ships/misc-prospector', i: '/img/p01' }), {
      k: 'ship',
      t: 'Prospector',
      h: '/ships/misc-prospector',
      i: '/img/p01',
    })
    assert.equal(cleanLink({ k: 'ship', t: 'x', h: '//evil.example/ships' }), null)
    assert.equal(cleanLink({ k: 'ship', t: 'x', h: 'https://evil.example' }), null)
    assert.equal(cleanLink({ k: 'nope', t: 'x', h: '/ships/a' }), null)
    assert.equal(cleanLink({ k: 'ship', t: 'x', h: '/ships/a', i: 'javascript:alert(1)' })?.i, null)
  })
  it('reads the ship or blueprint behind a link', () => {
    assert.equal(linkSlug({ k: 'ship', t: 'P', h: '/ships/misc-prospector', i: null }, 'ship'), 'misc-prospector')
    assert.equal(linkSlug({ k: 'blueprint', t: 'A03', h: '/crafting/a03-sniper-rifle?x=1', i: null }, 'blueprint'), 'a03-sniper-rifle')
    assert.equal(linkSlug({ k: 'ore', t: 'Q', h: '/minerals/q', i: null }, 'ship'), null)
  })
  it('accepts https sites and Discord invitations only', () => {
    assert.equal(cleanUrl('example.org/nyx'), 'https://example.org/nyx')
    assert.equal(cleanUrl('javascript:alert(1)'), null)
    assert.equal(cleanUrl('https://discord.gg/abc', true), 'https://discord.gg/abc')
    assert.equal(cleanUrl('https://evil.example/discord.gg', true), null)
    assert.equal(cleanUrl(''), null)
  })
  it('makes tags and addresses', () => {
    assert.equal(cleanTag(' nyx-42! '), 'NYX42')
    assert.equal(cleanTag('abcdefghij'), 'ABCDEF')
    assert.equal(slugify('Escadron Nyx — Été'), 'escadron-nyx-ete')
    assert.equal(slugify('!!!'), 'orga')
  })
  it('cleans prerequisites and slots', () => {
    const req = cleanRequirements([
      { type: 'ship', link: { k: 'ship', t: 'MOLE', h: '/ships/argo-mole' }, note: 'ou Prospector' },
      { type: 'gear', note: '' },
      'x',
    ])
    assert.equal(req.length, 1)
    assert.equal(req[0].link?.i, null)
    const slots = cleanSlots([{ id: 's1', name: 'Mineurs', size: 3 }, { id: 's1', name: 'Escorte', size: 999 }, { name: '' }])
    assert.equal(slots.length, 2)
    assert.notEqual(slots[0].id, slots[1].id)
    assert.equal(slots[1].size, 200)
  })
  it('sorts requests by what they ask', () => {
    assert.equal(requestGroup('ore'), 'ore')
    assert.equal(requestGroup('part'), 'part')
    assert.equal(requestGroup('blueprint'), 'craft')
    assert.equal(requestGroup(undefined), 'other')
  })
})
