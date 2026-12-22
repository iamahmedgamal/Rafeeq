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
