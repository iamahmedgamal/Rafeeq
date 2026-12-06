import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadFeedTimer, saveFeedTimer, FEED_TIMER_KEY, FEED_TIMER_MAX_MS } from '../src/utils/infantTimer.js'

const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m } }
const NOW = 1_800_000_000_000
const timer = o => ({ startedAt: NOW - 600000, childId: 'c1', childName: 'A', note: '', ...o })

test('a saved timer comes back after a reload', () => {
  const st = mem(); saveFeedTimer(st, timer())
  assert.deepEqual(loadFeedTimer(st, NOW), timer())
})
test('stopping clears it', () => {
  const st = mem(); saveFeedTimer(st, timer()); saveFeedTimer(st, null)
  assert.equal(st.m.has(FEED_TIMER_KEY), false); assert.equal(loadFeedTimer(st, NOW), null)
})
test('older than 4 hours is discarded and removed', () => {
  const st = mem(); saveFeedTimer(st, timer({ startedAt: NOW - FEED_TIMER_MAX_MS - 1 }))
  assert.equal(loadFeedTimer(st, NOW), null); assert.equal(st.m.has(FEED_TIMER_KEY), false)
})
test('exactly 4 hours is kept', () => {
  const st = mem(); saveFeedTimer(st, timer({ startedAt: NOW - FEED_TIMER_MAX_MS }))
  assert.ok(loadFeedTimer(st, NOW))
})
test('garbage, a missing child or a future start is discarded', () => {
  for (const raw of ['{bad', '{}', JSON.stringify({ startedAt: 'x', childId: 'c' }), JSON.stringify({ startedAt: NOW, childId: '' }), JSON.stringify({ startedAt: NOW + 3600000, childId: 'c' })]) {
    const st = mem(); st.setItem(FEED_TIMER_KEY, raw)
    assert.equal(loadFeedTimer(st, NOW), null)
  }
})
test('a missing or throwing storage never breaks the screen', () => {
  assert.equal(loadFeedTimer(null, NOW), null)
  assert.equal(loadFeedTimer({ getItem() { throw new Error('x') } }, NOW), null)
  saveFeedTimer({ setItem() { throw new Error('x') }, removeItem() { throw new Error('x') } }, timer())
})
test('the timer keeps the child it was started for', () => {
  const st = mem(); saveFeedTimer(st, timer({ childId: 'c2', childName: 'B' }))
  assert.equal(loadFeedTimer(st, NOW).childId, 'c2')
})
test('InfantTracker loads and saves through the helper', () => {
  const it = readFileSync(new URL('../src/components/InfantTracker.jsx', import.meta.url), 'utf8')
  assert.ok(it.includes('useState(() => loadFeedTimer(localStorage))'))
  assert.ok(it.includes('saveFeedTimer(localStorage, t)'))
})
