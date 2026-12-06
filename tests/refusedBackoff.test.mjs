import test from 'node:test'
import assert from 'node:assert/strict'
import { markRefused, refusedRecently, clearRefused } from '../src/utils/configPublication.js'
import { REF_BACKOFF_MS } from '../src/utils/refCache.js'

const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } }

test('the backoff is the same 15 minutes refCache uses', () => {
  assert.equal(REF_BACKOFF_MS, 15 * 60 * 1000)
})

test('a kind that was never refused is not held back', () => {
  assert.equal(refusedRecently('appContent', 1000, mem()), false)
})

test('a refused kind is held back for 15 minutes and then retried', () => {
  const s = mem()
  markRefused('appContent', 1000, s)
  assert.equal(refusedRecently('appContent', 1000 + REF_BACKOFF_MS - 1, s), true)
  assert.equal(refusedRecently('appContent', 1000 + REF_BACKOFF_MS, s), false)
})

test('the mark is per kind', () => {
  const s = mem()
  markRefused('appContent', 1000, s)
  assert.equal(refusedRecently('brandReference', 1500, s), false)
})

test('a good publication clears the mark', () => {
  const s = mem()
  markRefused('appContent', 1000, s)
  clearRefused('appContent', s)
  assert.equal(refusedRecently('appContent', 1500, s), false)
})

test('a mark from the future (clock change) is ignored, not trusted forever', () => {
  const s = mem()
  markRefused('appContent', 10 * 3600e3, s)
  assert.equal(refusedRecently('appContent', 1000, s), false)
})

test('missing storage never throws', () => {
  assert.equal(refusedRecently('appContent', 1000, null), false)
})
