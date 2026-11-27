import test from 'node:test'
import assert from 'node:assert/strict'
import { proComparisonRows, proLimitMessage, PRO_BENEFITS_AR } from '../src/utils/proCopy.js'
import { ENTITLEMENT_DEFAULTS as P } from '../src/utils/entitlements.js'

test('comparison rows use the live policy numbers', () => {
  const rows = proComparisonRows({ ...P, proDocuments: 30 })
  assert.equal(rows.find(r => r.id === 'documents').pro, 'لحد 30')
  assert.equal(rows.find(r => r.id === 'members').free, `${P.freeChildren} طفل`)
  assert.equal(proComparisonRows(P, 'en')[0].label, 'Family profiles')
})
test('limit messages name both limits and reassure that data stays', () => {
  for (const kind of ['child', 'medication', 'document']) {
    const m = proLimitMessage(kind, P)
    assert.match(m, /رفيق برو/)
    assert.ok(/محفوظة/.test(m) || kind === 'medication')
  }
  assert.match(proLimitMessage('child', P, 'ar', true), /وصلت لحد ملفات الأسرة في باقتك/)
  assert.ok(!PRO_BENEFITS_AR.some(line => line.includes('خزنة مفتوحة')))
})
import { shouldShowPayment } from '../src/utils/proCopy.js'
import { readFileSync } from 'node:fs'
test('payment UI hidden for active Pro, shown for Free, expired, grace and near expiry', () => {
  assert.equal(shouldShowPayment({ isPro: true }), false)
  assert.equal(shouldShowPayment({ isPro: false }), true)
  assert.equal(shouldShowPayment({ isPro: true, isExpiringSoon: true }), false)
  assert.equal(shouldShowPayment({ isPro: false, isExpiringSoon: false }), true)
  assert.equal(shouldShowPayment({ isPro: true, inRenewalGrace: true }), true)
  const src = readFileSync('src/components/SubscriptionCard.jsx', 'utf8')
  assert.ok(src.includes('{showPayment && <>') && src.includes('if (!expanded || !showPayment || !LEGACY_MANUAL_PAYMENT) return'))
})
test('inline upsell card is wired to family and vault limits for Free only', () => {
  const fam = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')
  const vault = readFileSync(new URL('../src/components/Vault.jsx', import.meta.url), 'utf8')
  assert(fam.includes('<ProLimitCard') && fam.includes('setLimitHit(!famPro)'))
  assert(vault.includes('<ProLimitCard') && vault.includes('!isPro&&err===proLimitMessage'))
})
test('PRO badge shimmer respects reduced motion', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  assert(css.includes('@keyframes rf-pro-shimmer'))
  assert(/prefers-reduced-motion: reduce\) \{ \.rf-pro-shimmer \{ animation: none/.test(css))
})
test('locked avatars and frames preview without being saved', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert(app.includes("if(lk){setPrevAv(a.id);return}setPrevAv('');setCAv(a.id)"))
  assert(app.includes("if(lk){setPrevFrame(f.id);return}setPrevFrame('');setCFrame(f.id)"))
  assert(!/body:JSON\.stringify\(\{action:'update_profile'[^}]*prev(Av|Frame)/.test(app))
})
