import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement as h, Suspense, use, useMemo, type ReactNode } from 'react'
import { renderToReadableStream } from 'react-dom/server'
import { I18nProvider, useT } from '../src/i18n/client'
import { LANGS, LANG_INFO, type Lang } from '../src/i18n/config'
import { currentLang, intlLocale, t } from '../src/i18n/runtime'

// the server draws several pages at once: each keeps its own language, even when it resumes after a wait
const TEXT = 'À moi'
const catalogs = Object.fromEntries(LANGS.filter((l) => l !== 'fr').map((l) => [l, { [TEXT]: `mine-${l}` }]))
const expected = (l: Lang) => (l === 'fr' ? TEXT : `mine-${l}`)

function Words({ wait }: { wait?: Promise<void> }): ReactNode {
  if (wait) use(wait)
  const tr = useT()
  const inMemo = useMemo(() => t(TEXT), [])
  return [tr(TEXT), t(TEXT), inMemo, currentLang(), intlLocale()].join('|')
}

async function render(lang: Lang, wait: Promise<void>): Promise<string[]> {
  const page = h(I18nProvider, { lang, version: '', children: null }, h('p', null, h(Words)), h(Suspense, { fallback: null }, h('p', null, h(Words, { wait }))))
  const html = await new Response(await renderToReadableStream(page)).text()
  // a resumed text ends with an empty comment
  return [...html.replaceAll('<!-- -->', '').matchAll(/<p>(.*?)<\/p>/g)].map((m) => m[1])
}

describe('i18n server rendering', () => {
  it('keeps every page in its language when all five are drawn together', async (ctx) => {
    // React's development warning about reading a context inside useMemo
    ctx.mock.method(console, 'error', () => {})
    Object.assign(globalThis, { __lcCatalogs: catalogs })
    let release = () => {}
    const wait = new Promise<void>((r) => (release = r))
    const pages = LANGS.map((l) => render(l, wait))
    setTimeout(release, 20)
    const got = await Promise.all(pages)
    LANGS.forEach((l, i) => {
      const line = [expected(l), expected(l), expected(l), l, LANG_INFO[l].intl].join('|')
      assert.deepEqual(got[i], [line, line], l)
    })
  })
})
