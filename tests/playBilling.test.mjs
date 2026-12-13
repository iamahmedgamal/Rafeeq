import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { restorePlayPurchase, buyPlayPlan, verifyWithServer, loadPlayPlans, recheckPlaySubscription, playProductIds, isAndroidApp, PLAY_PLAN_IDS } from '../src/utils/playBilling.js'
import { entitlementFromSubscriptionV2, mergedExpiry, cleanPlayToken, playTokenId, allowedPlayProducts } from '../server/_playVerify.js'

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) } }
const TOKEN = 'abcdefghijklmnopqrstuvwxyz.AO-J1Oabc'

test('only the Android app can buy', () => {
  assert.equal(isAndroidApp({ isNativePlatform: () => true, getPlatform: () => 'android' }), true)
  assert.equal(isAndroidApp({ isNativePlatform: () => false, getPlatform: () => 'web' }), false)
  assert.equal(isAndroidApp(undefined), false)
})
const user = { uid: 'raf-member', email: 'member@example.invalid', emailVerified: true, getIdToken: async () => 'firebase-id' }
const getAccount = () => user
const validReply = { ok: true, expiresAt: '2027-01-09T00:00:00.000Z' }
const quarterly = { id: 'quarterly', productId: PLAY_PLAN_IDS.quarterly, basePlanId: 'quarterly', offerToken: 'offer-3m', priceString: 'Play-formatted-price' }
const offer = (id, period, exact = id) => ({ identifier: PLAY_PLAN_IDS[id], planIdentifier: exact, offerToken: `offer-${id}`, billingPeriod: period, priceString: `Play-price-${id}`, title: id })

test('listings match product, base plan, term and price; quarterly is off until approved', async () => {
  let asked
  const plugin = { getProducts: async ({ productIdentifiers }) => {
    asked = productIdentifiers
    return { products: [offer('monthly', 'P1M'), offer('yearly', 'P1Y'), offer('quarterly', 'P3M', 'wrong'), offer('quarterly', 'P1M'), offer('quarterly', 'P3M')] }
  } }
  assert.deepEqual((await loadPlayPlans(playProductIds(), plugin)).map(p => p.id), ['monthly', 'yearly'])
  assert.ok(!asked.includes(PLAY_PLAN_IDS.quarterly))
  const plans = await loadPlayPlans(playProductIds(), plugin, { quarterlyEnabled: true })
  assert.deepEqual(asked, [PLAY_PLAN_IDS.monthly, PLAY_PLAN_IDS.quarterly, PLAY_PLAN_IDS.yearly])
  assert.deepEqual(plans.map(p => [p.id, p.basePlanId, p.priceString]), [['monthly', 'monthly', 'Play-price-monthly'], ['quarterly', 'quarterly', 'Play-price-quarterly'], ['yearly', 'yearly', 'Play-price-yearly']])
})

test('no quarterly when Play does not supply an exact, unambiguous P3M offer', async () => {
  for (const products of [[], [offer('quarterly', 'P3M', 'different')], [offer('quarterly', 'P1M')], [offer('quarterly', 'P3M'), offer('quarterly', 'P3M')]]) {
    assert.deepEqual(await loadPlayPlans(PLAY_PLAN_IDS, { getProducts: async () => ({ products }) }, { quarterlyEnabled: true }), [])
  }
})

test('quarterly checkout passes the exact displayed offer and verifies the result on the server', async () => {
  const store = mem()
  const plugin = { purchaseProduct: async o => {
    assert.deepEqual(o, { productType: 'subs', productIdentifier: PLAY_PLAN_IDS.quarterly, planIdentifier: 'quarterly', offerToken: 'offer-3m', priceString: quarterly.priceString, accountId: user.uid })
    return { transactionId: TOKEN }
  } }
  const out = await buyPlayPlan(quarterly, { plugin, store, getAccount, fetchImpl: async (url, request) => {
    assert.match(url, /\/api\/promo$/)
    assert.equal(request.headers.Authorization, 'Bearer firebase-id')
    assert.deepEqual(JSON.parse(request.body), { action: 'play_verify', purchaseToken: TOKEN, productId: PLAY_PLAN_IDS.quarterly })
    return { ok: true, json: async () => validReply }
  } })
  assert.deepEqual(out, validReply)
  assert.equal(store.getItem('rfq_play_token'), null)
})

