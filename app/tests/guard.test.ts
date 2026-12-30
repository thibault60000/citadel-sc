import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { APP_HEADER, appSignature, canonical, SIG_HEADER, TIME_HEADER } from 'citadelle-app/core/lib/sign'
import {
  addressKey,
  appCall,
  ban,
  isBanned,
  longVerdict,
  botVerdict,
  bucketOf,
  compileRules,
  hotlinked,
  isPaced,
  OPEN_PATHS,
  overLimit,
  rateVerdict,
  sameSecret,
} from '../src/lib/guard'

// sample lists: the real ones are site settings of the data repository, tested there
const RULES = compileRules({
  refuses: ['BadBot', 'Hoover-Extended'],
  mesures: ['ReaderBot', 'Hoover(?!-Extended)'],
  scripts: ['\\bcurl\\/', 'python-requests', 'HeadlessChrome'],
  bienvenus: ['Googlebot', 'Discordbot', 'facebookexternalhit', 'WhatsApp', 'TelegramBot', 'Cardyb', 'Mastodon'],
})

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'

describe('botVerdict', () => {
  it('lets people and welcome agents in', () => {
    assert.equal(botVerdict(CHROME, RULES).allow, true)
    assert.equal(botVerdict('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', RULES).allow, true)
    assert.equal(botVerdict('Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)', RULES).allow, true)
  })
  it('turns away refused agents, scripts, headless browsers and empty agents', () => {
    for (const ua of [
      'Mozilla/5.0 (compatible; BadBot/1.0)',
      'python-requests/2.32.3',
      'curl/8.7.1',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/141.0.0.0 Safari/537.36',
      '',
    ])
      assert.equal(botVerdict(ua, RULES).allow, false, ua)
  })
  it('lets the link previews of the chat apps in, and opens them the share pictures', () => {
    for (const ua of [
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      'WhatsApp/2.23.20.0 A',
      'TelegramBot (like TwitterBot)',
      'Mozilla/5.0 (compatible; Bluesky Cardyb/1.1; +mailto:support@bsky.app)',
      'http.rb/5.1.1 (Mastodon/4.3.0; +https://mastodon.social/)',
    ])
      assert.equal(botVerdict(ua, RULES).allow, true, ua)
    assert.equal(OPEN_PATHS.test('/og/echo-fr.png'), true)
    assert.equal(OPEN_PATHS.test('/robots.txt'), true)
    assert.equal(OPEN_PATHS.test('/ships'), false)
  })
  it('keeps a paced agent apart from its refused twin', () => {
    assert.equal(botVerdict('Mozilla/5.0 (compatible; Hoover/0.1)', RULES).allow, true)
    assert.equal(botVerdict('Hoover-Extended/0.1', RULES).allow, false)
    assert.equal(isPaced('Mozilla/5.0; ReaderBot/1.0', RULES), true)
    assert.equal(isPaced(CHROME, RULES), false)
  })
  it('lets everybody in without lists', () => {
    const none = compileRules({})
    assert.equal(botVerdict('curl/8.7.1', none).allow, true)
    assert.equal(botVerdict('', none).allow, false)
  })
})

describe('rateVerdict', () => {
  it('pauses an address past its pace, each kind of request on its own', () => {
    const t = 1_000_000
    for (let i = 0; i < 60; i += 1) assert.equal(rateVerdict('1.2.3.4', 'api', t + i).allow, true)
    const over = rateVerdict('1.2.3.4', 'api', t + 61)
    assert.equal(over.allow, false)
    assert.equal(!over.allow && over.status, 429)
    assert.equal(rateVerdict('1.2.3.4', 'page', t + 62).allow, true)
    assert.equal(rateVerdict('5.6.7.8', 'api', t + 62).allow, true)
    // a minute later the window is free again
    assert.equal(rateVerdict('1.2.3.4', 'api', t + 61_000).allow, true)
  })
  it('counts wrong passwords only when asked', () => {
    const t = 2_000_000
    for (let i = 0; i < 8; i += 1) rateVerdict('9.9.9.9', 'login', t + i)
    assert.equal(overLimit('9.9.9.9', 'login', t + 10), true)
    assert.equal(overLimit('9.9.9.8', 'login', t + 10), false)
  })
  it('sorts requests by kind', () => {
    assert.equal(bucketOf('/img/p0123456789abcdef', false), 'img')
    assert.equal(bucketOf('/api/status', false), 'api')
    assert.equal(bucketOf('/api/de/desktop', false), 'bundle')
    assert.equal(bucketOf('/api/de/desktop/info', false), 'api')
    assert.equal(bucketOf('/api/orgs/escadron-nyx/image', false), 'img')
    assert.equal(bucketOf('/api/orgs/escadron-nyx', false), 'api')
    assert.equal(bucketOf('/ships', true), 'prefetch')
    assert.equal(bucketOf('/ships', false), 'page')
  })
})

