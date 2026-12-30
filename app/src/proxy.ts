import { NextResponse, type NextRequest } from 'next/server'
import {
  addressKey,
  appCall,
  ban,
  botVerdict,
  bucketOf,
  hotlinked,
  isBanned,
  isPaced,
  isWelcome,
  longVerdict,
  OPEN_PATHS,
  rateVerdict,
  trapPaths,
  type Verdict,
} from '@/lib/guard'
import { verifiedCrawler } from '@/lib/crawler'
import { rootFile } from '@/lib/site-rules'
import { OWNER_PATH, PRIVATE_PATH } from '@/lib/private'
import {
  CDN_CACHE,
  CDN_PAGES,
  COMPACT_COOKIE,
  COMPACT_LISTS,
  STATIC_LISTS,
  TABLE_CHOICE,
  STATIC_PREFIX,
  THREE_LISTS,
  VIEW_COOKIE,
  VIEW_LISTS,
} from '@/lib/static-lists'
import { DASH_PATH, HOME_BOARD, HOME_COOKIE } from '@/lib/dashboard/model'
import { newShipPath } from '@/lib/ships/url'
import { englishQuery } from '@/lib/legacy-urls'
import { DEFAULT_LANG, LANG_COOKIE, isLang, langOfPath, pickLang, type Lang } from '@/i18n/config'

const MFD_PROD_HOST = (process.env.MFD_HOST ?? 'mfd.citadelsc.com').toLowerCase()
const MAIN_SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.citadelsc.com').replace(/\/$/, '')
const MAIN_SITE_HOST = (() => {
  try {
    return new URL(MAIN_SITE_ORIGIN).hostname.toLowerCase()
  } catch {
    return 'www.citadelsc.com'
  }
})()

function hostNameOf(h: Headers): string {
  const raw = (h.get('x-forwarded-host') ?? h.get('host') ?? '').split(',')[0].trim().toLowerCase()
  return raw.replace(/:\d+$/, '')
}

function isMfdHost(host: string): boolean {
  return host === MFD_PROD_HOST || host === 'mfd.localhost'
}

// guards every request (src/lib/guard.ts): unwanted agents out, a pause for whoever asks too fast, pictures
// for the site's own pages only. Private pages stay invisible without the role (src/lib/private.ts)

