// A product suggestion is a queue row anyone signed in can add, and the only limit was one row per (member, day, item).
// A member could fill radarQueue with a hundred different names. Two ceilings now: ten a day for the member, two
// hundred a day for the queue, both claimed with a conditional write so two requests cannot both pass (25 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { claimSuggestQuota, SUGGEST_PER_USER_DAILY, SUGGEST_QUEUE_DAILY } from '../server/_products.js'

const ROOT = 'projects/p/databases/(default)/documents'
const json = body => ({ ok: true, json: async () => body })
const counter = count => ({ name: `${ROOT}/rateLimits/x`, updateTime: 'T' + count, fields: { count: { integerValue: String(count) } } })

// One store: a map of counter id -> count, and a commit that applies the write it is given.
function store(counts = {}) {
  const state = { counts: { ...counts }, writes: [] }
  const fetcher = async (url, opts = {}) => {
    if (!opts.method) {
      const id = decodeURIComponent(url.split('/rateLimits/')[1])
      if (!(id in state.counts)) return { ok: false, status: 404, json: async () => ({}) }
      return json(counter(state.counts[id]))
    }
    const body = JSON.parse(opts.body)
    for (const write of body.writes) {
      const id = decodeURIComponent(write.update.name.split('/rateLimits/')[1])
      const value = Number(write.update.fields.count.integerValue)
      state.counts[id] = value
      state.writes.push([id, value])
    }
    return json({})
  }
  return { state, fetcher }
}

test('the ceilings are ten for the member and two hundred for the queue', () => {
  assert.equal(SUGGEST_PER_USER_DAILY, 10)
  assert.equal(SUGGEST_QUEUE_DAILY, 200)
})

test('a member under both ceilings is counted and allowed', async () => {
  const { state, fetcher } = store({ 'product_suggest_u1_2026-12-25': 3, 'product_suggest_queue_2026-12-25': 40 })
  const out = await claimSuggestQuota({ base: 'https://fs/v1', root: ROOT, headers: {}, uid: 'u1', day: '2026-12-25', fetcher })
  assert.equal(out.ok, true)
  assert.deepEqual(state.writes, [['product_suggest_u1_2026-12-25', 4], ['product_suggest_queue_2026-12-25', 41]])
})

test('the tenth suggestion is the last one, and the eleventh is refused before the queue counter moves', async () => {
  const { state, fetcher } = store({ 'product_suggest_u1_2026-12-25': 10, 'product_suggest_queue_2026-12-25': 40 })
  const out = await claimSuggestQuota({ base: 'https://fs/v1', root: ROOT, headers: {}, uid: 'u1', day: '2026-12-25', fetcher })
  assert.equal(out.ok, false)
  assert.equal(out.code, 'product_suggest_daily_limit')
  assert.deepEqual(state.writes, [], 'nothing is counted for a refused suggestion')
})

test('a full queue refuses everyone, and says which ceiling it was', async () => {
  const { fetcher } = store({ 'product_suggest_u1_2026-12-25': 0, 'product_suggest_queue_2026-12-25': 200 })
  const out = await claimSuggestQuota({ base: 'https://fs/v1', root: ROOT, headers: {}, uid: 'u1', day: '2026-12-25', fetcher })
  assert.equal(out.ok, false)
  assert.equal(out.code, 'product_suggest_queue_full')
})

test('a counter that cannot be read is a refusal, not a free suggestion', async () => {
  const fetcher = async () => ({ ok: false, status: 500, json: async () => ({}) })
  const out = await claimSuggestQuota({ base: 'https://fs/v1', root: ROOT, headers: {}, uid: 'u1', day: '2026-12-25', fetcher })
  assert.equal(out.ok, false)
  assert.equal(out.code, 'product_suggest_limit_unavailable')
})

test('the submit path claims the quota and answers a code the screen can translate', () => {
  const source = readFileSync(new URL('../server/_products.js', import.meta.url), 'utf8')
  assert.match(source, /const quota = await claimSuggestQuota\(/)
  assert.match(source, /product_suggest_daily_limit/)
  assert.match(source, /product_suggest_queue_full/)
  const texts = readFileSync(new URL('../src/admin/serverErrorText.js', import.meta.url), 'utf8')
  for (const code of ['product_suggest_daily_limit', 'product_suggest_queue_full', 'product_suggest_limit_unavailable']) {
    assert.match(texts, new RegExp(`${code}: \\{ ar:`), `${code} has an Arabic and an English line`)
  }
})
