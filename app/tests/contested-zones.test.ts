import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ZONES } from '@/lib/contested/zones'
import { contestedGrid } from '@/lib/data'

test('every contested zone has its map, without which its page is a 404', () => {
  for (const z of ZONES) assert.ok(contestedGrid(z.slug), z.slug)
})
