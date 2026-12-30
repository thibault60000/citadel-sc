// exports the scene as an image, redrawn at the requested size once every ship has its sharp sprite
import { drawScene, FONT, HALO, type DrawInput } from './draw'
import type { Entry } from './entries'
import type { Sprites } from './sprites'

export type PictureType = 'image/png' | 'image/jpeg'

// largest canvas every browser paints (iOS stops around 16 million pixels)
const MAX_PIXELS = 16_000_000

export async function renderPicture(
  input: Omit<DrawInput, 'px' | 'placeholders' | 'sprite'>,
  sprites: Sprites,
  source: (e: Entry) => string | null,
  scale: number,
  type: PictureType,
): Promise<Blob | null> {
  const { W, H } = input.layout
  const k = Math.min(scale, Math.sqrt(MAX_PIXELS / (W * H)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * k)
  canvas.height = Math.round(H * k)
  const g = canvas.getContext('2d')
  if (!g) return null
  const size = (w: number, h: number) => Math.max(w, h) * k * (1 + 2 * HALO)
  const wanted: [string, number][] = []
  for (const p of input.layout.ships) {
    const e = input.entries.get(p.id)
    const src = e && source(e)
    if (src) wanted.push([src, size(p.box.w, p.box.h)])
  }
  await Promise.all([
    sprites.ensure(wanted),
    document.fonts.load(`700 30px ${FONT}`),
    document.fonts.load(`500 20px ${FONT}`),
    document.fonts.load(`600 20px ${FONT}`),
  ])
  if (type === 'image/jpeg' && input.scene.bg === 'clear') {
    g.fillStyle = '#060a12'
    g.fillRect(0, 0, canvas.width, canvas.height)
  }
  g.scale(k, k)
  drawScene(g, {
    ...input,
    px: k,
    placeholders: false,
    sprite: (e, px) => {
      const src = source(e)
      return src ? sprites.get(src, px * (1 + 2 * HALO), input.scene.halo) : null
    },
  })
  return new Promise((r) => canvas.toBlob(r, type, 0.92))
}

export const fileName = (name: string, type: PictureType) =>
  `armada-${
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'flotte'
  }-citadelle.${type === 'image/png' ? 'png' : 'jpg'}`

export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
