// A home open must not read the counts family. It was the biggest recurring cost of opening the console: several
// server-side counts plus one count per version, fired every time anyone opened it. The counts are now read when a
// section that needs them is opened, and the answer is kept for the session.
//
// These assertions are the budget: the home screen's automatic families, and the cache that stops a second screen
// from paying again.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { readCountCache, writeCountCache, withCountCache, COUNT_READERS, readSessionValue, writeSessionValue } from '../src/admin/countCache.js'

const source = fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const autoLine = source.match(/const AUTO_FAMILIES=\[([^\]]*)\]/)

test('the home screen does not read the counts family on open', () => {
  assert.ok(autoLine, 'AUTO_FAMILIES is where the home screen declares what it reads on open')
  const families = autoLine[1].split(',').map(x => x.trim().replace(/^'|'$/g, '')).filter(Boolean)
  assert.ok(!families.includes('counts'), 'counts must not be read on open: it is the biggest recurring bucket')
  assert.deepEqual(families, ['users', 'queues', 'release'], 'the automatic set is the one that was agreed')
})

test('a count read is answered from the session the second time, without touching Firestore', async () => {
  const store = new Map()
  globalThis.sessionStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
  let calls = 0
  const readers = { usersTotal: async () => { calls += 1; return { value: 1234 } } }
  withCountCache(readers, () => 1_000)
  const first = await readers.usersTotal()
  const second = await readers.usersTotal()
  assert.equal(first.value, 1234)
  assert.deepEqual(second, first)
  assert.equal(calls, 1, 'the second read came from the session, not from Firestore')
  delete globalThis.sessionStorage
})

test('a cached count older than the session window is not served', async () => {
  const store = new Map()
  globalThis.sessionStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
  writeCountCache('installs', { value: 7 }, 1_000)
  assert.equal(readCountCache(1_000).values.installs.value, 7)
  assert.equal(readCountCache(1_000 + 7 * 3600e3), null, 'seven hours later the answer is not the session any more')
  delete globalThis.sessionStorage
})

test('every count reader the console knows about is wrapped', () => {
  assert.deepEqual([...COUNT_READERS].sort(), ['eventsAll', 'eventsTotal', 'installs', 'subsCount', 'tokens', 'userCounts', 'usersTotal'].sort())
})

test('the assistant summary is asked for once per session, not once per home visit', () => {
  const store = new Map()
  globalThis.sessionStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
  assert.equal(readSessionValue('ai_stats', 1_000), null, 'nothing cached yet')
  writeSessionValue('ai_stats', { total: 12, ok: 11 }, 1_000)
  assert.deepEqual(readSessionValue('ai_stats', 2_000), { total: 12, ok: 11 })
  assert.equal(readSessionValue('ai_stats', 1_000 + 7 * 3600e3), null, 'an old summary is not served as current')
  const admin = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
  assert.match(admin, /readSessionValue\('ai_stats'\)/, 'the home effect must read the session before calling the server')
  delete globalThis.sessionStorage
})
