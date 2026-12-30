// house look of every picture: a cool grade that keeps colours readable (rarities, gems), a vignette on photos
// and a soft cyan halo around transparent renders
import sharp from 'sharp'
import { gradePixels, HALO } from './grade-pixels'

// enough see-through pixels and empty corners
function isCutout(data: Buffer, width: number, height: number): boolean {
  let clear = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] < 200) clear++
  const corner = (x: number, y: number) => data[(y * width + x) * 4 + 3] < 40
  const corners = [corner(0, 0), corner(width - 1, 0), corner(0, height - 1), corner(width - 1, height - 1)].filter(Boolean).length
  return clear / (width * height) > 0.08 && corners >= 3
}

export async function grade(input: Buffer, width: number, svg: boolean): Promise<Buffer> {
  // vector glyphs (commodity icons): rasterised as they are, white on transparent
  if (svg)
    return sharp(input, { density: 300 })
      .resize({ width: Math.min(width, 256) })
      .webp({ lossless: true })
      .toBuffer()

  const { data, info } = await sharp(input, { animated: false })
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const cutout = isCutout(data, info.width, info.height)
  gradePixels(data, info.width, info.height, !cutout)
  const graded = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
  if (!cutout) return graded.removeAlpha().webp({ quality: 82 }).toBuffer()

  // halo is the silhouette blurred and tinted under the render, with room to breathe
  const pad = Math.max(6, Math.round(Math.max(info.width, info.height) * 0.035))
  const framed = await graded
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
  const W = info.width + pad * 2
  const H = info.height + pad * 2
  const alpha = await sharp(framed)
    .extractChannel(3)
    .blur(pad * 0.6)
    .linear(0.45, 0)
    .raw()
    .toBuffer()
  const halo = await sharp({ create: { width: W, height: H, channels: 3, background: HALO } })
    .joinChannel(alpha, { raw: { width: W, height: H, channels: 1 } })
    .png()
    .toBuffer()
  return sharp(halo)
    .composite([{ input: framed }])
    .webp({ quality: 84, alphaQuality: 90 })
    .toBuffer()
}

// a plain resize of a stored picture, grading kept, thumbnails a little more compressed. Tiny pictures (glyphs,
// at most 256 px wide) and sizes at or above the stored one are served as they are
export async function fitGraded(master: Uint8Array, width: number): Promise<Uint8Array> {
  const { width: have = 0 } = await sharp(master).metadata()
  if (have <= Math.max(width, 256)) return master
  return new Uint8Array(
    await sharp(master)
      .resize({ width, withoutEnlargement: true })
      .webp(width <= 640 ? { quality: 74, alphaQuality: 80 } : { quality: 82, alphaQuality: 90 })
      .toBuffer(),
  )
}