describe('hotlinked', () => {
  it('refuses pictures asked by another site, keeps direct and own requests', () => {
    assert.equal(hotlinked('/img/p0123456789abcdef', 'cross-site', 'https://other.example/', 'www.citadelsc.com'), true)
    assert.equal(hotlinked('/img/p0123456789abcdef', null, 'https://other.example/page', 'www.citadelsc.com'), true)
    assert.equal(hotlinked('/img/p0123456789abcdef', 'same-origin', 'https://www.citadelsc.com/ships', 'www.citadelsc.com'), false)
    assert.equal(hotlinked('/img/p0123456789abcdef', 'none', null, 'www.citadelsc.com'), false)
    assert.equal(hotlinked('/ships', 'cross-site', 'https://other.example/', 'www.citadelsc.com'), false)
  })
})

describe('sameSecret', () => {
  it('matches equal secrets only', () => {
    assert.equal(sameSecret('abc', 'abc'), true)
    assert.equal(sameSecret('abc', 'abd'), false)
    assert.equal(sameSecret('abc', 'abcd'), false)
    assert.equal(sameSecret(null, 'abc'), false)
    assert.equal(sameSecret('abc', undefined), false)
  })
})

describe('appCall', () => {
  const KEY = 'sample-key'
  const NOW = 1_800_000_000_000
  const t = NOW / 1000
  const call = async (address: string, opts: { key?: string; time?: number; version?: string | null } = {}) => {
    const url = new URL(address, 'https://example.com')
    const time = opts.time ?? t
    const h = new Headers({ [TIME_HEADER]: String(time) })
    if (opts.version !== null) h.set(APP_HEADER, opts.version ?? '0.9.0')
    h.set(SIG_HEADER, await appSignature(opts.key ?? KEY, time, canonical(url.pathname, url.searchParams)))
    return appCall(url, h, [KEY, 'older-key'], NOW)
  }

  it('opens the signed data, sheets and search to the app, nothing else', async () => {
    assert.equal(await call('/api/fr/desktop'), true)
    assert.equal(await call('/api/de/search?q=arrow&t=ships'), true)
    assert.equal(await call('/api/en/desktop/info?href=%2Fships%2Farrow'), true)
    assert.equal(await call('/api/fr/desktop/other'), false)
    assert.equal(await call('/api/account/data'), false)
    assert.equal(await call('/api/fr/compare/armes'), false)
    assert.equal(await call('/api/fr/desktop', { version: null }), false)
  })

  it('refuses a forged, stale or replayed-elsewhere signature', async () => {
    assert.equal(await call('/api/fr/desktop', { key: 'guessed' }), false)
    assert.equal(await call('/api/fr/desktop', { key: 'older-key' }), true)
    assert.equal(await call('/api/fr/desktop', { time: t - 3600 }), false)
    const url = new URL('https://example.com/api/fr/desktop')
    const h = new Headers({ [APP_HEADER]: '0.9.0', [TIME_HEADER]: String(t), [SIG_HEADER]: await appSignature(KEY, t, '/api/en/desktop') })
    assert.equal(await appCall(url, h, [KEY], NOW), false)
    assert.equal(await appCall(url, new Headers({ [APP_HEADER]: '0.9.0' }), [KEY], NOW), false)
  })

  it('signs the parameters, whatever their order or encoding', async () => {
    const h = new Headers({ [APP_HEADER]: '0.9.0', [TIME_HEADER]: String(t) })
    h.set(SIG_HEADER, await appSignature(KEY, t, canonical('/api/fr/search', new URLSearchParams({ q: "l'arrow", t: 'ships' }))))
    assert.equal(await appCall(new URL("https://example.com/api/fr/search?t=ships&q=l'arrow"), h, [KEY], NOW), true)
    assert.equal(await appCall(new URL('https://example.com/api/fr/search?t=ships&q=l%27arrow'), h, [KEY], NOW), true)
    assert.equal(await appCall(new URL('https://example.com/api/fr/search?t=ships&q=other'), h, [KEY], NOW), false)
  })

  it('leaves the latest version open to an old app, and nothing open without a key', async () => {
    assert.equal(await appCall(new URL('https://example.com/api/it/desktop/latest'), new Headers({ [APP_HEADER]: '0.4.0' }), [], NOW), true)
    const signed = new Headers({ [APP_HEADER]: '0.9.0', [TIME_HEADER]: String(t), [SIG_HEADER]: await appSignature(KEY, t, '/api/fr/desktop') })
    assert.equal(await appCall(new URL('https://example.com/api/fr/desktop'), signed, [], NOW), false)
  })
})

