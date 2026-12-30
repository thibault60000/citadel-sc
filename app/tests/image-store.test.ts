import assert from 'node:assert/strict'
import { test } from 'node:test'

test('a stored picture is cut down to the size asked, never enlarged, tiny ones kept', async () => {
  const sharp = (await import('sharp')).default
  const make = (w: number) =>
    sharp({ create: { width: w, height: w / 2, channels: 3, background: '#335' } })
      .webp()
      .toBuffer()
  const { fitGraded } = await import('../src/lib/images/grade')
  const big = new Uint8Array(await make(1600))
  assert.equal((await sharp(await fitGraded(big, 320)).metadata()).width, 320)
  assert.equal((await sharp(await fitGraded(big, 1600)).metadata()).width, 1600)
  const tiny = new Uint8Array(await make(200))
  assert.equal(await fitGraded(tiny, 160), tiny)
})
