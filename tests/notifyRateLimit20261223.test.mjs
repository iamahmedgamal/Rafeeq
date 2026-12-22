// P0 #4 (Muse, 22 Dec 2026): the notify endpoint had no server-side ceiling. Idempotency stopped the same campaign
// twice, but nothing stopped a person (or a stuck loop, or a second tab) sending campaign after campaign: every one of
// them a push to every device. The window is the rateLimits shape the rest of the API already uses, keyed by the person
// who pressed send, and a broadcast is held far lower than a targeted message.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { NOTIFY_MAX_BROADCAST, NOTIFY_MAX_TARGETED, NOTIFY_WINDOW_MS, takeNotifyBudget } from '../api/notify.js'

const base = 'https://fs.test/projects/p/databases/(default)/documents'
const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

function fakeStore(seed = null) {
  const state = { doc: seed, commits: [], reads: 0 }
  const fetcher = async (url, opts = {}) => {
    if (String(url).endsWith(':commit')) {
      state.commits.push(JSON.parse(opts.body).writes[0])
      return response({ commitTime: '2026-12-23T00:00:00Z', writeResults: [{}] })
    }
    state.reads++
    if (!state.doc) return response({}, 404)
    return response({ fields: {
      windowStartMs: { integerValue: String(state.doc.windowStartMs) },
      count: { integerValue: String(state.doc.count) }
    } })
  }
  return { state, fetcher }
}

test('a send inside the window is counted, and the window does not slide', async () => {
  const now = Date.parse('2026-12-23T00:30:00Z')
  const { state, fetcher } = fakeStore({ windowStartMs: now - 10 * 60 * 1000, count: 2 })
  assert.equal(await takeNotifyBudget({ base, token: 't', actorId: 'staff@example.test', all: false, now, fetcher }), 'ok')
  const fields = state.commits[0].update.fields
  assert.equal(fields.count.integerValue, '3', 'this send is counted')
  assert.equal(fields.windowStartMs.integerValue, String(now - 10 * 60 * 1000), 'the window keeps its start')
})

test('a new window starts at the first send after it', async () => {
  const now = Date.parse('2026-12-23T02:00:00Z')
  const { state, fetcher } = fakeStore({ windowStartMs: now - NOTIFY_WINDOW_MS - 1000, count: 99 })
  assert.equal(await takeNotifyBudget({ base, token: 't', actorId: 'staff@example.test', all: true, now, fetcher }), 'ok')
  const fields = state.commits[0].update.fields
  assert.equal(fields.count.integerValue, '1')
  assert.equal(fields.windowStartMs.integerValue, String(now))
})

test('a broadcast is held to its own, lower ceiling, and a refusal counts nothing', async () => {
  const now = Date.parse('2026-12-23T00:30:00Z')
  const { state, fetcher } = fakeStore({ windowStartMs: now - 1000, count: NOTIFY_MAX_BROADCAST })
  assert.equal(await takeNotifyBudget({ base, token: 't', actorId: 'staff@example.test', all: true, now, fetcher }), 'limited')
  assert.equal(state.commits.length, 0, 'a refused send writes nothing')
  // The same count is still under the targeted ceiling: sending to one person is not the same act as sending to all.
  const targeted = fakeStore({ windowStartMs: now - 1000, count: NOTIFY_MAX_BROADCAST })
  assert.equal(await takeNotifyBudget({ base, token: 't', actorId: 'staff@example.test', all: false, now, fetcher: targeted.fetcher }), 'ok')
  assert.ok(NOTIFY_MAX_TARGETED > NOTIFY_MAX_BROADCAST)
})

test('an unreadable counter is reported, not silently treated as room', async () => {
  const fetcher = async () => response({}, 500)
  assert.equal(await takeNotifyBudget({ base, token: 't', actorId: 'staff@example.test', all: false, fetcher }), 'unavailable')
})

test('a refusal gives the idempotency key back, so the same campaign can be retried', () => {
  const src = fs.readFileSync(new URL('../api/notify.js', import.meta.url), 'utf8')
  const at = src.indexOf("if (budget === 'limited')")
  assert.ok(at > -1, 'the handler refuses a limited send')
  const block = src.slice(at, src.indexOf('return res.status(429)', at))
  assert.match(block, /releaseSendKey\(base, dsToken, idempotencyKey\)/, 'the key is released before the 429')
})

// Independent review, 23 Dec 2026: the counter was written as a plain update, so two tabs that read the same count both
// wrote used+1 and one send disappeared from the total - the exact situation the ceiling exists for. The write now
// carries the updateTime it was read at, and a request that loses the commit is refused instead of waved through.
test('two sends at the same moment cannot both spend the last slot', async () => {
  const now = Date.parse('2026-12-23T00:30:00Z')
  const state = { count: NOTIFY_MAX_TARGETED - 1, windowStartMs: now - 1000, updateTime: 'v1', commits: 0 }
  const fetcher = async (url, opts = {}) => {
    if (String(url).endsWith(':commit')) {
      const write = JSON.parse(opts.body).writes[0]
      const expect = write.currentDocument?.updateTime
      // Firestore answers 409 when the document is not at the version the write was planned on.
      if (!expect || expect !== state.updateTime) return response({ error: { code: 409 } }, 409)
      state.commits++
      state.count = Number(write.update.fields.count.integerValue)
      state.updateTime = 'v' + (state.commits + 1)
      return response({ commitTime: '2026-12-23T00:30:00Z', writeResults: [{}] })
    }
    return response({
      updateTime: state.updateTime,
      fields: { windowStartMs: { integerValue: String(state.windowStartMs) }, count: { integerValue: String(state.count) } }
    })
  }
  // Both read the same count before either writes: the second read happens while the first is still uncommitted.
  const [a, b] = await Promise.all([
    takeNotifyBudget({ base, token: 't', actorId: 'staff@example.test', all: false, now, fetcher }),
    takeNotifyBudget({ base, token: 't', actorId: 'staff@example.test', all: false, now, fetcher })
  ])
  assert.deepEqual([a, b].sort(), ['limited', 'ok'], `one slot, one winner: ${a}/${b}`)
  assert.equal(state.count, NOTIFY_MAX_TARGETED, 'the counter never passes the ceiling')
})
