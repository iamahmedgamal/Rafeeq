// Money path review, item 3 (24 December 2026). A receipt payment used to write two fields of the community profile
// (isPro, proAppearanceUntil) as a partial update, which CREATES the document when it is missing. api/community.js then
// found a profile that already existed and took its patch branch, so the name, the points and the badges were never
// written for anyone who paid with a receipt: an empty member in the community, for a paying customer.
//
// Every money path now asks server/_communityProfile.js, which writes a whole profile when there is none and only the
// entitlement fields when there is one. Each test fails on the code as it stood.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import { newCommunityProfile, proProfileWrite } from '../server/_communityProfile.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const promo = read('api/promo.js')
const review = read('server/_paymentReview.js')
const grace = read('server/_renewalGrace.js')

test('no money path writes a two-field community profile any more', () => {
  assert.doesNotMatch(promo, /communityProfiles\/\$\{uid\}`, \{ isPro:/, 'promo.js still creates a partial profile')
  assert.doesNotMatch(review, /path\('communityProfiles', uid\), \{ isPro/, '_paymentReview.js still creates a partial profile')
  assert.doesNotMatch(grace, /communityProfiles\/\$\{payment\.uid\}`, ?\{isPro/, '_renewalGrace.js still creates a partial profile')
  for (const [name, src] of [['promo.js', promo], ['_paymentReview.js', review], ['_renewalGrace.js', grace]]) {
    assert.match(src, /proProfileWrite\(/, `${name} does not ask the shared profile write`)
  }
})

test('a profile that does not exist is written whole', async () => {
  const fetcher = async () => ({ ok: false, status: 404 })
  const write = await proProfileWrite({
    base: 'https://example.test/documents', headers: {}, name: 'projects/p/databases/(default)/documents/communityProfiles/u1',
    uid: 'u1', isPro: true, proAppearanceUntil: '2027-01-01T00:00:00.000Z', now: '2026-12-24T09:00:00.000Z', fetcher,
  })
  assert.deepEqual(write.currentDocument, { exists: false }, 'a missing profile is not created with a precondition')
  const fields = write.update.fields
  for (const field of ['displayName', 'points', 'badges', 'isPro', 'createdAt']) {
    assert.ok(fields[field], `the created profile has no ${field}`)
  }
  assert.equal(fields.isPro.booleanValue, true)
  assert.deepEqual(fields.badges.arrayValue.values, [{ stringValue: 'pro_supporter' }])
})

test('a profile that exists only gets the entitlement fields, and the member keeps the rest', async () => {
  const fetcher = async () => ({ ok: true, status: 200, json: async () => ({ name: 'x', updateTime: '2026-12-24T08:00:00.000Z' }) })
  const write = await proProfileWrite({
    base: 'https://example.test/documents', headers: {}, name: 'projects/p/databases/(default)/documents/communityProfiles/u1',
    uid: 'u1', isPro: false, proAppearanceUntil: '', fetcher,
  })
  assert.deepEqual(write.updateMask.fieldPaths.sort(), ['isPro', 'proAppearanceUntil'], 'an existing profile is overwritten')
  assert.deepEqual(write.currentDocument, { updateTime: '2026-12-24T08:00:00.000Z' }, 'the write is not guarded against a concurrent change')
})

test('the community screen and the money paths share one definition of a new profile', () => {
  const community = read('api/community.js')
  assert.match(community, /newCommunityProfile\(/, 'api/community.js still carries its own defaults')
  const fresh = newCommunityProfile({ uid: 'abcdef12', isPro: false })
  assert.equal(fresh.displayName, 'عضو رفيق ef12')
  assert.doesNotMatch(fresh.displayName, /@/, 'the public name is derived from something that looks like an address')
  assert.equal(fresh.points, 0)
  assert.deepEqual(fresh.badges, [])
})
