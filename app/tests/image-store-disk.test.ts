import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'

// the disk store of the server of its own: the folder is read when the module loads
const dir = mkdtempSync(join(tmpdir(), 'img-store-'))
process.env.IMAGE_STORE_DIR = dir
const store = await import('../src/lib/images/store')

describe('disk image store', () => {
  it('keeps a master and its widths, and reads them back', async () => {
    assert.equal(store.storing, true)
    assert.equal(await store.readGraded('p0123456789abcdef'), null)
    await store.saveGraded('p0123456789abcdef', new Uint8Array([1, 2, 3]))
    await store.saveSized('p0123456789abcdef', 640, new Uint8Array([4, 5]))
    assert.deepEqual([...((await store.readGraded('p0123456789abcdef')) ?? [])], [1, 2, 3])
    assert.deepEqual([...((await store.readSized('p0123456789abcdef', 640)) ?? [])], [4, 5])
    assert.equal(await store.readSized('p0123456789abcdef', 320), null)
    // no half written file left behind
    assert.deepEqual(readdirSync(dir).sort(), ['p0123456789abcdef-640.webp', 'p0123456789abcdef.webp'])
  })
})
