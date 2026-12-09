// A source that did not answer is not a source with nothing new.
//
// The radar scan used to swallow a failed fetch and answer {items: [], checkedAt}, and the screen printed
// «الفحص ما رجّعش نتايج في المرة دي» — the same sentence it prints when the source answered with nothing.
// The scan now says which of the two happened, so an empty screen can no longer mean a silent outage.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import handler from '../api/radar.js'

const SECRET = 'synthetic-cron-secret'

const call = async (query, fetcher) => {
  const original = globalThis.fetch
  const previous = process.env.CRON_SECRET
  process.env.CRON_SECRET = SECRET
  globalThis.fetch = fetcher
  try {
    const res = { setHeader() {}, getHeader() {}, status(code) { this.code = code; return this }, json(value) { this.value = value; return this }, end() { return this } }
    await handler({ method: 'GET', query, headers: { authorization: `Bearer ${SECRET}` }, body: {} }, res)
    return res
  } finally {
    globalThis.fetch = original
    if (previous === undefined) delete process.env.CRON_SECRET; else process.env.CRON_SECRET = previous
  }
}

test('a schools source that throws is reported as a failed source, not as an empty result', async () => {
  const res = await call({ mode: 'schools' }, async () => { throw new Error('offline') })
  assert.equal(res.code, 200)
  assert.deepEqual(res.value.items, [])
  assert.equal(res.value.sourceFailed, true)
})

test('a schools source that answers with an error status is a failed source too', async () => {
  const res = await call({ mode: 'schools' }, async () => new Response('nope', { status: 500 }))
  assert.equal(res.value.sourceFailed, true)
  assert.deepEqual(res.value.items, [])
})

test('a news scan counts the topics that did not answer', async () => {
  const res = await call({ mode: 'gov' }, async () => { throw new Error('down') })
  assert.equal(res.code, 200)
  assert.deepEqual(res.value.items, [])
  assert.ok(res.value.failedTopics > 0, 'every topic that failed is counted')
})

test('an answer with nothing in it is not a failure, and the two are told apart', async () => {
  const res = await call({ mode: 'gov' }, async () => new Response('<rss><channel></channel></rss>', { status: 200 }))
  assert.deepEqual(res.value.items, [])
  assert.equal(res.value.failedTopics, 0, 'the source answered; it simply had nothing new')
})

test('the screen says the source did not answer instead of «مفيش جديد»', () => {
  const screen = readFileSync(new URL('../src/AdminRadar.jsx', import.meta.url), 'utf8')
  const failedAt = screen.indexOf("if (j.sourceFailed) {")
  const partialAt = screen.indexOf('} else if (j.failedTopics) {')
  const emptyAt = screen.indexOf('الفحص ما رجّعش نتايج في المرة دي')
  assert.ok(failedAt > 0, 'the screen reads the flag')
  assert.ok(failedAt < emptyAt, 'and decides before the «no results» sentence')
  assert.ok(partialAt > failedAt, 'a partial scan says how many sources did not answer')
  assert.ok(screen.includes('المصدر ما ردّش المرة دي'), 'with its own sentence')
})
