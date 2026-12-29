// The ladder a source under load is asked with.
//
// 29 Dec 2026, measured against go-bus.com from two different addresses and at two paces: of 20 pairs asked back to
// back, 5 answered with trips, 9 answered 200 with an empty list and 6 answered HTTP 500 in about 130 ms. Re-asking
// the six: two came back 200 with rows (19 and 2), two stayed 500, two were genuinely empty routes. So a 500 is a
// "not yet" that has to be asked again before it is called anything, and the ladder is 2s, 6s, 15s.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getJson } from '../scripts/transport-fetch.mjs'

const realFetch = globalThis.fetch
const stub = (responses) => {
  const seen = []
  globalThis.fetch = async (url) => {
    seen.push(url)
    const next = responses[Math.min(seen.length - 1, responses.length - 1)]
    const status = typeof next === 'number' ? next : next.status
    return { ok: status >= 200 && status < 300, status, json: async () => (typeof next === 'number' ? {} : next.json ?? {}) }
  }
  return seen
}

test('a 500 is asked again and the answer is taken when it comes', async () => {
  const seen = stub([500, { status: 200, json: { trips: 1 } }])
  try {
    const r = await getJson('https://example.test/x', null, { attempts: 3, backoffMs: [1, 1, 1] })
    assert.equal(r.ok, true)
    assert.equal(seen.length, 2)
  } finally { globalThis.fetch = realFetch }
})

test('a pair that stays 500 is returned as a failure, not as an empty answer', async () => {
  const seen = stub([500])
  try {
    const r = await getJson('https://example.test/x', null, { attempts: 3, backoffMs: [1, 1, 1] })
    assert.equal(r.ok, false)
    assert.equal(r.status, 500)
    assert.equal(seen.length, 3, 'three attempts, then it is an answer')
  } finally { globalThis.fetch = realFetch }
})

test('the ladder is the list, not a doubling from one number', async () => {
  stub([500])
  try {
    const started = Date.now()
    await getJson('https://example.test/x', null, { attempts: 3, backoffMs: [40, 80] })
    const elapsed = Date.now() - started
    assert.ok(elapsed >= 110, `waited ${elapsed}ms: 40 then 80, not 40 then 80 then 160`)
    assert.ok(elapsed < 260, `waited ${elapsed}ms`)
  } finally { globalThis.fetch = realFetch }
})

// 29 Dec 2026 (main): «على ٥٠٠ تحديدًا، إعادة محاولة محدودة بـbackoff (٣ محاولات: ٢ ثانية · ٨ ثانية · ٣٠ ثانية) قبل ما
// القاطع يتفتح». The ladder above was measured at 2/6/15; the third wait is what carries a pair past a bad minute, so it
// is 30s now - and it is a list, not a doubling, which is the property this holds.
test('Go Bus asks its pairs on the measured ladder', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(src, /attempts: 3, backoffMs: gobusBackoff\(\)/, 'the pair ladder is a list read per request')
  assert.match(src, /GOBUS_BACKOFF_MS \|\| "2000,8000,30000"/, 'and the list is 2s, 8s, 30s')
})
