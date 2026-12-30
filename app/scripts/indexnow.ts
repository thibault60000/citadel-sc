// tells the IndexNow engines (Bing, Yandex…) which pages changed; run after a deploy
//   npx tsx scripts/indexnow.ts [--all]
// the key file public/<key>.txt proves the site is ours
import fs from 'node:fs'
import path from 'node:path'
import { sitemapAll } from '../src/lib/sitemap'
import { SITE_URL } from '../src/lib/seo'

const key = fs
  .readdirSync(path.join(process.cwd(), 'public'))
  .find((f) => /^[0-9a-f]{32}\.txt$/.test(f))
  ?.replace('.txt', '')
if (!key) throw new Error('no IndexNow key file in public/')
const host = new URL(SITE_URL).host
// daily pages, or all with --all (10 000 urls max per call)
const urls = sitemapAll()
  .filter((e) => process.argv.includes('--all') || e.changeFrequency === 'daily')
  .map((e) => e.url)
  .slice(0, 10_000)

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation: `${SITE_URL}/${key}.txt`, urlList: urls }),
})
console.log(`IndexNow: ${urls.length} addresses, response ${res.status}`)
if (res.status >= 400) process.exit(1)
