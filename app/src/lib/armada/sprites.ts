// ship images for the canvas, fetched once per drawn size (the site serves six widths) a few at a time
// a smaller loaded copy stands in while the sharp one loads
import { HALO as HALO_COLOR } from '../images/grade-pixels'
import { IMAGE_WIDTHS, isProxied, sized } from '../images/key'

// served renders carry a halo (a glow under half opacity), removed by dropping pixels that faint
// browser-rendered ships (official paints) have none, so a tinted silhouette shadow adds it; cached per image
const FAINT = 120
function without(img: HTMLImageElement): HTMLCanvasElement | null {
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g || !c.width || !c.height) return null
  g.drawImage(img, 0, 0)
  try {
    const data = g.getImageData(0, 0, c.width, c.height)
    const d = data.data
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] <= FAINT ? 0 : Math.round(((d[i] - FAINT) / (255 - FAINT)) * 255)
    g.putImageData(data, 0, 0)
  } catch {
    return null
  }
  return c
}
function withGlow(img: HTMLImageElement): HTMLCanvasElement | null {
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  const g = c.getContext('2d')
  if (!g || !c.width || !c.height) return null
  // the image margin holds the halo (3.5 % of the ship's longest side)
  g.shadowColor = `${HALO_COLOR}99`
  g.shadowBlur = (Math.max(c.width, c.height) * 0.035) / 1.07
  g.drawImage(img, 0, 0)
  g.drawImage(img, 0, 0)
  g.shadowColor = 'transparent'
  g.drawImage(img, 0, 0)
  return c
}

type Slot = { img: HTMLImageElement; ready: boolean; failed: boolean; done: Promise<void> }

export class Sprites {
  private slots = new Map<string, Slot>()
  // loaded copies by width
  private have = new Map<string, Map<number, HTMLImageElement>>()
  private queue: (() => void)[] = []
  private running = 0

  constructor(private onLoad: () => void) {}

  private widthFor(src: string, px: number) {
    return isProxied(src) ? (IMAGE_WIDTHS.find((w) => w >= px) ?? IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1]) : 0
  }

  private ask(src: string, width: number): Slot {
    const url = width ? sized(src, width) : src
    let slot = this.slots.get(url)
    if (slot) return slot
    const img = new Image()
    img.decoding = 'async'
    const made: Slot = { img, ready: false, failed: false, done: Promise.resolve() }
    made.done = new Promise<void>((resolve) => {
      const start = () => {
        img.onload = () => {
          made.ready = true
          let by = this.have.get(src)
          if (!by) this.have.set(src, (by = new Map()))
          by.set(width, img)
          this.next()
          resolve()
          this.onLoad()
        }
        img.onerror = () => {
          made.failed = true
          this.next()
          resolve()
        }
        img.src = url
      }
      if (this.running < 6) {
        this.running += 1
        start()
      } else this.queue.push(start)
    })
    slot = made
    this.slots.set(url, slot)
    return slot
  }

  private next() {
    const job = this.queue.shift()
    if (job) job()
    else this.running -= 1
  }

  private variants = new WeakMap<HTMLImageElement, Map<string, CanvasImageSource | null>>()

  // best image for now at `px` across, with or without halo (null until something loads); requests the right width
  get(src: string, px: number, halo = true): CanvasImageSource | null {
    const img = this.pick(src, px)
    if (!img) return null
    // served renders come with the halo, browser renders without
    const change = isProxied(src) !== halo
    if (!change) return img
    let made = this.variants.get(img)
    if (!made) this.variants.set(img, (made = new Map()))
    const key = halo ? 'h' : 'n'
    if (!made.has(key)) {
      made.set(key, (halo ? withGlow(img) : without(img)) ?? img)
    }
    return made.get(key) ?? img
  }

  private pick(src: string, px: number): HTMLImageElement | null {
    const width = this.widthFor(src, px)
    const slot = this.ask(src, width)
    if (slot.ready) return slot.img
    const by = this.have.get(src)
    if (!by?.size) return null
    // smallest copy at least as sharp, else the sharpest loaded
    const widths = [...by.keys()].sort((a, b) => a - b)
    return by.get(widths.find((w) => w >= width) ?? widths[widths.length - 1]) ?? null
  }

  // the export waits for these
  async ensure(list: [src: string, px: number][]) {
    await Promise.all(list.map(([src, px]) => this.ask(src, this.widthFor(src, px)).done))
  }
}
