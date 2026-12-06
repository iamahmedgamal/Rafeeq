import test from 'node:test'
import assert from 'node:assert/strict'
import { PACK_CACHE_NAME, PACK_LARGE_BYTES, PACK_MAX_BYTES, packBytes, packCacheKey, readPack, writePack, listPackVersions, deletePack, prunePacks, clearPacks } from '../src/utils/packStore.js'

export function fakeCaches() {
  const files = new Map()
  const cache = {
    async match(key) {
      const hit = files.get(String(key))
      return hit === undefined ? undefined : { ok: true, text: async () => hit }
    },
    async put(key, response) { files.set(String(key), await response.text()) },
    async delete(key) { return files.delete(String(key)) },
    async keys() { return [...files.keys()].map(url => ({ url })) }
  }
  return {
    files,
    async open(name) { assert.equal(name, PACK_CACHE_NAME); return cache },
    async delete() { files.clear(); return true }
  }
}

const body = (name, version) => JSON.stringify({ schemaVersion: 1, class: name, version, publishedAt: '2026-12-06T12:00:00.000Z', rows: [{ id: 'a' }] })

test('a written pack reads back with its text intact', async () => {
  const cachesRef = fakeCaches()
  const text = body('services', 'v1')
  const written = await writePack('services', 'v1', text, { cachesRef })
  assert.equal(written.ok, true)
  assert.equal(written.bytes, packBytes(text))
  const read = await readPack('services', 'v1', { cachesRef })
  assert.equal(read.ok, true)
  assert.equal(read.text, text)
  assert.deepEqual(read.value.rows, [{ id: 'a' }])
  assert.equal(cachesRef.files.has(packCacheKey('services', 'v1')), true)
})

test('a missing pack is reported, not thrown', async () => {
  const read = await readPack('services', 'nope', { cachesRef: fakeCaches() })
  assert.deepEqual(read, { ok: false, reason: 'missing' })
})

test('no cache storage at all is reported, not thrown', async () => {
  assert.deepEqual(await readPack('services', 'v1', { cachesRef: null }), { ok: false, reason: 'no-storage' })
  assert.deepEqual(await writePack('services', 'v1', 'x', { cachesRef: null }), { ok: false, reason: 'no-storage' })
  assert.deepEqual(await listPackVersions('services', { cachesRef: null }), [])
  assert.equal(await clearPacks({ cachesRef: null }), false)
})

test('a pack over the hard ceiling is refused before anything is written', async () => {
  const cachesRef = fakeCaches()
  const huge = 'x'.repeat(PACK_MAX_BYTES + 1)
  const written = await writePack('services', 'v1', huge, { cachesRef })
  assert.equal(written.ok, false)
  assert.equal(written.reason, 'too-large')
  assert.equal(cachesRef.files.size, 0)
})

test('a large pack with no measurable quota is refused rather than guessed', async () => {
  const cachesRef = fakeCaches()
  const big = 'x'.repeat(PACK_LARGE_BYTES + 10)
  const written = await writePack('services', 'v1', big, { cachesRef, estimate: () => null })
  assert.equal(written.ok, false)
  assert.equal(written.reason, 'quota-unknown')
  assert.equal(cachesRef.files.size, 0)
})

test('a large pack is refused when the reserve the vault may need is not there', async () => {
  const cachesRef = fakeCaches()
  const big = 'x'.repeat(PACK_LARGE_BYTES + 10)
  const estimate = () => ({ quota: 100 * 1024 * 1024, usage: 100 * 1024 * 1024 - PACK_LARGE_BYTES - 1000 })
  const written = await writePack('services', 'v1', big, { cachesRef, estimate })
  assert.equal(written.ok, false)
  assert.equal(written.reason, 'quota')
  assert.equal(cachesRef.files.size, 0)
})

test('a large pack is written when there is room for it and for the reserve', async () => {
  const cachesRef = fakeCaches()
  const big = 'x'.repeat(PACK_LARGE_BYTES + 10)
  const estimate = async () => ({ quota: 400 * 1024 * 1024, usage: 10 * 1024 * 1024 })
  const written = await writePack('services', 'v1', big, { cachesRef, estimate })
  assert.equal(written.ok, true)
  assert.equal(cachesRef.files.size, 1)
})

test('a quota error from the store is reported as quota, not as a crash', async () => {
  const cachesRef = fakeCaches()
  cachesRef.open = async () => ({
    async put() { const error = new Error('The quota has been exceeded.'); error.name = 'QuotaExceededError'; throw error }
  })
  const written = await writePack('services', 'v1', body('services', 'v1'), { cachesRef })
  assert.equal(written.ok, false)
  assert.equal(written.reason, 'quota')
})

test('versions are listed per class and pruned to the ones kept', async () => {
  const cachesRef = fakeCaches()
  for (const version of ['a1', 'b2', 'c3']) await writePack('services', version, body('services', version), { cachesRef })
  await writePack('transitData', 'z9', body('transitData', 'z9'), { cachesRef })
  assert.deepEqual((await listPackVersions('services', { cachesRef })).sort(), ['a1', 'b2', 'c3'])
  const pruned = await prunePacks('services', ['c3', 'b2'], { cachesRef })
  assert.equal(pruned.deleted, 1)
  assert.deepEqual((await listPackVersions('services', { cachesRef })).sort(), ['b2', 'c3'])
  assert.deepEqual(await listPackVersions('transitData', { cachesRef }), ['z9'])
})

test('deleting one version leaves the others alone', async () => {
  const cachesRef = fakeCaches()
  await writePack('services', 'a1', body('services', 'a1'), { cachesRef })
  await writePack('services', 'b2', body('services', 'b2'), { cachesRef })
  assert.equal(await deletePack('services', 'a1', { cachesRef }), true)
  assert.deepEqual(await listPackVersions('services', { cachesRef }), ['b2'])
})

test('clearing the pack cache leaves other caches untouched', async () => {
  const cachesRef = fakeCaches()
  await writePack('services', 'a1', body('services', 'a1'), { cachesRef })
  assert.equal(await clearPacks({ cachesRef }), true)
  assert.equal(cachesRef.files.size, 0)
})
