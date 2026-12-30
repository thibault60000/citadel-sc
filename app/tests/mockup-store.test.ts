import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'

// the disk store of the 3d models: the folder is read when the module loads
const dir = mkdtempSync(join(tmpdir(), 'mockup-store-'))
process.env.MOCKUP_STORE_DIR = dir
const store = await import('../src/lib/mockups/store')

const GLB = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0, 20, 0, 0, 0, 0, 0, 0, 0])
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const OLD = 'https://api.fleetyards.net/files/blobs/redirect/old/flight_holo.glb/'
const NEW = 'https://api.fleetyards.net/files/blobs/redirect/new/flight_holo.glb/'

// FleetYards as it is when a file was uploaded again: the old address leads to its 404 page
function fakeFleetyards(calls: string[]) {
  return (async (input: string | URL | Request) => {
    const url = String(input)
    calls.push(url)
    const answer = (body: BodyInit, at: string, init: ResponseInit = {}) => {
      const res = new Response(body, init)
      Object.defineProperty(res, 'url', { value: at })
      return res
    }
    if (url === OLD) return answer('<html>404</html>', 'https://api.fleetyards.net/404')
    if (url === NEW) return answer(GLB, 'https://storage.fltyrd.net/abc')
    if (url.endsWith('/v1/models/aegs-gladius')) return answer(JSON.stringify({ holo: NEW }), url)
    if (url.endsWith('/v1/models/aegs-gladius/paints'))
      return answer(JSON.stringify([{ slug: 'deck-the-hull', media: { holoTextureLite: { url: 'https://x/tex.png' } } }]), url)
    if (url === 'https://x/tex.png') return answer(PNG, url)
    return answer('no', url, { status: 404 })
  }) as typeof fetch
}

const read = async (s: ReadableStream) => new Uint8Array(await new Response(s).arrayBuffer())

describe('mockup store', () => {
  it('names a file after its ship, never after its address', () => {
    assert.equal(store.mockupFile({ kind: 'holo', url: OLD, slug: 'aegs-gladius', className: 'aegs_gladius' }), 'holo-aegs_gladius.glb')
    assert.equal(
      store.mockupFile({ kind: 'paint', url: OLD, slug: 'aegs-gladius', paint: 'deck-the-hull', layer: 'orm' }),
      'paint-aegs-gladius-deck-the-hull-orm',
    )
  })

  it('finds the new address of a dead link, keeps the file and serves it from the disk after that', async () => {
    const calls: string[] = []
    const real = globalThis.fetch
    globalThis.fetch = fakeFleetyards(calls)
    try {
      const src = { kind: 'holo', url: OLD, slug: 'aegs-gladius', className: 'aegs_gladius' } as const
      const first = await store.storedMockup(src)
      assert.ok(first)
      assert.equal(first.type, 'model/gltf-binary')
      assert.deepEqual([...(await read(first.body))], [...GLB])
      assert.deepEqual(calls, [OLD, 'https://api.fleetyards.net/v1/models/aegs-gladius', NEW])
      calls.length = 0
      const again = await store.storedMockup(src)
      assert.ok(again)
      await read(again.body)
      assert.deepEqual(calls, [])
      // no half written file left behind
      assert.deepEqual(readdirSync(dir), ['holo-aegs_gladius.glb'])
    } finally {
      globalThis.fetch = real
    }
  })

  it('keeps nothing when FleetYards has no such file any more', async () => {
    const real = globalThis.fetch
    globalThis.fetch = fakeFleetyards([])
    try {
      assert.equal(await store.storedMockup({ kind: 'model', url: OLD, slug: 'nobody' }), null)
    } finally {
      globalThis.fetch = real
    }
  })

  it('reads the new address of a paint texture', async () => {
    const real = globalThis.fetch
    globalThis.fetch = fakeFleetyards([])
    try {
      const src = { kind: 'paint', url: OLD, slug: 'aegs-gladius', paint: 'deck-the-hull', layer: 'base' } as const
      const got = await store.storedMockup(src)
      assert.ok(got)
      assert.equal(got.type, 'image/png')
    } finally {
      globalThis.fetch = real
    }
  })
})
