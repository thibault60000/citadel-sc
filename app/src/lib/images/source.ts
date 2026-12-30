// site pictures, server side: fetched once from their source, graded to the house look, kept on disk when the server
// has a store. Used by the picture route (app/img) and the pages that cut them (the « Fragment » game)
import { gated, once } from './gate'
import { fitGraded, grade } from './grade'
import { IMAGE_WIDTHS } from './key'
import { readGraded, readSized, saveGraded, saveSized, storing } from './store'

// some image hosts refuse clients with no way to reach their author
const UA = 'LaCitadelle/0.3 (+https://www.citadelsc.com; fan site)'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// one picture, with a couple of quick retries when the host refuses or stumbles (429, 5xx, no answer); a 404 is final
async function fetchPicture(u: string): Promise<{ body: Buffer; svg: boolean } | null | 'missing'> {
  for (let i = 0; i < 3; i += 1) {
    const res = await fetch(u, { headers: { 'user-agent': UA, accept: 'image/*,*/*' }, signal: AbortSignal.timeout(8_000) }).catch(() => null)
    if (res?.ok) return { body: Buffer.from(await res.arrayBuffer()), svg: /svg/.test(res.headers.get('content-type') ?? '') || /\.svg(\?|$)/i.test(u) }
    if (res && (res.status === 404 || res.status === 410)) return 'missing'
    await res?.arrayBuffer().catch(() => null)
    if (i < 2) await sleep(400 * 3 ** i)
  }
  return null
}

async function download(url: string): Promise<{ body: Buffer; svg: boolean } | null> {
  const first = await fetchPicture(url)
  if (first && first !== 'missing') return first
  // a widened thumbnail of a small file is a 404, the original file is there
  const thumb = url.match(/^(https:\/\/media\.starcitizen\.tools)\/thumb\/([0-9a-f]\/[0-9a-f]{2}\/[^/]+)\//)
  const second = thumb ? await fetchPicture(`${thumb[1]}/${thumb[2]}`) : null
  return second && second !== 'missing' ? second : null
}

// a discord attachment stored without its signature (leaks from our channels); discord
// signs links for a day, so the site's bot signs it again before the download
const DISCORD_ATTACHMENT = /^https:\/\/cdn\.discordapp\.com\/attachments\/[^?]+$/
async function signed(url: string): Promise<string> {
  const token = process.env.DISCORD_BOT_TOKEN
  if (!token || !DISCORD_ATTACHMENT.test(url)) return url
  const res = await fetch('https://discord.com/api/v10/attachments/refresh-urls', {
    method: 'POST',
    headers: { authorization: `Bot ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ attachment_urls: [url] }),
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null)
  const data = res?.ok ? ((await res.json().catch(() => null)) as { refreshed_urls?: { refreshed?: string }[] } | null) : null
  return data?.refreshed_urls?.[0]?.refreshed ?? url
}

// lists and thumbnails ask for no big picture, so grade at this width (five times less work than the largest) and
// grade the largest only the day a page asks for it
const LIGHT = 640

const fit = (body: Uint8Array, width: number) => gated(async () => new Uint8Array(await fitGraded(body, width)))

// the picture at this width, made from the closest copy already on disk, else from its source
async function make(key: string, url: string, width: number): Promise<Uint8Array | null> {
  const kept = (await readGraded(key)) ?? (width < LIGHT ? await readSized(key, LIGHT) : null)
  if (kept) {
    const cut = await fit(kept, width)
    await saveSized(key, width, cut)
    return cut
  }
  const src = await download(await signed(url))
  if (!src) return null
  // without a store the picture is graded at the size asked, as before
  if (!storing) return gated(async () => new Uint8Array(await grade(src.body, width, src.svg)))
  const light = width <= LIGHT
  const copy = await gated(async () => new Uint8Array(await grade(src.body, light ? LIGHT : IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1], src.svg)))
  const base = light ? await fit(copy, LIGHT) : copy
  if (light) await saveSized(key, LIGHT, base)
  else await saveGraded(key, base)
  const cut = width === LIGHT ? base : await fit(base, width)
  await saveSized(key, width, cut)
  return cut
}

// the copy on disk, else made (the same picture asked twice at once is made once)
export async function gradedPicture(key: string, url: string, width: number): Promise<Uint8Array | null> {
  const sized = await readSized(key, width)
  if (sized) return sized
  return once(`${key}-${width}`, () => make(key, url, width))
}
