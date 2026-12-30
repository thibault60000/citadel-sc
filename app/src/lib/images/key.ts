// pictures are served by the site under an opaque key, /img/<tag><16 hex>. The same hash runs on the server
// (rewriting the snapshots) and in the browser (stray absolute urls)

// "r": an item render on a transparent background, "p": any other picture
type ImageTag = 'r' | 'p'

function fnv(s: string, seed: number): string {
  let h = seed >>> 0
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

const imageTag = (url: string): ImageTag => (/^https?:\/\/(www\.)?cstone\.space\//.test(url) ? 'r' : 'p')

export function imageKey(url: string): string {
  return `${imageTag(url)}${fnv(url, 0x811c9dc5)}${fnv(url, 0x01000193)}`
}

export const imagePath = (url: string) => `/img/${imageKey(url)}`

export const isProxied = (src: string | null | undefined) => Boolean(src?.startsWith('/img/'))

// item renders get a softer frame than photos
export const isRender = (src: string | null | undefined) => Boolean(src && (src.startsWith('/img/r') || src.includes('cstone.space')))

// smaller copies for lists and thumbnails
export const IMAGE_WIDTHS = [160, 320, 640, 960, 1280, 1600] as const
export function sized(src: string, px: number): string {
  if (!isProxied(src)) return src
  const w = IMAGE_WIDTHS.find((x) => x >= px) ?? 1600
  return `${src.split('?')[0]}?w=${w}`
}
