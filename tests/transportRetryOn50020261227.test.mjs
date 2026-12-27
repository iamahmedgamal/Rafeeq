// 27 Dec 2026: a targeted Go Bus pass had 1,205 of its 1,512 pairs answered with HTTP 500 and no retry at all, so a
// rate limit cost the day. A 5xx is "not now", not "never": it is retried with a backoff. 401/403/429 still stop the
// source at once - those are the door closing, and retrying them is how an account gets blocked.
import test from 'node:test'
import assert from 'node:assert/strict'
import { getJson } from '../scripts/transport-fetch.mjs'

const withFetch = async (answers, run) => {
  const calls = []
  const original = globalThis.fetch
  globalThis.fetch = async (url) => {
    calls.push(String(url))
    const next = answers[Math.min(calls.length - 1, answers.length - 1)]
    if (next === 'throw') throw new Error('network down')
    return { ok: next < 400, status: next, json: async () => ({ ok: true }) }
  }
  try { return { result: await run(), calls } } finally { globalThis.fetch = original }
}

test('a 500 is retried with a backoff and can still succeed', async () => {
  const { result, calls } = await withFetch([500, 503, 200], () => getJson('https://example.invalid/x', null, { attempts: 3, backoffMs: 1 }))
  assert.equal(result.ok, true)
  assert.equal(calls.length, 3, 'the pair was asked again instead of being written off')
})

test('a 500 that keeps answering stops after the attempts, not for ever', async () => {
  const { result, calls } = await withFetch([500], () => getJson('https://example.invalid/x', null, { attempts: 3, backoffMs: 1 }))
  assert.equal(result.ok, false)
  assert.equal(result.status, 500)
  assert.equal(calls.length, 3)
})

test('a 429 is not retried: the door is closed, and knocking again is how an account gets blocked', async () => {
  const { result, calls } = await withFetch([429], () => getJson('https://example.invalid/x', null, { attempts: 3, backoffMs: 1 }))
  assert.equal(result.ok, false)
  assert.equal(result.status, 429)
  assert.equal(calls.length, 1)
})

test('a network failure still retries, as it did before', async () => {
  const { result, calls } = await withFetch(['throw', 200], () => getJson('https://example.invalid/x', null, { attempts: 3, backoffMs: 1 }))
  assert.equal(result.ok, true)
  assert.equal(calls.length, 2)
})
