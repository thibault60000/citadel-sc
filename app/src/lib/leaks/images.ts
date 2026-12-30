// leak pictures at full size, once each, without the banner a source puts on every post
import type { LeakItem } from './types'

// reddit thumbnails (preview.redd.it/<id>.png?width=140…) are tiny and signed for that size; the full picture
// of the same id lives on i.redd.it
/** @public used by the data repo (la-citadelle-donnees) */
export function fullImage(url: string): string {
  const u = url.replace(/&amp;/g, '&')
  const r = u.match(/^https:\/\/preview\.redd\.it\/([\w-]+\.(?:png|jpe?g|gif|webp))\?/i)
  return r ? `https://i.redd.it/${r[1]}` : u
}

// a picture shown on three posts or more is the source's banner, not news
export function banners(items: LeakItem[]): Set<string> {
  const seen = new Map<string, number>()
  for (const it of items) for (const u of new Set(it.images.map(fullImage))) seen.set(u, (seen.get(u) ?? 0) + 1)
  return new Set([...seen].filter(([, n]) => n >= 3).map(([u]) => u))
}

export function leakImages(it: LeakItem, skip: Set<string>): string[] {
  return [...new Set(it.images.map(fullImage))].filter((u) => !skip.has(u))
}

// full size pictures in a post's html, banners dropped
export function leakHtml(html: string, skip: Set<string>): string {
  return html.replace(/<img\b[^>]*\bsrc="([^"]+)"[^>]*>/g, (tag, src: string) => {
    const full = fullImage(src)
    return skip.has(full) ? '' : tag.replace(src, full.replace(/&/g, '&amp;'))
  })
}
