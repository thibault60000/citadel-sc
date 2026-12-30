import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { langOfPath, localePath, pickLang, stripLang } from '../src/i18n/config'
import { fill, translate, setSource } from '../src/i18n/runtime'

describe('i18n', () => {
  it('picks the browser language among ours, by preference', () => {
    assert.equal(pickLang('de-CH,de;q=0.9,en;q=0.8'), 'de')
    assert.equal(pickLang('pt-BR,pt;q=0.9,es;q=0.5'), 'es')
    assert.equal(pickLang('ja,zh;q=0.9'), null)
    assert.equal(pickLang('en;q=0.2,it;q=0.8'), 'it')
    assert.equal(pickLang(null), null)
  })

  it('puts the language in an address of the site, and only there', () => {
    assert.equal(localePath('fr', '/ships'), '/ships')
    assert.equal(localePath('en', '/ships?view=table'), '/en/ships?view=table')
    assert.equal(localePath('de', '/'), '/de')
    assert.equal(localePath('de', '/?q=1'), '/de?q=1')
    assert.equal(localePath('it', '/en/ships'), '/it/ships')
    assert.equal(localePath('fr', '/en/ships'), '/ships')
    assert.equal(localePath('en', '/api/search'), '/api/search')
    assert.equal(localePath('en', '/img/abc.webp'), '/img/abc.webp')
    assert.equal(localePath('en', 'https://example.com/x'), 'https://example.com/x')
    assert.equal(localePath('en', '#ancre'), '#ancre')
  })

  it('reads the language of an address', () => {
    assert.equal(langOfPath('/en/ships'), 'en')
    assert.equal(langOfPath('/ships'), 'fr')
    assert.equal(langOfPath('/entree-secrete'), 'fr')
    assert.equal(stripLang('/es'), '/')
    assert.equal(stripLang('/es/routes?x=1'), '/routes?x=1')
  })

  it('fills variables and falls back to the french', () => {
    setSource({ lang: () => 'de', lookup: (_l, s) => ({ '{n} vaisseaux': '{n} Schiffe' })[s] })
    assert.equal(translate('de', '{n} vaisseaux', { n: 3 }), '3 Schiffe')
    assert.equal(translate('de', 'Pas traduit'), 'Pas traduit')
    assert.equal(translate('fr', '{n} vaisseaux', { n: 2 }), '2 vaisseaux')
    assert.equal(fill('{a} et {b}', { a: 1 }), '1 et {b}')
  })

  it('every translation keeps the variables of its french text', () => {
    const dir = path.join(process.cwd(), 'src', 'i18n', 'messages')
    const vars = (s: string) =>
      [...s.matchAll(/\{(\w+)\}/g)]
        .map((m) => m[1])
        .sort()
        .join(',')
    for (const f of fs.readdirSync(dir).filter((x) => /^(ui|content)\.\w+\.json$/.test(x))) {
      const catalog = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Record<string, string>
      const bad = Object.entries(catalog).filter(([fr, tr]) => vars(fr) !== vars(tr))
      assert.deepEqual(bad.slice(0, 5), [], `${f}: variables différentes`)
    }
  })
})

describe('i18n spaces', () => {
  it('finds a text written with spaces around it', () => {
    setSource({ lang: () => 'en', lookup: (_l, s) => ({ 'achat dès {price},': 'buy from {price},' })[s] })
    assert.equal(translate('en', 'achat dès {price}, ', { price: 3 }), 'buy from 3, ')
  })
})
