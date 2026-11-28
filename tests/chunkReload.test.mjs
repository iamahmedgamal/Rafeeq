import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isChunkLoadError, reloadForNewBuild } from '../src/utils/chunkReload.js'

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }

test('recognises stale-chunk failures from every browser', () => {
  assert.ok(isChunkLoadError(new Error('Failed to fetch dynamically imported module: https://x/assets/A-1.js')))
  assert.ok(isChunkLoadError(new Error('Importing a module script failed.')))
  assert.ok(isChunkLoadError(new Error('error loading dynamically imported module')))
  assert.ok(!isChunkLoadError(new Error('Cannot read properties of undefined')))
})

test('reloads once, then not again within a minute (no loops)', () => {
  const store = memory(); let reloads = 0
  assert.equal(reloadForNewBuild(1000, store, () => reloads++), true)
  assert.equal(reloadForNewBuild(20000, store, () => reloads++), false)
  assert.equal(reloads, 1)
  assert.equal(reloadForNewBuild(70000, store, () => reloads++), true)
  assert.equal(reloads, 2)
})
