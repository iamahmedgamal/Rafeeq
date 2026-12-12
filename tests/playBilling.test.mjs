import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { restorePlayPurchase, buyPlayPlan, verifyWithServer, loadPlayPlans, shouldRecheckPlay, recheckPlaySubscription, playProductIds, isAndroidApp, PLAY_PLAN_IDS } from '../src/utils/playBilling.js'
import { entitlementFromSubscriptionV2, mergedExpiry, cleanPlayToken, playTokenId, allowedPlayProducts } from '../server/_playVerify.js'

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) } }
const okFetch = body => async () => ({ ok: true, json: async () => body })
const TOKEN = 'abcdefghijklmnopqrstuvwxyz.AO-J1Oabc'

test('only the Android app can buy', () => {
  assert.equal(isAndroidApp({ isNativePlatform: () => true, getPlatform: () => 'android' }), true)
  assert.equal(isAndroidApp({ isNativePlatform: () => false, getPlatform: () => 'web' }), false)
  assert.equal(isAndroidApp(undefined), false)
})
test('plans are read from Play products and priced by Play', async () => {
  const plugin = { isBillingSupported: async () => ({ isBillingSupported: true }), getProducts: async () => ({ products: [{ identifier: PLAY_PLAN_IDS.yearly, priceString: 'EGP 299', title: 'y' }] }) }
  const plans = await loadPlayPlans(playProductIds(), plugin)
  assert.deepEqual(plans.map(p => [p.id, p.priceString]), [['yearly', 'EGP 299']])
  assert.deepEqual(await loadPlayPlans(PLAY_PLAN_IDS, { isBillingSupported: async () => ({ isBillingSupported: false }) }), [])
})
// التعاقد اتغير: رد التفعيل لازم يحمل تاريخ صلاحية حقيقي - السيرفر بيرجّعه دايماً بعد ما يقفل الـcommit،
// والشاشة بقت ترفض تعرض «تم التفعيل حتى …» على رد مفيهوش تاريخ صالح.
test('purchase sends the Play token to the server and stores it', async () => {
  const store = mem(); let sent
  const plugin = { purchaseProduct: async o => { assert.equal(o.productType, 'subs'); assert.equal(o.planIdentifier, PLAY_PLAN_IDS.monthly); return { transactionId: TOKEN } } }
  const out = await buyPlayPlan(PLAY_PLAN_IDS.monthly, { plugin, store, getIdToken: async () => 'id', fetchImpl: async (u, o) => { sent = JSON.parse(o.body); return { ok: true, json: async () => ({ ok: true, expiresAt: '2027-01-09T00:00:00.000Z' }) } } })
  assert.equal(sent.action, 'play_verify'); assert.equal(sent.purchaseToken, TOKEN); assert.equal(out.ok, true)
  assert.equal(store.getItem('rfq_play_token'), TOKEN)
})
test('daily recheck only for Play buyers, at most once a day', async () => {
  const store = mem(); const now = 1e12
  assert.equal(shouldRecheckPlay(store, now), false)
  store.setItem('rfq_play_token', TOKEN)
  assert.equal(shouldRecheckPlay(store, now), true)
  await recheckPlaySubscription({ store, nowMs: now, getIdToken: async () => 'i', fetchImpl: okFetch({ ok: true }) })
  assert.equal(shouldRecheckPlay(store, now + 3600e3), false)
  assert.equal(shouldRecheckPlay(store, now + 86400e3 + 1), true)
})
test('server: only live subscriptions of allowed products grant Pro', () => {
  const now = Date.parse('2026-12-02T00:00:00Z'); const allowed = allowedPlayProducts({})
  const mk = (state, product = 'rafeeq_pro_monthly', exp = '2026-12-20T00:00:00Z') => ({ subscriptionState: state, lineItems: [{ productId: product, expiryTime: exp }] })
  assert.equal(entitlementFromSubscriptionV2(mk('SUBSCRIPTION_STATE_ACTIVE'), allowed, now).ok, true)
  assert.equal(entitlementFromSubscriptionV2(mk('SUBSCRIPTION_STATE_IN_GRACE_PERIOD'), allowed, now).ok, true)
  assert.equal(entitlementFromSubscriptionV2(mk('SUBSCRIPTION_STATE_CANCELED'), allowed, now).ok, true)
  assert.equal(entitlementFromSubscriptionV2(mk('SUBSCRIPTION_STATE_CANCELED', 'rafeeq_pro_monthly', '2026-12-01T00:00:00Z'), allowed, now).ok, false)
  assert.equal(entitlementFromSubscriptionV2(mk('SUBSCRIPTION_STATE_ON_HOLD'), allowed, now).ok, false)
  assert.equal(entitlementFromSubscriptionV2(mk('SUBSCRIPTION_STATE_EXPIRED'), allowed, now).ok, false)
  assert.equal(entitlementFromSubscriptionV2(mk('SUBSCRIPTION_STATE_ACTIVE', 'other_product'), allowed, now).ok, false)
})
test('server: existing longer Pro is never shortened, tokens validated and hashed', () => {
  const now = Date.parse('2026-12-02T00:00:00Z')
  assert.equal(mergedExpiry('2026-12-20T00:00:00.000Z', { tier: 'pro', status: 'active', expiresAt: '2027-03-01T00:00:00.000Z' }, now), '2027-03-01T00:00:00.000Z')
  assert.equal(mergedExpiry('2026-12-20T00:00:00.000Z', null, now), '2026-12-20T00:00:00.000Z')
  assert.equal(cleanPlayToken('bad token!'), ''); assert.equal(cleanPlayToken(TOKEN), TOKEN)
  assert.match(playTokenId(TOKEN), /^[0-9a-f]{64}$/)
})
test('promo api exposes play_verify and never trusts a client-sent expiry', () => {
  const src = readFileSync('api/promo.js', 'utf8')
  assert.ok(src.includes("action === 'play_verify'") && src.includes('entitlementFromSubscriptionV2'))
  const block = src.slice(src.indexOf("action === 'play_verify'"), src.indexOf("action === 'redeem'"))
  assert.ok(!/req\.body\.(expiresAt|expires|durationDays)/.test(block))
})
test('restore: Android plugin returns no data, so the stored device token is re-verified; none means null', async () => {
  const plugin = { restorePurchases: async () => undefined }
  assert.equal(await restorePlayPurchase({ plugin, store: mem(), getIdToken: async () => 'i', fetchImpl: okFetch({ ok: true, expiresAt: '2027-01-09T00:00:00.000Z' }) }), null)
  const store = mem(); store.setItem('rfq_play_token', TOKEN)
  let sent
  const out = await restorePlayPurchase({ plugin, store, getIdToken: async () => 'i', fetchImpl: async (u, o) => { sent = JSON.parse(o.body); return { ok: true, json: async () => ({ ok: true, expiresAt: '2027-01-09T00:00:00.000Z' }) } } })
  assert.equal(sent.purchaseToken, TOKEN); assert.equal(out.ok, true)
})

