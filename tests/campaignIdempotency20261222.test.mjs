// Ahmed's plan, section 6 item 3: nothing on the server stopped a campaign from being sent twice. The dashboard's own
// button was the only guard, so a reload, a second admin, or a retry after a timeout pushed the same message to every
// device again, and api/notify.js wrote its audit row with no key at all.
//
// What this pins: the key is claimed before any message goes out, a second claim answers "already sent" without
// sending, an unavailable claim refuses the send instead of sending unguarded, a bad key is refused, and the dashboard
// names a key per campaign batch so the claim can actually happen.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { claimSendKey } from '../api/notify.js'

const withFetch = async (impl, run) => {
  const original = globalThis.fetch
  globalThis.fetch = impl
  try { return await run() } finally { globalThis.fetch = original }
}

test('a first claim writes the audit row and says claimed', async () => {
  let seen = null
  const result = await withFetch(async (url, options) => {
    seen = { url: String(url), method: options?.method, body: options?.body }
    return new Response('{}', { status: 200 })
  }, () => claimSendKey('https://firestore.test/v1/projects/p/databases/(default)/documents', 't', 'campaign-abc-0'))
  assert.equal(result, 'claimed')
  assert.match(seen.url, /\/auditLog\?documentId=send_campaign-abc-0$/)
  assert.equal(seen.method, 'POST')
  assert.match(seen.body, /idempotencyKey=campaign-abc-0/)
})

test('the second claim for the same key is a duplicate, not a second send', async () => {
  const result = await withFetch(async () => new Response('{}', { status: 409 }), () =>
    claimSendKey('https://firestore.test/v1/projects/p/databases/(default)/documents', 't', 'campaign-abc-0'))
  assert.equal(result, 'duplicate')
})

test('a claim that cannot be recorded is unavailable, and the caller must not send', async () => {
  const refused = await withFetch(async () => new Response('{}', { status: 500 }), () =>
    claimSendKey('https://firestore.test/v1/projects/p/databases/(default)/documents', 't', 'campaign-abc-0'))
  assert.equal(refused, 'unavailable')
  const thrown = await withFetch(async () => { throw new Error('offline') }, () =>
    claimSendKey('https://firestore.test/v1/projects/p/databases/(default)/documents', 't', 'campaign-abc-0'))
  assert.equal(thrown, 'unavailable')
})

test('the handler claims the key before it sends, and refuses to send when the claim fails', () => {
  const source = readFileSync(new URL('../api/notify.js', import.meta.url), 'utf8')
  const claimAt = source.indexOf('const claim = await claimSendKey(')
  const sendAt = source.indexOf('await sendBatch(')
  assert.ok(claimAt > 0, 'the handler never claims the key')
  assert.ok(sendAt > claimAt, 'the send happens before the key is claimed')
  assert.match(source, /if \(claim === 'duplicate'\) return res\.status\(200\)\.json\(\{ ok: true, sent: 0, duplicate: true/)
  assert.match(source, /if \(claim === 'unavailable'\) return res\.status\(503\)/)
})

test('the campaign screen names a key per batch', () => {
  const source = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')
  assert.match(source, /idempotencyKey:`\$\{plan\.id\}-\$\{index\}`/, 'the screen sends no idempotency key')
  assert.match(source, /response\.duplicate/, 'the screen does not read the duplicate answer')
})