describe('longVerdict', () => {
  const LIMITS = { page: { heure: 3, jour: 5 } }
  const H = 3600_000

  it('shuts out an address past the hour, then lets it back the next hour', () => {
    const t = 1_900_000_000_000
    for (let i = 0; i < 3; i += 1) assert.equal(longVerdict('10.0.0.1', 'page', t + i, LIMITS).allow, true)
    const v = longVerdict('10.0.0.1', 'page', t + 10, LIMITS)
    assert.equal(v.allow, false)
    assert.equal(!v.allow && v.retryAfter, 3600)
    assert.equal(longVerdict('10.0.0.2', 'page', t + 10, LIMITS).allow, true)
    assert.equal(longVerdict('10.0.0.1', 'page', t + H, LIMITS).allow, true)
  })

  it('keeps the day count across hours', () => {
    const t = 1_910_000_000_000
    for (let i = 0; i < 5; i += 1) assert.equal(longVerdict('10.0.0.3', 'page', t + i * H, LIMITS).allow, true)
    assert.equal(longVerdict('10.0.0.3', 'page', t + 5 * H, LIMITS).allow, false)
    assert.equal(longVerdict('10.0.0.3', 'page', t + 24 * H, LIMITS).allow, true)
  })

  it('leaves a pace without long limits alone', () => {
    for (let i = 0; i < 10; i += 1) assert.equal(longVerdict('10.0.0.4', 'img', 1_920_000_000_000, LIMITS).allow, true)
  })
})

describe('addressKey', () => {
  it('counts an IPv6 visitor as their /64, an IPv4 one as the address', () => {
    assert.equal(addressKey('203.0.113.7'), '203.0.113.7')
    assert.equal(addressKey('::ffff:203.0.113.7'), '203.0.113.7')
    assert.equal(addressKey('2001:db8:1:2:aaaa:bbbb:cccc:dddd'), '2001:db8:1:2::/64')
    assert.equal(addressKey('2001:db8:1:2::1'), '2001:db8:1:2::/64')
    assert.equal(addressKey('2001:0DB8:0001:0002::ffff'), '2001:db8:1:2::/64')
    assert.equal(addressKey('2001:db8::1'), '2001:db8:0:0::/64')
    assert.notEqual(addressKey('2001:db8:1:3::1'), addressKey('2001:db8:1:2::1'))
  })
})

describe('ban', () => {
  it('shuts an address out a day', () => {
    const t = 1_930_000_000_000
    assert.equal(isBanned('198.51.100.9', t), false)
    ban('198.51.100.9', t)
    assert.equal(isBanned('198.51.100.9', t + 3600_000), true)
    assert.equal(isBanned('198.51.100.10', t + 3600_000), false)
    assert.equal(isBanned('198.51.100.9', t + 86_400_000), false)
  })
})
