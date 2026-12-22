// A campaign key that is claimed and then not used is a campaign that can never be sent: the retry answers
// "already sent" while nothing went out (independent review, W5-2). The claim is now released on every path that
// sends nothing, and a truncated broadcast says it was truncated instead of looking complete (W5-1).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { MAX_BROADCAST_TOKENS, releaseSendKey } from '../api/notify.js'

const base = 'https://fs.test/projects/p/databases/(default)/documents'

test('releasing a key deletes the claim row the same way it was created', async () => {
  const seen = []
  const real = globalThis.fetch
  globalThis.fetch = async (url, options = {}) => {
    seen.push({ url: String(url), method: options.method, auth: (options.headers || {}).Authorization })
    return { ok: true, status: 200 }
  }
  try {
    assert.equal(await releaseSendKey(base, 'ds-token', 'campaign_2026_12_22'), true)
  } finally { globalThis.fetch = real }
  assert.equal(seen.length, 1)
  assert.equal(seen[0].url, `${base}/auditLog/send_campaign_2026_12_22`)
  assert.equal(seen[0].method, 'DELETE')
  assert.equal(seen[0].auth, 'Bearer ds-token')
})

test('a release that fails does not throw at the caller', async () => {
  const real = globalThis.fetch
  globalThis.fetch = async () => { throw new Error('network down') }
  try {
    assert.equal(await releaseSendKey(base, 'ds-token', 'k_12345678'), false)
  } finally { globalThis.fetch = real }
})

test('every path that sends nothing gives the key back', () => {
  const src = fs.readFileSync(new URL('../api/notify.js', import.meta.url), 'utf8')
  const body = src.slice(src.indexOf('const claim = await claimSendKey'))
  for (const marker of [
    "reason: 'no_devices'",
    "reason: 'tokens_unavailable'"
  ]) {
    const at = body.indexOf(marker)
    assert.ok(at > -1, 'missing return: ' + marker)
    const before = body.slice(Math.max(0, at - 400), at)
    assert.match(before, /await release\(\)/, 'the path returning ' + marker + ' must release the claim first')
  }
  assert.ok(body.includes('truncated = tokens.size > MAX_BROADCAST_TOKENS'), 'the cut is measured')
  assert.ok(body.includes('truncated: true, cappedAt: MAX_BROADCAST_TOKENS'), 'and reported')
  assert.ok(MAX_BROADCAST_TOKENS >= 100, 'the cap is a real number')
})
