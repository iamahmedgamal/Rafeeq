import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { cleanPricingPatch, supportLinksProjection } from '../api/promo.js'

test('public support projection carries exactly the two links, never prices', () => {
  const { patch } = cleanPricingPatch({
    monthlyEgp: 34.99, quarterlyEgp: 89.99, yearlyEgp: 299.99,
    monthlyUsd: 2, quarterlyUsd: 5, yearlyUsd: 10,
    showPlans: true, instapayHandle: ' https://ipn.eg/S/x ', paypalUrl: 'https://paypal.me/x',
    note: 'private note', paymentEmails: 'someone@example.test'
  })
  const projection = supportLinksProjection(patch, '2026-12-18T00:00:00.000Z')
  assert.deepEqual(projection, {
    instapayHandle: 'https://ipn.eg/S/x',
    paypalUrl: 'https://paypal.me/x',
    updatedAt: '2026-12-18T00:00:00.000Z'
  })
  for (const key of ['monthlyEgp', 'yearlyEgp', 'monthlyUsd', 'note', 'paymentEmails', 'showPlans']) {
    assert.equal(key in projection, false, key)
  }
})

test('visitor surfaces read the projection and rules keep full pricing signed-in only', () => {
  const dialog = fs.readFileSync(new URL('../src/components/SupportChoiceDialog.jsx', import.meta.url), 'utf8')
  assert.match(dialog, /doc\(db,'settings','supportLinks'\)/)
  assert.doesNotMatch(dialog, /doc\(db,'settings','pricing'\)/)
  const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  assert.match(rules, /id == 'pricing' && signedIn\(\)/)
  assert.match(rules, /'app','supportLinks','entitlements'/)
  assert.doesNotMatch(rules, /'app','pricing','entitlements'/)
  // The settings read clause now names pricing with its own reader and asks can('settings') last.
  assert.match(rules, /id == 'pricing' && signedIn\(\)\) \|\| can\('settings'\)/)
  const api = fs.readFileSync(new URL('../api/promo.js', import.meta.url), 'utf8')
  const block = api.slice(api.indexOf("if (action === 'admin_update_pricing')"), api.indexOf("if (action === 'admin_update_code_status')"))
  assert.match(block, /settings\/pricing/)
  assert.match(block, /settings\/supportLinks.*supportLinksProjection\(patch, nowIso\)/)
  assert.ok(block.indexOf('settings/supportLinks') < block.indexOf(':commit') || block.includes('writes: ['))
})
