// A vote, a report and a best-answer pick each cost one Firestore write and had no per-member ceiling: one account
// could sweep every post in the community, or open a report on everything it can see, and the counters, the auto-hide
// and the owner's inbox all followed (independent review). This exercises the counter against a fake Firestore.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { overActionLimit } from '../api/community.js'

const sa = { project_id: 'demo-rafeeq' }
const base = 'https://firestore.googleapis.com/v1/projects/demo-rafeeq/databases/(default)/documents'
const headers = {}

function fakeFirestore() {
  const docs = new Map()
  globalThis.fetch = async (url, opts = {}) => {
    if (String(url).endsWith(':commit')) {
      for (const w of JSON.parse(opts.body).writes) {
        const key = decodeURIComponent(w.update.name.split('/rateLimits/')[1])
        docs.set(key, Number(w.update.fields.count.integerValue))
      }
      return { ok: true, status: 200, json: async () => ({}) }
    }
    const key = decodeURIComponent(String(url).split('/rateLimits/')[1])
    if (!docs.has(key)) return { ok: false, status: 404, json: async () => ({}) }
    return { ok: true, status: 200, json: async () => ({ fields: { count: { integerValue: String(docs.get(key)) } }, updateTime: 't' }) }
  }
  return docs
}

test('a member is stopped one request past the ceiling, and only for that action', async () => {
  const realNow = Date.now
  Date.now = () => 1766400000000 // a fixed minute, so the window cannot roll mid-test
  try {
    fakeFirestore()
    for (let i = 0; i < 6; i++) assert.equal(await overActionLimit(sa, base, headers, 'uid_a', 'report', 6, 3600000), false, `report ${i + 1}`)
    assert.equal(await overActionLimit(sa, base, headers, 'uid_a', 'report', 6, 3600000), true, 'the 7th report is refused')
    assert.equal(await overActionLimit(sa, base, headers, 'uid_a', 'vote', 6, 3600000), false, 'voting has its own counter')
    assert.equal(await overActionLimit(sa, base, headers, 'uid_b', 'report', 6, 3600000), false, 'another member is not affected')
  } finally {
    Date.now = realNow
  }
})

test('an id that is not safe is refused before any read', async () => {
  let called = false
  globalThis.fetch = async () => { called = true; return { ok: false, status: 404 } }
  assert.equal(await overActionLimit(sa, base, headers, 'a/b', 'vote', 10, 60000), true)
  assert.equal(called, false)
})

test('the three actions that had no ceiling now call it', () => {
  const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
  for (const kind of ['vote', 'report', 'best']) {
    assert.ok(src.includes(`user.uid, '${kind}',`), `${kind} has a per-member limit`)
  }
})

test('two requests at once at the ceiling: exactly one is refused', async () => {
  const realNow = Date.now
  Date.now = () => 1766400000000
  try {
    // A fake that honours the preconditions, so the loser of the race sees a real 409 like Firestore gives.
    const store = new Map()
    let clock = 0
    globalThis.fetch = async (url, opts = {}) => {
      if (String(url).endsWith(':commit')) {
        const w = JSON.parse(opts.body).writes[0]
        const key = decodeURIComponent(w.update.name.split('/rateLimits/')[1])
        const cur = store.get(key)
        const pre = w.currentDocument || {}
        if (pre.exists === false && cur) return { ok: false, status: 409, json: async () => ({}) }
        if (pre.updateTime && (!cur || cur.updateTime !== pre.updateTime)) return { ok: false, status: 409, json: async () => ({}) }
        store.set(key, { count: Number(w.update.fields.count.integerValue), updateTime: `t${++clock}` })
        return { ok: true, status: 200, json: async () => ({}) }
      }
      const key = decodeURIComponent(String(url).split('/rateLimits/')[1])
      const cur = store.get(key)
      if (!cur) return { ok: false, status: 404, json: async () => ({}) }
      return { ok: true, status: 200, json: async () => ({ fields: { count: { integerValue: String(cur.count) } }, updateTime: cur.updateTime }) }
    }
    store.set(`rl_vote_uid_c_${Math.floor(1766400000000 / 60000)}`, { count: 4, updateTime: 't0' })
    const results = await Promise.all([
      overActionLimit(sa, base, headers, 'uid_c', 'vote', 5, 60000),
      overActionLimit(sa, base, headers, 'uid_c', 'vote', 5, 60000)
    ])
    assert.equal(results.filter(Boolean).length, 1, `one refused, one allowed: ${JSON.stringify(results)}`)
    assert.equal(await overActionLimit(sa, base, headers, 'uid_c', 'vote', 5, 60000), true, 'and the ceiling holds after the race')
  } finally {
    Date.now = realNow
  }
})

test('a store that is down does not lock members out', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) })
  assert.equal(await overActionLimit(sa, base, headers, 'uid_d', 'report', 6, 3600000), false)
})
