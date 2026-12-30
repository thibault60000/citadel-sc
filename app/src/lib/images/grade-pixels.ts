// the house grade, pixel by pixel. Shared by the server (lib/images/grade.ts) and the browser, which grades the
// ships it renders with their official paint (lib/armada/paint-render.ts) so they match the rest

const NIGHT = [10, 20, 34] // shadows lean to the site background
const ICE = [191, 244, 255] // highlights lean to the cyan accent
export const HALO = '#46d3ea'

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function gradePixels(data: Uint8Array | Uint8ClampedArray, width: number, height: number, photo: boolean) {
  const night = NIGHT.map((v) => v / 255)
  const ice = ICE.map((v) => v / 255)
  for (let y = 0; y < height; y++) {
    const fy = y / height
    const dy = (fy - 0.5) * 2
    // photos sink into the card at the bottom, like the site hero pictures
    const floor = photo ? 0.42 * smooth(0.62, 1, fy) : 0
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (data[i + 3] === 0) continue
      const c = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]
      const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
      const sh = Math.pow(1 - l, 1.6) * 0.5
      const hi = l * l * 0.24
      let k = 1
      if (photo) {
        const dx = (x / width - 0.5) * 2
        k = 1 - 0.45 * smooth(0.45, 1.35, Math.sqrt(dx * dx + dy * dy))
      }
      for (let ch = 0; ch < 3; ch++) {
        // half the saturation: every source ends up in the same family, colours still readable
        let v = c[ch] + (l - c[ch]) * 0.46
        // split toning: night blue in the shadows, ice in the highlights
        v += (night[ch] - v) * sh + (ice[ch] - v) * hi
        // cooler overall, more contrast, blacks lifted a touch so nothing clips
        v *= ch === 0 ? 0.94 : ch === 2 ? 1.05 : 1
        v = 0.015 + ((v - 0.5) * 1.14 + 0.5) * 0.97
        v = v * k
        v += (night[ch] * 0.5 - v) * floor
        data[i + ch] = Math.max(0, Math.min(255, Math.round(v * 255)))
      }
    }
  }
}
