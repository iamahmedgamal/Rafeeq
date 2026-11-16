import { webcrypto } from 'node:crypto'
if (!globalThis.crypto) globalThis.crypto = webcrypto
import test from 'node:test'
import assert from 'node:assert/strict'
import { createVaultMeta, openVault, sealDoc, unsealDoc, lockoutRemainingMs, escapeHtml, legacyPinHash } from '../src/utils/vaultCrypto.js'

const ITER = 1000 // fast for tests; the app uses PBKDF2_ITERATIONS

test('vault: right PIN opens, wrong PIN does not', async () => {
  const { meta } = await createVaultMeta('123456', ITER)
  assert.ok(await openVault('123456', meta))
  assert.equal(await openVault('654321', meta), null)
  assert.ok(!JSON.stringify(meta).includes('123456'), 'PIN is never stored')
})

test('vault: sealed documents contain no readable image or title', async () => {
  const { key } = await createVaultMeta('123456', ITER)
  const doc = { id: 'v_1', createdAt: 1, cat: 'جواز السفر', title: 'جوازي', expiry: '2030-01-01', images: ['data:image/jpeg;base64,AAAA'] }
  const sealed = await sealDoc(key, doc)
  const raw = JSON.stringify(sealed)
  assert.ok(!raw.includes('جوازي') && !raw.includes('data:image'))
  assert.deepEqual(await unsealDoc(key, sealed), doc)
})

test('vault: a different PIN cannot decrypt a sealed document', async () => {
  const a = await createVaultMeta('111111', ITER)
  const b = await createVaultMeta('222222', ITER)
  const sealed = await sealDoc(a.key, { id: 'x', createdAt: 1, title: 't', images: [] })
  await assert.rejects(unsealDoc(b.key, sealed))
})

test('vault: wrong-PIN lockout grows after 5 failures', () => {
  const now = 1_000_000
  assert.equal(lockoutRemainingMs({ fails: 4, lastFail: now }, now), 0)
  assert.equal(lockoutRemainingMs({ fails: 5, lastFail: now }, now), 30000)
  assert.equal(lockoutRemainingMs({ fails: 7, lastFail: now }, now), 120000)
})

test('vault: legacy hash still matches for one-time migration; print text is escaped', async () => {
  assert.equal((await legacyPinHash('1234')).length, 64)
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;')
})