// plain text in the visitor's language (address prefix, else their choice), no page to draw
const REFUSED: Record<Lang, [string, string]> = {
  fr: ['Trop de requêtes, réessaie dans un instant.', 'Accès refusé.'],
  en: ['Too many requests, try again in a moment.', 'Access denied.'],
  de: ['Zu viele Anfragen, versuch es gleich noch einmal.', 'Zugriff verweigert.'],
  es: ['Demasiadas solicitudes, vuelve a intentarlo en un momento.', 'Acceso denegado.'],
  it: ['Troppe richieste, riprova tra un attimo.', 'Accesso negato.'],
}
const refuse = (v: Exclude<Verdict, { allow: true }>, lang: Lang) =>
  new NextResponse(REFUSED[lang][v.status === 429 ? 0 : 1], {
    status: v.status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
      ...(v.retryAfter ? { 'retry-after': String(v.retryAfter) } : {}),
    },
  })

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  const h = request.headers
  const ip = (h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0] ?? '').trim() || 'local'
  const chosenLang = request.cookies.get(LANG_COOKIE)?.value
  const refusalLang = langOfPath(path) !== DEFAULT_LANG ? langOfPath(path) : isLang(chosenLang) ? chosenLang : DEFAULT_LANG
  // the relay checks its own token; the files that say what is allowed stay open to all
  if (!path.startsWith('/api/relay') && !OPEN_PATHS.test(path)) {
    const ua = h.get('user-agent') ?? ''
    // an IPv6 visitor counts as their /64 (src/lib/guard.ts addressKey)
    const who = addressKey(ip)
    // a run on this machine (next start, QA): no address header, or Next's own loopback one
    const local = ip === 'local' || ip === '127.0.0.1' || ip === '::1'
    if (isBanned(who)) return refuse({ allow: false, status: 403, reason: 'piège' }, refusalLang)
    const bot = botVerdict(ua)
    if (!bot.allow) return refuse(bot, refusalLang)
    // the crawler trap: a checked search engine is never shut out, nor a local run
    if (trapPaths().includes(path)) {
      if (!local && !(isWelcome(ua) && (await verifiedCrawler(ip)))) ban(who)
      return new NextResponse(null, { status: 404, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } })
    }
    if (hotlinked(path, h.get('sec-fetch-site'), h.get('referer'), h.get('host'))) return refuse({ allow: false, status: 403, reason: 'hotlink' }, refusalLang)
    // data apis answer the site's own pages only; a browser marks those calls same-origin, a script must forge it.
    // exceptions: sign-in routes (the return from Discord comes from another site), the public game status (not every
    // browser or test tool marks that call) and the desktop app (src/lib/guard.ts appCall)
    if (
      path.startsWith('/api/') &&
      !path.startsWith('/api/auth/') &&
      path !== '/api/status' &&
      h.get('sec-fetch-site') !== 'same-origin' &&
      !(await appCall(request.nextUrl, h))
    )
      return refuse({ allow: false, status: 403, reason: 'api' }, refusalLang)
    const prefetch = Boolean(h.get('next-router-prefetch') || /prefetch/i.test(h.get('sec-purpose') ?? h.get('purpose') ?? ''))
    const bucket = isPaced(ua) ? 'paced' : bucketOf(path, prefetch)
    const rate = rateVerdict(who, bucket)
    if (!rate.allow) return refuse(rate, refusalLang)
    // the hour's and the day's pace (src/lib/guard.ts longVerdict); a real search engine goes on reading.
    // A local run has no long pace
    const long = local ? rate : longVerdict(who, bucket)
    if (!long.allow && !(isWelcome(ua) && (await verifiedCrawler(ip)))) return refuse(long, refusalLang)
  }
  // "/ships/" -> "/ships"; Next.js no longer does it since next.config.ts keeps the trailing slash of PostHog's paths
  if (path.length > 1 && path.endsWith('/')) {
    return NextResponse.redirect(new URL(`${path.replace(/\/+$/, '') || '/'}${request.nextUrl.search}`, request.url), 308)
  }
  const file = OPEN_PATHS.test(path) ? rootFile(path) : null
  if (file) return new NextResponse(file.body, { headers: { 'content-type': file.type, 'cache-control': 'public, max-age=3600' } })
  // the apis, the pictures and the files of public/ (sw.js, og/…) have no language
  if (/^\/(api|img)(\/|$)/.test(path) || OPEN_PATHS.test(path) || /\.[a-z0-9]{2,8}$/i.test(path)) return NextResponse.next()
  return localized(request, path)
}

