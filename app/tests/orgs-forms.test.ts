import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { normalizeDiscord, normalizeUrl, urlProblem } from '../src/components/orgs/form-kit'
import { suggestTag } from '../src/components/orgs/org-form'
import { inviteCode } from '../src/components/orgs/join-code'

describe('organisations: the forms help as the player types', () => {
  it('suggests a tag from the name', () => {
    assert.equal(suggestTag('Escadron Nyx'), 'EN')
    assert.equal(suggestTag('Les Veilleurs de Pyro'), 'VP')
    assert.equal(suggestTag('Étoile'), 'ETOI')
    assert.equal(suggestTag('   '), '')
  })
  it('completes and checks the links', () => {
    assert.equal(normalizeUrl('mon-orga.fr'), 'https://mon-orga.fr')
    assert.equal(normalizeUrl('http://a.b'), 'http://a.b')
    assert.equal(normalizeDiscord('aBc12'), 'https://discord.gg/aBc12')
    assert.equal(normalizeDiscord('discord.gg/xyz'), 'https://discord.gg/xyz')
    assert.equal(urlProblem(''), null)
    assert.equal(urlProblem('localhost'), 'url')
    assert.equal(urlProblem('mon-orga.fr'), null)
    assert.equal(urlProblem('https://example.com/x', true), 'discord')
    assert.equal(urlProblem('discord.gg/abc', true), null)
  })
  it('reads an invitation code alone or in its link', () => {
    assert.equal(inviteCode('https://www.citadelsc.com/en/orgs/join/ab12cd34'), 'AB12CD34')
    assert.equal(inviteCode(' AB12CD34 '), 'AB12CD34')
    assert.equal(inviteCode('hello world'), null)
  })
})
