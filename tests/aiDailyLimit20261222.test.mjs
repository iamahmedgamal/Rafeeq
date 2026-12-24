// Three ways the AI daily limit did not hold (independent review W5-3 and W5-4).
//
// 1. An anonymous session counted as its own uid, and an anonymous uid is free to mint: the public web key hands out a
//    fresh one per call, so each loop iteration carried a new daily allowance. Anonymous now shares the network bucket.
// 2. The guest key read cf-connecting-ip only when req.cf was set, then fell back to x-forwarded-for - which the caller
//    wrote - and to req.socket, which the Pages shim leaves undefined, so every visitor shared one "unknown" bucket.
// 3. The conditional counter write was fire-and-forget, so parallel questions all read the same count, one write won and
//    all of them called the model; and a read error counted as zero used.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { aiQuotaKey, guestKeyFromReq } from '../api/ai.js'

test('a signed-in person is counted as themselves, an anonymous session is not', () => {
  const req = { headers: { 'cf-connecting-ip': '203.0.113.9' } }
  assert.equal(aiQuotaKey({ uid: 'u_real', isAnonymous: false }, req), 'u_real')
  const anon = aiQuotaKey({ uid: 'anon_fresh_every_call', isAnonymous: true }, req)
  assert.equal(anon, guestKeyFromReq(req), 'an anonymous session shares the network bucket')
  assert.notEqual(anon, 'anon_fresh_every_call')
})

test('two anonymous sessions from one address share one bucket, two addresses do not', () => {
  const a = guestKeyFromReq({ cf: {}, headers: { 'cf-connecting-ip': '203.0.113.9' } })
  const b = guestKeyFromReq({ cf: {}, headers: { 'cf-connecting-ip': '203.0.113.9' } })
  const c = guestKeyFromReq({ cf: {}, headers: { 'cf-connecting-ip': '198.51.100.4' } })
  assert.equal(a, b)
  assert.notEqual(a, c)
})

test('the guest key reads the edge-written headers, not a socket the shim never sets', () => {
  // After the router fix, x-forwarded-for is written from cf-connecting-ip; either one gives the same key.
  const viaEdge = guestKeyFromReq({ cf: {}, headers: { 'cf-connecting-ip': '203.0.113.9' } })
  const viaForwarded = guestKeyFromReq({ cf: {}, headers: { 'x-forwarded-for': '203.0.113.9' } })
  assert.equal(viaEdge, viaForwarded)
  // A request with no address at all is one shared bucket, not one bucket per request.
  assert.equal(guestKeyFromReq({ headers: {} }), guestKeyFromReq({ headers: {} }))
})

test('the counter write is checked, and a failed read falls back instead of granting a free question', () => {
  const src = fs.readFileSync(new URL('../api/ai.js', import.meta.url), 'utf8')
  // The lock moved into claimAiQuota on 25 Dec 2026: the write is still checked and still acted on, and a request that
  // cannot win it is refused instead of reaching the model. tests/reviewBatch3P1.test.mjs runs the function against a
  // lost write; this test keeps the source honest about where the check lives.
  assert.match(src, /const claimed = await fetcher\(/, 'the conditional write result is kept')
  assert.match(src, /if \(claimed && claimed\.ok\) return \{ ok: true, used: count \}/, 'and acted on')
  assert.match(src, /reason: 'limit_unavailable'/, 'a read that failed answers the fallback')
  assert.match(src, /await claimAiQuota\(/, 'the route uses the claim rather than a write of its own')
  assert.doesNotMatch(src, /\.catch\(\(\) => \{\}\)\n\s*\} catch \{\}/, 'the counter write is not fire-and-forget')
})
