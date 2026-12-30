import fs from 'node:fs'
import { hideImagesInText, imageOrigin } from '../images/registry'
import { t } from '@/i18n/runtime'
import { DATA_DIR, readDataText } from '../data-dir'

export const cache = new Map<string, unknown>()
// the snapshot is shared by every language, so these French maker names are translated at render time
const FRENCH_MAKERS = new Set(['Constructeur inconnu', 'Groupe Nouveau Paradigme'])
function localMakers(v: unknown, depth = 0): void {
  if (!v || typeof v !== 'object' || depth > 6) return
  if (Array.isArray(v)) {
    for (const x of v) localMakers(x, depth + 1)
    return
  }
  const o = v as Record<string, unknown>
  for (const k of Object.keys(o)) {
    const x = o[k]
    if ((k === 'manufacturer' || k === 'maker') && typeof x === 'string' && FRENCH_MAKERS.has(x))
      Object.defineProperty(o, k, { get: () => t(x), enumerable: true, configurable: true })
    else if (x && typeof x === 'object') localMakers(x, depth + 1)
  }
}

export function snapshot<T>(file: string, fallback: T, fix?: (v: T) => T): T {
  if (cache.has(file)) return cache.get(file) as T
  let value = fallback
  try {
    // picture urls become opaque /img/ paths so the sources stay out of the pages
    value = JSON.parse(hideImagesInText(readDataText(file))) as T
    if (fix) value = fix(value)
    localMakers(value)
  } catch {
    value = fallback
  }
  cache.set(file, value)
  return value
}

// cargo crates and placeholders stand for a whole family of goods, not the material itself.
// Loaded snapshots hold opaque /img paths, so the test reads the source behind them
const CRATE = /Cargo_-_|Placeholder|RMC_Container/i
export const isCrate = (src: string | null | undefined): boolean => Boolean(src && CRATE.test(imageOrigin(src)))

// fill pictures for what the main data left without one
type ImageFills = Partial<Record<'ship' | 'gear' | 'component' | 'mining' | 'item' | 'place' | 'body', Record<string, string>>>
export const fill = (set: keyof ImageFills, key: string): string | null => snapshot<ImageFills>('image-fills.json', {})[set]?.[key] ?? null

// lets the picture route learn every key
export function snapshotTexts(): string[] {
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => readDataText(f))
}
