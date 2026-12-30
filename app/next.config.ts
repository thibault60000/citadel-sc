import type { NextConfig } from 'next'
import { LEGACY_API, LEGACY_API_LANG, LEGACY_PAGES } from './src/lib/legacy-routes'
import { siteRules } from './src/lib/site-rules'

const dev = process.env.NODE_ENV === 'development'

// everything the pages load comes from the site itself: pictures through /img, self hosted fonts, same origin apis,
// save the ship 3D models, fetched from FleetYards (its site or its api, both redirect to its storage; the mesh is a
// data: url inside the file) and decoded by the Draco WebAssembly of three.js ('wasm-unsafe-eval' compiles
// WebAssembly, it allows no eval of javascript). The textured models of the « Armada » carry their textures inside the
// file: three.js reads them back as blobs of the page (blob:).
// Inline scripts stay allowed (the framework's own page data; nonces would make every page dynamic)
const MODELS = ' data: blob: https://fleetyards.net https://api.fleetyards.net https://storage.fltyrd.net'
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${MODELS}`,
  "frame-src 'none'",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ')

const SECURITY = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=(), interest-cohort=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // nothing of the site (pictures, data) may be embedded by another one
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  // reuse terms (site/garde.json of the data)
  ...(siteRules().entetes ?? []),
]

// the browser side knows the accounts are open (the four settings exist at build time): the « Mon compte » buttons
// (ACCOUNTS_OPEN=1: a build with no secrets, the server's docker image, see src/lib/account/config.ts)
const accountsOpen =
  process.env.ACCOUNTS_OPEN === '1' ||
  Boolean(process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET && process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET)

const nextConfig: NextConfig = {
  // the instruments shared with the desktop app, published as TypeScript
  transpilePackages: ['citadelle-app'],
  env: { NEXT_PUBLIC_ACCOUNTS: accountsOpen ? '1' : '' },
  // the docker image: one folder with the server and what it reads, no node_modules to install
  ...(process.env.STANDALONE ? { output: 'standalone' as const } : {}),
  // no "x-powered-by: Next.js": nothing tells what the site runs on
  poweredByHeader: false,
  // no generated instructions file in app/
  agentRules: false,
  // the json snapshots the pages read, copied next to the standalone server
  outputFileTracingIncludes: {
    '/**': ['./data-snapshot/**'],
    // the desktop app's installer, handed out by /companion/download and displayed on /mfd (src/lib/desktop/setup.ts)
    '/[lang]/companion/**': ['./private-downloads/**'],
    '/[lang]/mfd/**': ['./private-downloads/**'],
    // and its latest version, asked by the app itself
    '/api/[lang]/desktop/latest': ['./private-downloads/**'],
  },
  // the audience measurement (src/lib/analytics) goes through the site's own address to PostHog's EU cloud: the
  // browser talks to no third party, the CSP stays 'self'. PostHog's api paths end with a slash (/e/, /flags/)
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      { source: '/ingest/static/:path*', destination: 'https://eu-assets.i.posthog.com/static/:path*' },
      { source: '/ingest/array/:path*', destination: 'https://eu-assets.i.posthog.com/array/:path*' },
      { source: '/ingest/:path*', destination: 'https://eu.i.posthog.com/:path*' },
    ]
  },
  experimental: {
    // keep visited pages in the browser router cache: back and forth between lists and cards is instant
    staleTimes: { dynamic: 300, static: 1800 },
  },
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY },
      // the apis: never indexed
      { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noai, noimageai' }] },
      { source: '/ingest/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      // the self hosted fonts change once in a blue moon: a month in the browser, refreshed in the background after
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=31536000' }] },
      // the 3D decoder (fixed with the three.js version) and the app icons: same, a month then refreshed behind
      { source: '/draco/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=31536000' }] },
      { source: '/icons/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=31536000' }] },
      // the logos of the footer: same as the fonts
      { source: '/:logo(mbc-dark|mbc-light).webp', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=31536000' }] },
      // the share pictures: the apps that preview a link (Discord, WhatsApp, X…) may load them from anywhere; a day,
      // their address changes with OG_VERSION (src/lib/seo.ts) when one is redrawn
      {
        source: '/og/:path*',
        headers: [
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      // the service worker is checked at every visit, so a new one takes over at once
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
    ]
  },
  async redirects() {
    return [
      // the weapons were /gear?kind=weapon before they got their own page (the other filters follow along)
      ...['/equipement', '/:lang(en|de|es|it)/equipement'].map((source) => ({
        source,
        has: [{ type: 'query' as const, key: 'kind', value: 'weapon' }],
        destination: source.replace('/equipement', '/weapons'),
        permanent: true,
      })),
      // the share pictures lived at /og.png, /og-<lang>.png and /citadle/og-<lang>.png: the previews kept by the apps
      // still find a picture
      { source: '/og.png', destination: '/og/site-fr.png', permanent: true },
      { source: '/og-:lang(en|de|es|it).png', destination: '/og/site-:lang.png', permanent: true },
      { source: '/citadle/og.png', destination: '/og/citadle-fr.png', permanent: true },
      { source: '/citadle/og-:lang(en|de|es|it).png', destination: '/og/citadle-:lang.png', permanent: true },
      // the salvage gear page was /recuperation/materiel before it took the game's word
      { source: '/recuperation/materiel', destination: '/salvage/gear', permanent: true },
      // the pages had French addresses: every old one goes to its English one, in every language
      ...LEGACY_PAGES.flatMap(([from, to]) => [
        { source: `${from}/:path*`, destination: `${to}/:path*`, permanent: true },
        { source: `/:lang(en|de|es|it)${from}/:path*`, destination: `/:lang${to}/:path*`, permanent: true },
      ]),
      ...LEGACY_API.map(([from, to]) => ({ source: `${from}/:path*`, destination: `${to}/:path*`, permanent: true })),
      ...LEGACY_API_LANG.map(([from, to]) => ({ source: `/api/:lang/${from}/:path*`, destination: `/api/:lang/${to}/:path*`, permanent: true })),
    ]
  },
}

export default nextConfig