test('guest cannot open checkout; pending or account switch never posts a token', async () => {
  const forbidden = async () => assert.fail('unexpected checkout or verification')
  await assert.rejects(() => buyPlayPlan(quarterly, { getAccount: () => null, plugin: { purchaseProduct: forbidden } }), { code: 'login_required' })
  assert.deepEqual(await buyPlayPlan(quarterly, { getAccount, plugin: { purchaseProduct: async () => ({ transactionId: TOKEN, pending: true }) }, fetchImpl: forbidden }), { pending: true })
  let account = user
  await assert.rejects(() => buyPlayPlan(quarterly, { getAccount: () => account, plugin: { purchaseProduct: async () => {
    account = { ...user, uid: 'other' }; return { transactionId: TOKEN }
  } }, fetchImpl: forbidden }), /اتغيّر/)
})

test('daily recheck queries Play once per account and does not consult cached tokens', async () => {
  const store = mem(); const now = 1e12; let calls = 0
  store.setItem('rfq_play_token', TOKEN)
  const opts = { store, nowMs: now, getAccount, plugin: { restorePurchases: async () => { calls++; return { purchases: [] } } }, fetchImpl: async () => assert.fail('no live purchase') }
  await recheckPlaySubscription(opts)
  await recheckPlaySubscription({ ...opts, nowMs: now + 3600e3 })
  assert.equal(calls, 1)
  await recheckPlaySubscription({ ...opts, getAccount: () => ({ ...user, uid: 'other' }) })
  await recheckPlaySubscription({ ...opts, nowMs: now + 86400e3 + 1 })
  assert.equal(calls, 3)
})
test('startup will not claim an unbound legacy purchase or another account’s token', async () => {
  const row = { transactionId: TOKEN, productIds: [PLAY_PLAN_IDS.quarterly] }
  const purchases = [row, { ...row, accountId: 'other' }]
  let requests = 0
  const options = { getAccount, nowMs: 1e12, plugin: { restorePurchases: async () => ({ purchases }) }, fetchImpl: async () => {
    requests++
    return { ok: true, json: async () => validReply }
  } }
  await recheckPlaySubscription({ ...options, store: mem() })
  assert.equal(requests, 0)
  purchases.push({ ...row, accountId: user.uid })
  assert.deepEqual(await recheckPlaySubscription({ ...options, store: mem() }), validReply)
  assert.equal(requests, 1)
})
test('the server default allowlist covers every Play paywall product, including quarterly', () => {
  const allowed = allowedPlayProducts({})
  assert.deepEqual(new Set(allowed), new Set(Object.values(PLAY_PLAN_IDS)))
  const purchase = {
    subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
    lineItems: [{ productId: PLAY_PLAN_IDS.quarterly, expiryTime: '2027-01-09T00:00:00.000Z' }]
  }
  assert.equal(entitlementFromSubscriptionV2(purchase, allowed, Date.parse('2026-12-02T00:00:00Z')).productId, PLAY_PLAN_IDS.quarterly)
  assert.deepEqual(allowedPlayProducts({ PLAY_PRO_PRODUCTS: PLAY_PLAN_IDS.monthly }), [PLAY_PLAN_IDS.monthly])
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
test('restore finds a settled Play subscription without local state and verifies it on the server', async () => {
  const row = { transactionId: TOKEN, productIds: [PLAY_PLAN_IDS.quarterly] }
  const opts = { getAccount, fetchImpl: async (url, request) => {
    assert.deepEqual(JSON.parse(request.body), { action: 'play_verify', purchaseToken: TOKEN })
    return { ok: true, json: async () => validReply }
  } }
  assert.equal(await restorePlayPurchase({ ...opts, plugin: { restorePurchases: async () => ({ purchases: [{ ...row, productIds: ['unknown'] }] }) } }), null)
  assert.deepEqual(await restorePlayPurchase({ ...opts, plugin: { restorePurchases: async () => ({ purchases: [{ ...row, pending: true }] }) } }), { pending: true })
  assert.deepEqual(await restorePlayPurchase({ ...opts, plugin: { restorePurchases: async () => ({ purchases: [row] }) } }), validReply)
  await assert.rejects(() => restorePlayPurchase({ ...opts, plugin: { restorePurchases: async () => ({ purchases: [row] }) }, fetchImpl: async () => ({ ok: false, status: 409, json: async () => ({ error: 'bound to another account' }) }) }), { status: 409 })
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
    () => buyPlayPlan(quarterly, { plugin, store, getAccount, fetchImpl: async () => ({ ok: true, json: async () => ({ ok: true, expiresAt: 'x' }) }) }),
    /تاريخ صلاحية/,
  )
  assert.equal(store.getItem('rfq_play_server_checked:' + user.uid), null, 'the daily re-check must not be stamped on a refusal')
})
