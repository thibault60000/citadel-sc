import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { englishQuery, LEGACY_ANCHORS } from '../src/lib/legacy-urls'
import { LEGACY_PAGES } from '../src/lib/legacy-routes'
import { SECTION_BOOT } from '../src/lib/section-scroll'
import { GUIDES } from '../src/lib/guides/content'

const english = (page: string, query: string) => englishQuery(page, new URLSearchParams(query))?.toString() ?? null

describe('English addresses', () => {
  it('renames the French parameters and their values', () => {
    assert.equal(english('/ships', 'vue=lignes&tri=-price&q=cutlass'), 'view=table&order=-price&q=cutlass')
    assert.equal(english('/trade', 'statut=illegal&sort=marge'), 'status=illegal&sort=margin')
    assert.equal(english('/minerals', 'sort=prix&vue=compact'), 'sort=price&view=compact')
    assert.equal(english('/mining/gear', 'effet=window&vehicule=roc&type=tetes-s1'), 'effect=window&vehicle=roc&type=heads-s1')
    assert.equal(english('/crafting', 'plans=mes'), 'plans=mine')
    assert.equal(english('/crafting', 'cat=armes-vaisseau&get=contrat'), 'cat=ship-weapons&get=contract')
    assert.equal(english('/contracts', 'ev=tous&type=Chasse+%C3%A0+la+prime'), 'ev=all&type=Bounty+Hunter')
    assert.equal(english('/wikelo', 'cat=vaisseaux'), 'cat=ships')
    assert.equal(english('/play', 'lvl=debutant&a=minage-pied&g=farm'), 'lvl=beginner&a=hand-mining&g=farm')
    assert.equal(english('/contracts/reputations', 'echelle=Hauling'), 'scope=Hauling')
    assert.equal(english('/', 'accueil=site'), 'home=site')
    assert.equal(english('/account', 'retour=%2Fships'), 'back=%2Fships')
  })
  it('moves the armor list’s sets / pieces switch out of the way of the layout', () => {
    assert.equal(english('/gear', 'view=pieces&vue=lignes&piece=core'), 'show=pieces&view=table&piece=core')
    assert.equal(english('/weapons', 'view=pieces'), 'show=pieces')
  })
  it('keeps the English name when a link carries both', () => {
    assert.equal(english('/ships', 'vue=lignes&view=cards'), 'view=cards')
  })
  it('leaves an English address alone', () => {
    assert.equal(english('/ships', 'view=table&order=-price'), null)
    assert.equal(english('/routes', 'ship=caterpillar&at=Stanton%2FHurston'), null)
    assert.equal(english('/', ''), null)
    // a value that is a French word on another page only
    assert.equal(english('/ships', 'sort=prix'), null)
  })
  it('sends the French guide slugs to the English ones', () => {
    const slugs = new Set(GUIDES.map((g) => g.slug))
    for (const [from, to] of LEGACY_PAGES.filter(([f]) => f.startsWith('/guides/') && !['/guides/blindage', '/guides/raccourcis'].includes(f)))
      assert.ok(slugs.has(to.replace('/guides/', '')), `${from} -> ${to}`)
    for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/)
  })
  it('names every legacy anchor in English', () => {
    for (const to of Object.values(LEGACY_ANCHORS)) assert.match(to, /^[a-z0-9-]+$/)
  })
  it('has a boot script the browser can run', () => {
    assert.doesNotThrow(() => new Function(SECTION_BOOT))
  })
})
