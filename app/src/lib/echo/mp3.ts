// cuts an MP3 (layer III) on a frame boundary, without a decoder. Tags and the Xing/Info frame are dropped since they
// would give away the length of the whole clip

const RATES: Record<number, readonly number[]> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] }
const KBPS_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
const KBPS_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]

interface Frame {
  // bytes
  size: number
  seconds: number
}

// layer III only, which is what the tool writes
function frameAt(buf: Uint8Array, i: number): Frame | null {
  if (i + 4 > buf.length || buf[i] !== 0xff || (buf[i + 1] & 0xe0) !== 0xe0) return null
  const version = (buf[i + 1] >> 3) & 3
  const layer = (buf[i + 1] >> 1) & 3
  const rateIndex = (buf[i + 2] >> 2) & 3
  const kbpsIndex = buf[i + 2] >> 4
  if (version === 1 || layer !== 1 || rateIndex === 3 || kbpsIndex === 0 || kbpsIndex === 15) return null
  const rate = RATES[version][rateIndex]
  const kbps = (version === 3 ? KBPS_V1 : KBPS_V2)[kbpsIndex]
  const padding = (buf[i + 2] >> 1) & 1
  const samples = version === 3 ? 1152 : 576
  const size = Math.floor(((samples / 8) * kbps * 1000) / rate) + padding
  return size > 4 ? { size, seconds: samples / rate } : null
}

// skips an ID3v2 tag
function audioStart(buf: Uint8Array): number {
  if (buf.length > 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    const size = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f)
    return 10 + size + (buf[5] & 0x10 ? 10 : 0)
  }
  return 0
}

const isInfoFrame = (buf: Uint8Array, at: number, size: number) => {
  const text = Buffer.from(buf.subarray(at, Math.min(at + size, at + 64))).toString('latin1')
  return text.includes('Xing') || text.includes('Info')
}

/** @public used by the data repo (la-citadelle-donnees) */
export function frames(buf: Uint8Array): { at: number; size: number; seconds: number }[] {
  const out: { at: number; size: number; seconds: number }[] = []
  let i = audioStart(buf)
  // the first frame may come after a few stray bytes
  while (i < buf.length && !frameAt(buf, i)) i++
  while (i < buf.length) {
    const f = frameAt(buf, i)
    if (!f || i + f.size > buf.length) break
    if (!(out.length === 0 && isInfoFrame(buf, i, f.size))) out.push({ at: i, ...f })
    i += f.size
  }
  return out
}

/** @public used by the data repo (la-citadelle-donnees) */
export const durationOf = (buf: Uint8Array) => frames(buf).reduce((s, f) => s + f.seconds, 0)

// rounds up to the next frame; null when there is no frame
export function cutMp3(buf: Uint8Array, seconds: number): Buffer | null {
  const all = frames(buf)
  if (!all.length) return null
  const kept: Buffer[] = []
  let heard = 0
  for (const f of all) {
    if (heard >= seconds) break
    kept.push(Buffer.from(buf.subarray(f.at, f.at + f.size)))
    heard += f.seconds
  }
  return Buffer.concat(kept)
}
