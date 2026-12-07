import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolveLandingSettings } from '../src/site/settings.js'
import { PLAN_PRICES } from '../src/utils/planPricing.js'

const apk = 'https://downloads.example.test/rafeeq.apk'

test('the pricing document the dashboard writes wins over the reserve fields', () => {
  const { monthly, yearly } = resolveLandingSettings(
    { proPriceMonthly: '60', proPriceYearly: '600' }, { monthlyEgp: 45, yearlyEgp: 450 }, 'ar', apk)
  assert.equal(monthly.egp, 45)
  assert.equal(yearly.egp, 450)
})

test('with no pricing document, the value Ahmed saves in the settings form is the price a visitor sees', () => {
  const { monthly, yearly } = resolveLandingSettings({ proPriceMonthly: '60', proPriceYearly: '600' }, null, 'ar', apk)
  assert.equal(monthly.egp, 60)
  assert.equal(yearly.egp, 600)
})

test('a blank field falls back to the code default, never to zero or an empty price', () => {
  for (const blank of ['', '   ', null, undefined, 0, -5, 'abc']) {
    const { monthly, yearly } = resolveLandingSettings({ proPriceMonthly: blank, proPriceYearly: blank }, null, 'ar', apk)
    assert.equal(monthly.egp, PLAN_PRICES.monthlyEgp, String(blank))
    assert.equal(yearly.egp, PLAN_PRICES.yearlyEgp, String(blank))
  }
})

test('with nothing set anywhere the landing shows the plan prices the app charges', () => {
  const { monthly, yearly } = resolveLandingSettings({}, null, 'ar', apk)
  assert.equal(monthly.egp, PLAN_PRICES.monthlyEgp)
  assert.equal(yearly.egp, PLAN_PRICES.yearlyEgp)
})

test('the landing starts from the plan prices, not from a third number', () => {
  const src = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
  // the state the page shows before the settings/app read lands must be the same prices the app charges
  assert.match(src, /proPriceMonthly: PLAN_PRICES\.monthlyEgp, proPriceYearly: PLAN_PRICES\.yearlyEgp/)
  assert.ok(!/proPriceMonthly: 39\b/.test(src))
  assert.ok(!/proPriceYearly: 299\b/.test(src))
})
