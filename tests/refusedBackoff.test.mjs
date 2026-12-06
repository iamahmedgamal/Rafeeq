import test from 'node:test'
import assert from 'node:assert/strict'
import { RETRY_MS, refusedKey, markRefused, refusedRecently, clearRefused, keepStoredPublication } from '../src/utils/configPublication.js'
import { REF_BACKOFF_MS } from '../src/utils/refCache.js'
import { normalizeAppContent } from '../src/utils/appContent.js'

const mem = () => { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } }

test('the retry window is the same 15 minutes refCache uses after a failed read', () => {
  assert.equal(RETRY_MS, 15 * 60 * 1000)
  assert.equal(RETRY_MS, REF_BACKOFF_MS)
})

test('a kind that was never refused is asked for straight away', () => {
  assert.equal(refusedRecently('appContent', 1000, mem()), false)
})

test('a refused kind is not asked for again inside the window, and is asked for after it', () => {
  const storage = mem()
  markRefused('appContent', 1000, storage)
  assert.equal(refusedRecently('appContent', 1000 + RETRY_MS - 1, storage), true)
  assert.equal(refusedRecently('appContent', 1000 + RETRY_MS, storage), false)
})

test('the mark is per kind', () => {
  const storage = mem()
  markRefused('appContent', 1000, storage)
  assert.equal(refusedRecently('brandReference', 1500, storage), false)
  assert.equal(storage.m.get(refusedKey('appContent')), '1000')
})

test('a good publication clears the mark', () => {
  const storage = mem()
  markRefused('appContent', 1000, storage)
  clearRefused('appContent', storage)
  assert.equal(refusedRecently('appContent', 1500, storage), false)
})

test('a mark from the future (clock change) is ignored rather than trusted for hours', () => {
  const storage = mem()
  markRefused('appContent', 10 * 3600e3, storage)
  assert.equal(refusedRecently('appContent', 1000, storage), false)
})

test('missing storage never throws', () => {
  assert.equal(refusedRecently('appContent', 1000, null), false)
})

test('a refused document is marked, a published one is not', () => {
  const good = { kind: 'variants', serviceId: 'id-card', variantId: 'renew', patch: { note: 'ملاحظة' }, sourceUrl: 'https://digital.gov.eg/', sourceDate: '2026-11-22' }
  assert.equal(keepStoredPublication(normalizeAppContent, { schemaVersion: 1, items: [{ kind: 'variants' }] }), true)
  assert.equal(keepStoredPublication(normalizeAppContent, { schemaVersion: 1, items: [good] }), false)
  assert.equal(keepStoredPublication(normalizeAppContent, { schemaVersion: 1, items: [] }), false)
  assert.equal(keepStoredPublication(normalizeAppContent, null), false)
})
