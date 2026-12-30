// server only; registers every external picture under its opaque path and rewrites urls to hide them
import { imageKey, imagePath } from './key'

const sources = new Map<string, string>()

// absolute picture urls inside any text (json snapshots, constants), either a file name with a picture extension
// or any url of a picture cdn whose urls carry none (unsplash, galactapedia uploads)
const IMAGE_URL =
  /https?:\/\/(?:(?:images\.unsplash\.com|cig-galactapedia-prod\.s3\.amazonaws\.com)\/[^"'\s\\<>]+|[a-z0-9.-]+\.[a-z]{2,}\/[^"'\s\\<>]+?\.(?:png|jpe?g|webp|gif|svg)(?:\?[^"'\s\\<>]*)?)(?=["'\s\\<>]|$)/gi

function hideUrl(url: string): string {
  // urls read inside html keep their escaped ampersands; the source wants plain ones
  sources.set(imageKey(url), url.replace(/&amp;/g, '&'))
  return imagePath(url)
}

export function hideImagesInText(text: string): string {
  return text.replace(IMAGE_URL, (url) => hideUrl(url))
}

// deep copy of a constant with its picture urls replaced, other values (regexps, functions) kept as they are
export function hideImages<T>(value: T): T {
  if (typeof value === 'string') return (value.includes('http') ? hideImagesInText(value) : value) as T
  if (Array.isArray(value)) return value.map((v) => hideImages(v)) as T
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) out[k] = hideImages(v)
    return out as T
  }
  return value
}

// the source url behind a registered /img path (the path itself if none)
export function imageOrigin(src: string): string {
  const key = src.match(/^\/img\/([rp][0-9a-f]{16})/)?.[1]
  return (key && sources.get(key)) || src
}

// the picture route may start cold, so every snapshot is read once to learn all the keys
let scanned = false
export function imageSource(key: string, scan: () => string[]): string | undefined {
  if (!sources.has(key) && !scanned) {
    scanned = true
    for (const text of scan()) hideImagesInText(text)
  }
  return sources.get(key)
}
