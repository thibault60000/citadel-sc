// screenshots an html page with a local headless browser (CHROME, Chrome, Edge or playwright's cached Chromium)
// no dependency to install; used by og-images.ts and games-og.ts
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

function browser(): string {
  if (process.env.CHROME) return process.env.CHROME
  const local = process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local')
  // installed browsers first, cached copies may be blocked from running
  const installed = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(local, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/snap/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((p) => fs.existsSync(p))
  if (installed) return installed
  const cache = [
    path.join(local, 'ms-playwright'),
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright'),
  ]
  for (const dir of cache) {
    if (!fs.existsSync(dir)) continue
    for (const d of fs
      .readdirSync(dir)
      .filter((x) => /^chromium-\d+$/.test(x))
      .sort()
      .reverse()) {
      for (const exe of [
        'chrome-win64/chrome.exe',
        'chrome-win/chrome.exe',
        'chrome-linux/chrome',
        'chrome-linux64/chrome',
        'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
      ]) {
        const p = path.join(dir, d, exe)
        if (fs.existsSync(p)) return p
      }
    }
  }
  throw new Error('no Chromium found: set CHROME to a Chrome, Chromium or Edge executable')
}

export function shoot(html: string, out: string, width = 1200, height = 630) {
  const target = path.resolve(out)
  const exe = browser()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoot-'))
  try {
    const file = path.join(dir, 'page.html')
    fs.writeFileSync(file, html)
    // a stale picture must not pass for a fresh one
    fs.rmSync(target, { force: true })
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      // throwaway profile, never the user's and never locked by an open browser
      `--user-data-dir=${path.join(dir, 'profile')}`,
      '--force-device-scale-factor=1',
      `--window-size=${width},${height}`,
      // time for the data url fonts to be laid out
      '--virtual-time-budget=3000',
      `--screenshot=${target}`,
    ]
    // Chromium refuses to run as root without it (CI containers)
    if (process.platform === 'linux' && process.getuid?.() === 0) args.push('--no-sandbox')
    args.push(pathToFileURL(file).href)
    try {
      execFileSync(exe, args, { stdio: 'ignore', timeout: 60_000 })
    } catch (e) {
      throw new Error(`${exe} failed to take ${target}: ${(e as Error).message}`)
    }
    if (!fs.existsSync(target) || fs.statSync(target).size === 0) throw new Error(`${exe} ran but wrote no picture at ${target}`)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