// A 200 is the transport's answer, not the activation's. The screen prints «تم التفعيل حتى …» from this reply,
// so a reply that carries no activation, or an activation with no usable expiry, has to fail here instead of
// reaching the screen. These four pin the refusal so a later patch cannot delete it and stay green.
test('a 200 that is not an activation is refused', async () => {
  await assert.rejects(
    () => verifyWithServer(TOKEN, async () => 'i', async () => ({ ok: true, json: async () => ({ ok: false, error: 'الشراء مش متأكد' }) })),
    /الشراء مش متأكد/,
  )
  await assert.rejects(
    () => verifyWithServer(TOKEN, async () => 'i', async () => ({ ok: true, json: async () => ({}) })),
    /ما اتأكدش/,
  )
})
test('an activation with no usable expiry date is refused', async () => {
  for (const expiresAt of [undefined, '', 'x', '2026-13-45', null]) {
    await assert.rejects(
      () => verifyWithServer(TOKEN, async () => 'i', async () => ({ ok: true, json: async () => ({ ok: true, expiresAt }) })),
      /تاريخ صلاحية/,
      'expiresAt=' + String(expiresAt),
    )
  }
})
test('an activation that carries its expiry passes through untouched', async () => {
  const out = await verifyWithServer(TOKEN, async () => 'i', async () => ({ ok: true, json: async () => ({ ok: true, expiresAt: '2027-01-09T00:00:00.000Z' }) }))
  assert.equal(out.ok, true)
  assert.equal(out.expiresAt, '2027-01-09T00:00:00.000Z')
})
test('a refused activation does not count as a completed check', async () => {
  const store = mem()
  const plugin = { purchaseProduct: async () => ({ transactionId: TOKEN }) }
  await assert.rejects(
    () => buyPlayPlan(PLAY_PLAN_IDS.monthly, { plugin, store, getIdToken: async () => 'i', fetchImpl: async () => ({ ok: true, json: async () => ({ ok: true, expiresAt: 'x' }) }) }),
    /تاريخ صلاحية/,
  )
  assert.equal(store.getItem('rfq_play_checked'), null, 'the daily re-check must not be stamped on a refusal')
})
test('the allow-list carries every Play product that may grant Pro, and refuses the rest', () => {
  assert.deepEqual(allowedPlayProducts({}), ['rafeeq_pro_monthly', 'rafeeq_pro_yearly', 'rafeeq_pro_quarterly'])
  assert.deepEqual(allowedPlayProducts({ PLAY_PRO_PRODUCTS: 'x_monthly' }), ['x_monthly'], 'the environment still wins')
  const now = Date.parse('2026-12-12T20:00:00Z')
  const data = productId => ({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', lineItems: [{ productId, expiryTime: '2027-01-09T00:00:00Z' }] })
  assert.equal(entitlementFromSubscriptionV2(data('rafeeq_pro_quarterly'), allowedPlayProducts({}), now).ok, true)
  assert.equal(entitlementFromSubscriptionV2(data('rafeeq_pro_monthly'), allowedPlayProducts({}), now).ok, true)
  assert.equal(entitlementFromSubscriptionV2(data('rafeeq_pro_unknown'), allowedPlayProducts({}), now).reason, 'product_not_allowed')
})
