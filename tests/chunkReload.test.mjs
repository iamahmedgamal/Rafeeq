import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isChunkLoadError, isStaleModuleError, hardReload, reloadForNewBuild } from '../src/utils/chunkReload.js'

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

test('a module that resolved to undefined is a stale module, not a plain TypeError', () => {
  const lazy = new TypeError("Cannot read properties of undefined (reading 'default')")
  assert.ok(isStaleModuleError(lazy))
  // The narrow predicate keeps its meaning: it is about fetching a chunk, not about every TypeError.
  assert.ok(!isChunkLoadError(lazy))
  assert.ok(isStaleModuleError(new Error('Failed to fetch dynamically imported module: https://x/assets/A-1.js')))
  assert.ok(!isStaleModuleError(new Error('Cannot read properties of undefined')))
  assert.ok(!isStaleModuleError(new Error('reading default')))
})

test('the retry loads a fresh document and keeps the route in the address', () => {
  const seen = []
  const loc = { href: 'https://rafeeq-panel.pages.dev/?directory=products', replace: url => seen.push(url) }
  assert.equal(hardReload(1234, loc), true)
  assert.equal(seen.length, 1)
  const url = new URL(seen[0])
  assert.equal(url.searchParams.get('rfv'), '1234')
  assert.equal(url.searchParams.get('directory'), 'products')
})

test('the boundary card stops promising data safety and retries by loading a fresh document', async () => {
  const fs = await import('node:fs')
  const card = fs.readFileSync(new URL('../src/components/ui/ErrorBoundary.jsx', import.meta.url), 'utf8')
  assert.ok(!card.includes('بياناتك محفوظة بأمان'))
  assert.ok(card.includes('hardReload()'))
  assert.ok(card.includes('isStaleModuleError'))
})
