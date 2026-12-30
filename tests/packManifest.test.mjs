import test from 'node:test'
import assert from 'node:assert/strict'
import { PACK_CLASSES, MANIFEST_TTL_MS, MANIFEST_MAX_AGE_MS, MANIFEST_KEY, validateManifest, manifestFresh, manifestUsable, readManifest, writeManifest, clearManifest } from '../src/utils/packManifest.js'

const mem = () => { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } }
const good = () => ({ schemaVersion: 1, publishedAt: '2026-12-06T12:00:00.000Z', packs: { services: 'abcdef0123456789', appContent: '0123456789abcdef' } })

test('a well formed manifest normalizes to the known classes only', () => {
  const manifest = validateManifest({ ...good(), packs: { ...good().packs, futureClass: 'ffffffffffffffff' } })
  assert.deepEqual(Object.keys(manifest.packs).sort(), ['appContent', 'services'])
  assert.equal(manifest.publishedAt, '2026-12-06T12:00:00.000Z')
})

test('a manifest with no usable pack entry is still a manifest', () => {
  const manifest = validateManifest({ schemaVersion: 1, publishedAt: '2026-12-06T12:00:00.000Z', packs: {} })
  assert.deepEqual(manifest.packs, {})
})

test('bad shapes are refused', () => {
  for (const raw of [null, undefined, 'x', [], {}, { schemaVersion: 2, publishedAt: '2026-12-06T12:00:00.000Z', packs: {} }, { schemaVersion: 1, publishedAt: 'not-a-date', packs: {} }]) {
    assert.equal(validateManifest(raw), null, JSON.stringify(raw))
  }
})

test('a hash that is not a hash is dropped, not trusted', () => {
  const manifest = validateManifest({ schemaVersion: 1, publishedAt: '2026-12-06T12:00:00.000Z', packs: { services: 'https://evil.example/x', appContent: '0123456789abcdef' } })
  assert.deepEqual(Object.keys(manifest.packs), ['appContent'])
})

test('freshness is 24 hours and usability is a week', () => {
  const at = 1000
  assert.equal(manifestFresh(at, at + MANIFEST_TTL_MS - 1), true)
  assert.equal(manifestFresh(at, at + MANIFEST_TTL_MS), false)
  assert.equal(manifestUsable(at, at + MANIFEST_MAX_AGE_MS), true)
  assert.equal(manifestUsable(at, at + MANIFEST_MAX_AGE_MS + 1), false)
  // A clock that jumped backwards must not make a stored manifest look fresh forever.
  assert.equal(manifestFresh(at, at - 120000), false)
  assert.equal(manifestUsable(at, at - 120000), false)
})

test('the stored manifest round trips and expires', () => {
  const storage = mem()
  assert.equal(writeManifest(storage, good(), 5000), true)
  const fresh = readManifest(storage, 5000 + MANIFEST_TTL_MS - 1)
  assert.equal(fresh.manifest.packs.services, 'abcdef0123456789')
  assert.equal(fresh.fresh, true)
  // Past the usable age it is not returned at all: a week-old hash points at a pack the server may not serve.
  assert.equal(readManifest(storage, 5000 + MANIFEST_MAX_AGE_MS + 1), null)
  clearManifest(storage)
  assert.equal(readManifest(storage, 5000), null)
})

test('a damaged stored manifest is ignored rather than trusted', () => {
  const storage = mem()
  storage.setItem(MANIFEST_KEY, '{not json')
  assert.equal(readManifest(storage, 1000), null)
  storage.setItem(MANIFEST_KEY, JSON.stringify({ at: 1000, manifest: { schemaVersion: 9 } }))
  assert.equal(readManifest(storage, 1000), null)
})

test('a manifest that does not validate is never written', () => {
  const storage = mem()
  assert.equal(writeManifest(storage, { schemaVersion: 2 }, 1000), false)
  assert.equal(storage.m.size, 0)
})

test('every class the client knows is named here', () => {
  // cardTemplates joined on 17 Dec 2026: the daily cards the owner edits in the studio had no class of their own, so
  // they only ever reached a device through the six-hour Firestore read. Muse asked for the class; the guard keeps its
  // meaning - this list is every class the client knows, and a class added anywhere else has to be added here too.
  // profileAssets and customAvatars joined on 19 Dec 2026 by the owner's decision: the app reads the studio
  // assets and the custom avatar list off this channel, not off settings/*, so the class has to exist for the
  // publish to carry it. The guard keeps its meaning: a class added anywhere else is added here too.
  assert.deepEqual([...PACK_CLASSES].sort(), ['appContent', 'brandReference', 'cairoBusTariff', 'cardTemplates', 'customAvatars', 'intercityData', 'prayerCard', 'productVerdicts', 'profileAssets', 'services', 'transitData'])
})
