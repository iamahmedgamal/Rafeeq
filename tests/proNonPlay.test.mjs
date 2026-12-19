import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getProPlans, PLAN_PRICES, PLAY_PLAN_PRICES } from '../src/utils/planPricing.js'
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('agreed prices are the defaults and dashboard overrides win', () => {
  assert.equal(PLAN_PRICES.monthlyEgp, 34.99)
  assert.equal(PLAN_PRICES.quarterlyEgp, 89.99)
  assert.equal(PLAN_PRICES.yearlyEgp, 299.99)
  assert.equal(PLAN_PRICES.monthlyUsd, 2)
  assert.equal(PLAN_PRICES.quarterlyUsd, 5)
  assert.equal(PLAN_PRICES.yearlyUsd, 10)
  assert.equal(PLAY_PLAN_PRICES.monthlyEgp, 39.99)
  assert.equal(PLAY_PLAN_PRICES.quarterlyEgp, 99.99)
  assert.equal(PLAY_PLAN_PRICES.yearlyEgp, 339.99)
  const [m, q, y] = getProPlans({})
  assert.equal(m.egp, 34.99); assert.equal(q.egp, 89.99); assert.equal(y.egp, 299.99)
  assert.equal(getProPlans({ monthlyEgp: 40 })[0].egp, 40)
})
test('manual purchase is a non-Play switch; Play block is Play only', () => {
  const c = read('src/components/SubscriptionCard.jsx')
  assert.match(c, /const LEGACY_MANUAL_PAYMENT = !IS_PLAY_BUILD/)
  assert.match(c, /showPayment && IS_PLAY_BUILD && <>/)
  assert.match(c, /!onAndroid \|\| !IS_PLAY_BUILD\) return/)
  assert.ok(!c.includes('جاري تحميل الباقات من جوجل بلاي') || c.indexOf('IS_PLAY_BUILD && <>') < c.indexOf('جاري تحميل الباقات من جوجل بلاي'))
  assert.match(c, /submit_payment_proof/)
  assert.match(c, /plan\.id !== 'quarterly'/)
})
test('upsell is on in every build and wired to locked items and account banner', () => {
  const u = read('src/components/ProUpsell.jsx')
  // 19 Dec 2026: the store build showed a bare price list with no reason to buy it, so the upsell is no longer
  // a direct-APK-only switch. The plans card behind it still picks the payment path this build carries.
  assert.match(u, /PRO_UPSELL_ENABLED = true/)
  assert.ok(!u.includes('IS_PLAY_BUILD'), 'the upsell no longer reads the store-build flag')
  assert.match(u, /export function ProBanner/)
  const a = read('src/App.jsx')
  assert.ok((a.match(/openProUpsell/g) || []).length >= 3)
  assert.match(a, /<ProBanner lang=\{lang\}\/><SubscriptionCard/)
  assert.match(a, /<ProUpsellHost/)
})
test('website has no Pro section, nav link or FAQ mention', () => {
  const s = read('src/site/SiteLanding.jsx')
  assert.ok(!s.includes('id="pro"') && !s.includes("'#pro'") && !s.includes('رفيق برو') && !/Pro\b/.test(s.replace(/Provider|Proof/g,'')))
})
