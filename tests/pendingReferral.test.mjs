// A referral code is money for the person who invited you. It used to be claimed with a fire-and-forget
// call after the username step, so a dropped request lost the code and said nothing to anyone.
//
// The rule these tests hold: the code is on the device before the call, it is only forgotten once the
// server says it took it, and a code still waiting shows one calm line with a retry.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pendingReferral, rememberReferral, forgetReferral, claimPendingReferral } from '../src/utils/pendingReferral.js'

const store = (seed = {}) => {
  const m = new Map(Object.entries(seed))
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), has: k => m.has(k) }
}

test('a code is written to the device before any call, cleaned, and read back', () => {
  const storage = store()
  assert.equal(rememberReferral(storage, '  rfq1a2b3c '), 'RFQ1A2B3C')
  assert.equal(pendingReferral(storage), 'RFQ1A2B3C')
  assert.equal(rememberReferral(storage, '   '), '', 'an empty box stores nothing')
  forgetReferral(storage)
  assert.equal(pendingReferral(storage), '')
})

test('a code the server took is forgotten, and one it refused stays', async () => {
  const storage = store({ rfq_referral_pending: 'RFQ9Z8Y7' })
  const claimed = await claimPendingReferral({ storage, claim: async code => code === 'RFQ9Z8Y7' })
  assert.deepEqual(claimed, { state: 'claimed', code: 'RFQ9Z8Y7' })
  assert.equal(pendingReferral(storage), '', 'the code is gone only after the server said yes')

  const kept = store({ rfq_referral_pending: 'RFQ9Z8Y7' })
  assert.deepEqual(await claimPendingReferral({ storage: kept, claim: async () => false }), { state: 'failed', code: 'RFQ9Z8Y7' })
  assert.equal(pendingReferral(kept), 'RFQ9Z8Y7', 'a refused claim keeps the code for the next chance')
})

test('a claim that throws, or answers nothing, is a failure and not a success', async () => {
  const storage = store({ rfq_referral_pending: 'RFQ12345' })
  assert.equal((await claimPendingReferral({ storage, claim: async () => { throw new Error('offline') } })).state, 'failed')
  assert.equal((await claimPendingReferral({ storage, claim: async () => undefined })).state, 'failed')
  assert.equal((await claimPendingReferral({ storage, claim: async () => 'ok' })).state, 'failed', 'only true counts')
  assert.equal(pendingReferral(storage), 'RFQ12345')
})

test('with nothing waiting, nothing is called', async () => {
  let called = 0
  assert.deepEqual(await claimPendingReferral({ storage: store(), claim: async () => { called += 1; return true } }), { state: 'none', code: '' })
  assert.equal(called, 0)
})

test('the app stores the code before the call and never claims it silently again', () => {
  const source = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const storeAt = source.indexOf('rememberReferral(globalThis.localStorage,unameRef)')
  const claimAt = source.indexOf('claimPendingReferral({storage:globalThis.localStorage,claim:code=>claimReferralCode(code,tok)})')
  assert.ok(storeAt > 0, 'the username step writes the code to the device first')
  assert.ok(storeAt < claimAt, 'and only then tries to claim it')
  assert.equal(source.includes("body:JSON.stringify({action:'claim_referral',code:unameRef.trim()})}).catch(()=>{})"), false, 'the fire-and-forget claim is gone')
  assert.ok(source.includes('كود الدعوة ما اتسجلش — جرّب تاني'), 'a code still waiting has its own line in «حسابي»')
  const lineAt = source.indexOf('كود الدعوة ما اتسجلش — جرّب تاني')
  assert.ok(source.indexOf('onClick={retryReferral}') > lineAt, 'with a retry button beside it')
  assert.ok(source.indexOf("window.addEventListener('online', online)") > 0, 'and a retry when the connection comes back')
  assert.equal(source.includes('alert('), false, 'no popup for a referral code')
})
