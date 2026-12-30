// installers live in app/private-downloads (copied next to the standalone server by next.config.ts) and are served by
// /companion/download only
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

const DIR = path.join(process.cwd(), 'private-downloads')

export type Os = 'windows' | 'linux'

const NAMES: Record<Os, RegExp> = {
  windows: /^Citadelle-Setup-(\d+(?:\.\d+)*)\.exe$/,
  linux: /^Citadelle-(\d+(?:\.\d+)*)\.AppImage$/,
}

export interface Setup {
  os: Os
  file: string
  name: string
  version: string
  size: number
  sha256: string
}

// 0.10.0 after 0.9.2
const newer = (a: string, b: string) => {
  const x = a.split('.').map(Number)
  const y = b.split('.').map(Number)
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0)
  return 0
}

// cheap, does not read the file; the app calls it to know if it is behind
export function newest(os: Os): { name: string; version: string } | null {
  let names: string[]
  try {
    names = fs.readdirSync(DIR)
  } catch {
    return null
  }
  return (
    names
      .map((name) => ({ name, version: NAMES[os].exec(name)?.[1] }))
      .filter((f): f is { name: string; version: string } => !!f.version)
      .sort((a, b) => newer(b.version, a.version))[0] ?? null
  )
}

// hashed once per file, since the page is public and an installer weighs megabytes
const sums = new Map<string, string>()

export function setup(os: Os): Setup | null {
  const found = newest(os)
  if (!found) return null
  const file = path.join(DIR, found.name)
  const stat = fs.statSync(file)
  const key = `${found.name}:${stat.size}:${stat.mtimeMs}`
  let sha256 = sums.get(key)
  if (!sha256) {
    sha256 = createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    sums.set(key, sha256)
  }
  return { os, file, name: found.name, version: found.version, size: stat.size, sha256 }
}
