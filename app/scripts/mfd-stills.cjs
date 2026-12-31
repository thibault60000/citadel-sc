// the stills of the app's demo on the home page (components/home-mfd.tsx), one per language, from a running site:
// node scripts/mfd-stills.cjs http://localhost:3000 <folder holding playwright> [es,it]
const path = require('node:path')
const sharp = require('sharp')

const [base = 'http://localhost:3000', pw = 'playwright', langs = 'fr,en,de,es,it'] = process.argv.slice(2)
const { chromium } = require(pw)

;(async () => {
  const browser = await chromium.launch()
  // one at a time: the demo plays on, and a slow start would catch it in a quantum jump
  for (const lang of langs.split(',')) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1.5,
      userAgent: 'Mozilla/5.0 Chrome/141.0.0.0 Safari/537.36',
    })
    const page = await context.newPage()
    await page.goto(`${base}${lang === 'fr' ? '' : `/${lang}`}/mfd`, { waitUntil: 'load' })
    // the hologram's model loads
    await page.waitForTimeout(3500)
    const shot = await page.locator('.mhs-stage').screenshot()
    const out = path.join(process.cwd(), 'public', 'mfd', `home-${lang}.webp`)
    const { width, height, size } = await sharp(shot).resize({ width: 1280 }).webp({ quality: 84 }).toFile(out)
    console.log(out, width, height, size)
  }
  await browser.close()
})()