// French has no prefix, the others do (src/i18n/config.ts). A page asked without a prefix goes to the visitor's
// language when not French, their cookie choice, else their browser's on a first visit. Pages live under /[lang],
// so "/ships" is served by /fr/ships
async function localized(request: NextRequest, fullPath: string) {
  const prefix = fullPath.match(/^\/(fr|en|de|es|it)(?=\/|$)/)?.[1]
  const path = prefix ? fullPath.slice(prefix.length + 1) || '/' : fullPath
  const chosen = request.cookies.get(LANG_COOKIE)?.value
  // "/fr/ships" is "/ships": one address per page, and the visitor now wants French
  if (prefix === 'fr') return withLang(NextResponse.redirect(new URL(`${path}${request.nextUrl.search}`, request.url), 308), 'fr', chosen)
  const lang: Lang = isLang(prefix) ? prefix : DEFAULT_LANG
  if (!prefix && request.method === 'GET') {
    // the robots, and the apps that preview a shared link (WhatsApp, Facebook, iMessage…), get the page asked
    const bot =
      /bot|crawl|spider|slurp|preview|lighthouse|facebookexternalhit|facebot|whatsapp|telegram|skypeuripreview|embedly|iframely|cardyb|vkshare|pinterest|mastodon|quora link|outbrain|nuzzel|w3c_validator/i.test(
        request.headers.get('user-agent') ?? '',
      )
    const wanted = isLang(chosen) ? chosen : bot ? null : pickLang(request.headers.get('accept-language'))
    if (wanted && wanted !== DEFAULT_LANG && !PRIVATE_PATH.test(path)) {
      const res = NextResponse.redirect(new URL(`/${wanted}${path === '/' ? '' : path}${request.nextUrl.search}`, request.url), 307)
      res.headers.set('cache-control', 'private, no-store')
      return res
    }
  }
  const res = await route(request, path, lang)
  return prefix ? withLang(res, lang, chosen) : res
}

