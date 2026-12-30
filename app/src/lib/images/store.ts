// graded pictures kept on disk (IMAGE_STORE_DIR, a docker volume), master and every width, so a picture is graded
// once even across deployments. Without the folder everything here is a no-op
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const DIR = process.env.IMAGE_STORE_DIR || null
export const storing = Boolean(DIR)

// master (no width) or one width; the route checks the keys ([rp] + 16 hex)
const file = (key: string, width?: number) => join(DIR!, `${key}${width ? `-${width}` : ''}.webp`)

async function readDisk(key: string, width?: number): Promise<Uint8Array | null> {
  return readFile(file(key, width))
    .then((b) => new Uint8Array(b))
    .catch(() => null)
}

// written beside then renamed, so a reader never gets half a file
async function writeDisk(key: string, body: Uint8Array, width?: number): Promise<void> {
  const to = file(key, width)
  const tmp = `${to}.${process.pid}.tmp`
  await mkdir(DIR!, { recursive: true })
  await writeFile(tmp, body)
  await rename(tmp, to)
}

export const readGraded = (key: string) => (DIR ? readDisk(key) : Promise.resolve(null))

// a full disk or a failed write only costs a new grading next time
export const saveGraded = (key: string, body: Uint8Array) => (DIR ? writeDisk(key, body).catch(() => undefined) : Promise.resolve())

// with no CDN in front, each width is cut once
export const readSized = (key: string, width: number) => (DIR ? readDisk(key, width) : Promise.resolve(null))
export const saveSized = (key: string, width: number, body: Uint8Array) => (DIR ? writeDisk(key, body, width).catch(() => undefined) : Promise.resolve())
