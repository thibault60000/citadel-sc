import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { DATA_DIR, dataPath, readData } from '../src/lib/data-dir'

const dirOf = (env: NodeJS.ProcessEnv, cwd = process.cwd()) =>
  spawnSync(
    process.execPath,
    ['--import', 'tsx', '-e', `import(${JSON.stringify(pathToFileURL(path.resolve('src/lib/data-dir.ts')).href)}).then((m) => console.log(m.DATA_DIR))`],
    {
      env,
      cwd,
      encoding: 'utf8',
    },
  ).stdout.trim()

describe('data-dir', () => {
  it('reads the folder CITADELLE_DATA_DIR names', () => {
    assert.equal(DATA_DIR, path.resolve(process.env.CITADELLE_DATA_DIR!))
    assert.equal(dataPath('l10n', 'de.json'), path.join(DATA_DIR, 'l10n', 'de.json'))
    assert.ok(Array.isArray(readData<unknown[]>('ships.json')))
    assert.equal(dirOf({ ...process.env, CITADELLE_DATA_DIR: '/tmp/citadelle-data' }), path.resolve('/tmp/citadelle-data'))
  })

  it('gives the fallback for a missing file, throws without one', () => {
    assert.deepEqual(readData('nope.json', { a: 1 }), { a: 1 })
    assert.throws(() => readData('nope.json'))
  })

  it('finds the data next to the site, else its mocks', () => {
    const { CITADELLE_DATA_DIR: _, ...env } = process.env
    assert.match(dirOf(env), /(la-citadelle-donnees[/\\]data|[/\\]mocks)$/)
  })
})