// remember the language of a page opened in it (a shared /en/ link), so the next pages follow
function withLang(res: NextResponse, lang: Lang, chosen: string | undefined) {
  if (chosen !== lang) res.cookies.set(LANG_COOKIE, lang, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
  return res
}

async function route(request: NextRequest, path: string, lang: Lang) {
  const base = lang === DEFAULT_LANG ? '' : `/${lang}`
  const inside = (p: string) => new URL(`/${lang}${p === '/' ? '' : p}${request.nextUrl.search}`, request.url)
  const host = hostNameOf(request.headers)

  // Dedicated Citadelle MFD subdomain (mfd.citadelsc.com / mfd.localhost):
  // "/" serves the standalone MFD landing page, "/download" streams the installer, "/telemetry" serves the guide,
  // and encyclopedia paths redirect cleanly to www.citadelsc.com to avoid duplicate indexing.
  if (isMfdHost(host)) {
    if (path === '/') return NextResponse.rewrite(inside('/mfd'))
    if (path === '/mfd' || path === '/companion') {
      return NextResponse.redirect(new URL(`${base || '/'}${request.nextUrl.search}`, request.url), 308)
    }
    if (path === '/patch-notes' || path === '/changelog') {
      return NextResponse.redirect(new URL(`${base || '/'}#patch-notes`, request.url), 308)
    }
    if (path === '/download' || path === '/companion/download') return NextResponse.rewrite(inside('/companion/download'))
    if (path === '/telemetry' || path === '/companion/telemetry') return NextResponse.rewrite(inside('/companion/telemetry'))
    return NextResponse.redirect(new URL(`${base}${path}${request.nextUrl.search}`, MAIN_SITE_ORIGIN), 308)
  }

  // On www.citadelsc.com, redirect /companion permanently (301) to the dedicated mfd.citadelsc.com landing page,
  // while keeping /companion/download and /companion/telemetry working directly for existing links & app updates.
  if (path === '/companion' && (host === MAIN_SITE_HOST || process.env.MFD_REDIRECT === '1') && (request.method === 'GET' || request.method === 'HEAD')) {
    return NextResponse.redirect(new URL(`${base || '/'}${request.nextUrl.search}`, `https://${MFD_PROD_HOST}`), 301)
  }
  // old ship address with the maker's game code (/ships/anvl-arrow), redirected for good (src/lib/ships/url.ts)
  const shipPath = newShipPath(path)
  if (shipPath) return NextResponse.redirect(new URL(`${base}${shipPath}${request.nextUrl.search}`, request.url), 308)
  // French query words of the site's first years (?vue=lignes) redirect for good to the English ones
  // (src/lib/legacy-urls.ts; next.config.ts redirects the old paths)
  const english = englishQuery(path, request.nextUrl.searchParams)
  if (english) {
    const to = request.nextUrl.clone()
    to.pathname = `${base}${path}`
    to.search = english.size ? `?${english}` : ''
    return NextResponse.redirect(to, 308)
  }
  // when the player made « Mon tableau de bord » their home page, "/" shows it at the same address
  if (path === '/' && request.cookies.get(HOME_COOKIE)?.value === HOME_BOARD && request.nextUrl.searchParams.get('home') !== 'site') {
    return NextResponse.rewrite(new URL(`/${lang}${DASH_PATH}${request.nextUrl.search}`, request.url))
  }
  // phones only get a listing's cards (lines, tiles and the 3D table are unreadable there), so a shared link loses its
  // view
  const phone = request.headers.get('sec-ch-ua-mobile') === '?1' || /Mobi|iPhone|iPod/i.test(request.headers.get('user-agent') ?? '')
  if (phone && VIEW_LISTS.has(path) && request.method === 'GET' && request.nextUrl.searchParams.has('view') && !request.nextUrl.searchParams.has('_rsc')) {
    const to = request.nextUrl.clone()
    to.pathname = `${base}${path}`
    to.searchParams.delete('view')
    const res = NextResponse.redirect(to, 307)
    res.headers.set('cache-control', 'private, no-store')
    return res
  }
  // a listing opened with no view in the address goes to the one the visitor chose before (lines, or compact tiles
  // where there are some)
  if (!phone && VIEW_LISTS.has(path) && request.method === 'GET' && !request.nextUrl.searchParams.has('view')) {
    const compactChoice = request.cookies.get(COMPACT_COOKIE)?.value
    const view =
      COMPACT_LISTS.has(path) && compactChoice === 'compact'
        ? 'compact'
        : THREE_LISTS.has(path) && compactChoice === '3d'
          ? '3d'
          : TABLE_CHOICE.has(request.cookies.get(VIEW_COOKIE)?.value ?? '')
            ? 'table'
            : null
    if (view) {
      const to = request.nextUrl.clone()
      to.pathname = `${base}${path}`
      to.searchParams.set('view', view)
      const res = NextResponse.redirect(to, 307)
      res.headers.set('cache-control', 'private, no-store')
      return res
    }
  }
  // an unfiltered listing gets its prerendered twin (src/lib/static-lists.ts), whose own address does not exist
  const query = [...request.nextUrl.searchParams.keys()]
  if (STATIC_LISTS.has(path) && query.every((k) => k === '_rsc')) {
    return NextResponse.rewrite(inside(`${STATIC_PREFIX}${path}`))
  }
  if (path === STATIC_PREFIX || path.startsWith(`${STATIC_PREFIX}/`)) return NextResponse.rewrite(inside('/introuvable'), { status: 404 })
  // the private pages are French only
  if (!PRIVATE_PATH.test(path)) {
    const res = lang === DEFAULT_LANG ? NextResponse.rewrite(inside(path)) : NextResponse.next()
    // filtered listings, searches and shared links are the same for everybody until a deploy, so the cdn keeps them
    // (src/lib/static-lists.ts)
    if (CDN_PAGES.has(path) && request.method === 'GET') res.headers.set('cache-control', CDN_CACHE)
    return res
  }
  // the database and sign-in load for these pages only, not for every visitor
  if (lang === DEFAULT_LANG) {
    const { access } = await import('@/lib/account/admin')
    const { admin, owner } = await access(request.headers)
    if (OWNER_PATH.test(path) ? owner : admin) return NextResponse.rewrite(inside(path))
  }
  // without the role the page does not exist, the same 404 as any wrong address
  return NextResponse.rewrite(inside('/introuvable'), { status: 404 })
}

// skips the build's static files, the fonts (from the cdn, nothing to guard) and /ingest (relayed to PostHog by
// next.config.ts, its events must not eat the visitor's page allowance)
export const config = { matcher: ['/((?!_next/static|_next/image|fonts/|ingest/).*)'] }
