import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  SUPERSEDED_STATE, allowedPlayProducts, bestPlayLineItem, carriedTerm, entitlementFromSubscriptionV2,
  isSupersededPurchase, purchaseAccountId, termAfterRevoke,
} from '../server/_playVerify.js'

const promo = readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')
const verifyBlock = promo.slice(promo.indexOf("action === 'play_verify'"), promo.indexOf("action === 'redeem'"))
const ackBlock = promo.slice(promo.indexOf("if (action === 'play_ack_retry')"))

// An upgrade leaves two line items for a while: the plan running out and the plan replacing it. The term is the
// latest expiry of a product we sell, and the order Google lists them in is not something to read anything from.
test('an upgrade keeps the term of the plan that is running, not the one expiring', () => {
  const now = Date.parse('2026-12-12T00:00:00Z')
  const allowed = allowedPlayProducts({})
  const lineItems = [
    { productId: 'rafeeq_pro_monthly', expiryTime: '2026-12-15T00:00:00Z' },
    { productId: 'rafeeq_pro_yearly', expiryTime: '2027-12-12T00:00:00Z' },
  ]
  const data = { subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', lineItems }
  const ent = entitlementFromSubscriptionV2(data, allowed, now)
  assert.equal(ent.ok, true)
  assert.equal(ent.productId, 'rafeeq_pro_yearly')
  assert.equal(ent.expiresAt, '2027-12-12T00:00:00.000Z')
  const flipped = entitlementFromSubscriptionV2({ ...data, lineItems: [...lineItems].reverse() }, allowed, now)
  assert.equal(flipped.expiresAt, '2027-12-12T00:00:00.000Z')
  assert.equal(bestPlayLineItem({ lineItems: [{ productId: 'other', expiryTime: '2027-01-01T00:00:00Z' }] }, allowed), null)
})

// A replaced token is what Google answers after an upgrade, a downgrade or a resubscribe. The replacement holds
// the live term, so reading this as "not active" took Pro from a subscriber who was paying.
test('a superseded token is an upgrade, not a refund', () => {
  const now = Date.parse('2026-12-12T00:00:00Z')
  const data = { subscriptionState: SUPERSEDED_STATE, lineItems: [{ productId: 'rafeeq_pro_monthly', expiryTime: '2026-12-15T00:00:00Z' }] }
  const ent = entitlementFromSubscriptionV2(data, allowedPlayProducts({}), now)
  assert.equal(ent.ok, false)
  assert.equal(isSupersededPurchase(data, ent), true)
  assert.equal(isSupersededPurchase({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' }, { state: 'SUBSCRIPTION_STATE_EXPIRED' }), false)
  assert.equal(isSupersededPurchase(null, null), false)
})

// Pro can also be paid by receipt. A Play purchase must not shorten that term, and a Play refund must not delete it.
test('a receipt-paid term longer than the Play purchase is carried, and put back after a refund', () => {
  const now = Date.parse('2026-12-12T00:00:00Z')
  const manual = { tier: 'pro', status: 'active', expiresAt: '2027-06-01T00:00:00.000Z', source: 'instapay' }
  assert.deepEqual(carriedTerm(manual, '2026-12-20T00:00:00.000Z', now), { expiresAt: '2027-06-01T00:00:00.000Z', source: 'instapay' })
  assert.equal(carriedTerm(manual, '2027-09-01T00:00:00.000Z', now), null, 'a longer Play term needs nothing carried')
  assert.equal(carriedTerm({ ...manual, source: 'google_play' }, '2026-12-20T00:00:00.000Z', now), null)
  assert.equal(carriedTerm({ ...manual, expiresAt: '2026-01-01T00:00:00.000Z' }, '2026-12-20T00:00:00.000Z', now), null, 'a dead term is not carried')
  assert.equal(carriedTerm(null, '2026-12-20T00:00:00.000Z', now), null)
  // The second daily verify reads a document that already says google_play: the term it carried is what it carries on.
  assert.deepEqual(
    carriedTerm({ tier: 'pro', status: 'active', expiresAt: '2027-06-01T00:00:00.000Z', source: 'google_play', carriedOverExpiresAt: '2027-06-01T00:00:00.000Z', carriedOverSource: 'instapay' }, '2026-12-20T00:00:00.000Z', now),
    { expiresAt: '2027-06-01T00:00:00.000Z', source: 'instapay' },
  )
  assert.deepEqual(termAfterRevoke({ carriedOverExpiresAt: '2027-06-01T00:00:00.000Z', carriedOverSource: 'instapay' }, now), { tier: 'pro', status: 'active', expiresAt: '2027-06-01T00:00:00.000Z', source: 'instapay' })
  assert.equal(termAfterRevoke({}, now).tier, 'free')
  assert.equal(termAfterRevoke({ carriedOverExpiresAt: '2026-01-01T00:00:00.000Z' }, now).status, 'refunded')
})

test('the account a purchase was made for is read from the purchase, not from the caller', () => {
  assert.equal(purchaseAccountId({ externalAccountIdentifiers: { obfuscatedExternalAccountId: 'uid-1' } }), 'uid-1')
  assert.equal(purchaseAccountId({}), '')
  assert.equal(purchaseAccountId(null), '')
  assert.equal(purchaseAccountId({ externalAccountIdentifiers: {} }), '')
})

// Wiring: the checks above are only worth anything if the endpoint actually calls them, in this order.
test('play_verify refuses a purchase bound to another account, and follows the linked token', () => {
  // The rule moved into mayClaimPlayToken when a released token became claimable again, so the check is the call.
  assert.match(verifyBlock, /if \(!mayClaimPlayToken\(\{ tokenOwner, accountId: ent\.accountId, uid: user\.uid \}\)\) return res\.status\(409\)/)
  assert.match(verifyBlock, /const linkedId = linkedToken \? playTokenId\(linkedToken\) : ''/)
  // The linked-token rule moved into mayClaimPlayToken too, so the same helper answers for the token it replaced.
  assert.match(verifyBlock, /if \(!mayClaimPlayToken\(\{ tokenOwner: linkedOwner, uid: user\.uid \}\)\) return res\.status\(409\)/)
  assert.match(verifyBlock, /supersededBy: tokId/)
  assert.match(verifyBlock, /carriedOverExpiresAt/)
  assert.match(verifyBlock, /if \(claimedProduct && claimedProduct !== ent\.productId\)/)
  // The grant still comes from Google's answer, never from the body.
  assert.doesNotMatch(verifyBlock, /req\.body\.(expiresAt|expires|durationDays)/)
})

test('the retry never takes the term away from a token Google replaced', () => {
  const superseded = ackBlock.indexOf('isSupersededPurchase(got.data, ent)')
  const revoke = ackBlock.indexOf('const term = termAfterRevoke(sub, nowMs)')
  assert.ok(superseded > 0, 'a replaced token is recognised')
  assert.ok(revoke > superseded, 'the refund decision comes after it')
  const replaced = ackBlock.slice(superseded, ackBlock.indexOf('revoked++', superseded))
  assert.match(replaced, /kept\+\+/)
  assert.match(replaced, /supersededAt: nowIso/)
  assert.doesNotMatch(replaced, /expiresAt: nowIso/)
  assert.match(ackBlock.slice(revoke), /const keepPro = term\.tier === 'pro'/)
  assert.match(ackBlock, /if \(!keepPro\) writes\.push/)
})
