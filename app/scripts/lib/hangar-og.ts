// shared by og-images.ts and games-og.ts
import fs from 'node:fs'
import path from 'node:path'

// « Station-forteresse », the i-logo symbol of components/icon-sprite.tsx
export const LOGO =
  'M32 2A30 30 0 0 1 62 32h-6A24 24 0 0 0 32 8zM32 62A30 30 0 0 1 2 32h6A24 24 0 0 0 32 56zM17 17l10 5h10l10-5-5 10v10l5 10-10-5H27l-10 5 5-10V27zM29 29h6v6h-6z'

const font = (f: string) => `data:font/woff2;base64,${fs.readFileSync(path.join('public/fonts', f)).toString('base64')}`

// S display (Big Shoulders), B body (Barlow), M mono (JetBrains Mono)
export const FONTS = `
@font-face{font-family:S;src:url(${font('big-shoulders-display-900.woff2')});font-weight:900}
@font-face{font-family:S;src:url(${font('big-shoulders-display-800.woff2')});font-weight:800}
@font-face{font-family:B;src:url(${font('barlow-400.woff2')});font-weight:400}
@font-face{font-family:B;src:url(${font('barlow-600.woff2')});font-weight:600}
@font-face{font-family:M;src:url(${font('jetbrains-mono-400.woff2')});font-weight:400}`
