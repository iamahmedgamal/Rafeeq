import assert from 'node:assert/strict'
import test from 'node:test'
import { dashboardReport, publicPaymentRow, publicTicketRow, publicUserRow } from '../src/admin/reportExport.js'
import { resolveLandingSettings } from '../src/site/settings.js'

const apk = 'https://downloads.example.test/rafeeq.apk'
const play = 'https://play.google.com/store/apps/details?id=eg.rafeeq.app'

test('landing uses the approved download configuration with an HTTPS fallback', () => {
  const fallback = resolveLandingSettings({ apkUrl: 'https://secret@example.test/rafeeq.apk', playStoreUrl: play, playStoreEnabled: false }, null, 'ar', apk)
  assert.equal(fallback.playStoreUrl, '')
  assert.equal(fallback.apkUrl, apk)
  const legacy = resolveLandingSettings({ apkUrl: apk, playStoreUrl: play }, null, 'en', '')
  assert.equal(legacy.playStoreUrl, play)
  assert.equal(resolveLandingSettings({ apkUrl: 'javascript:alert(1)' }, null, 'ar', 'http://example.test/file').apkUrl, undefined)
})

test('landing is Arabic only: stored English copy is ignored on purpose, complete FAQs and the mockup switch', () => {
  // Ahmed 2026-12-15: «الموقع عربي بس». English fields may still sit in stored
  // settings, but resolveLandingSettings must never surface them, whatever
  // language is requested. This asserts the ignoring, not just its absence.
  const config = {
    landingTitle: ' دليل رفيق ', landingTitleEn: ' Rafeeq guide ',
    landingSubtitle: 'عربي بس', landingSubtitleEn: 'Arabic only',
    landingShowMockups: false,
    customFaqs: [null, { q: 'سؤال', a: 'إجابة', qEn: 'Question', aEn: 'Answer' }, { q: 'سؤال تاني', a: 'إجابة تانية', qEn: 'Incomplete' }]
  }
  const ar = resolveLandingSettings(config, null, 'ar', apk)
  const en = resolveLandingSettings(config, null, 'en', apk)
  assert.equal(ar.copy.landingTitle, 'دليل رفيق')
  assert.equal(en.copy.landingTitle, 'دليل رفيق', 'an English request still gets the Arabic title')
  assert.equal(en.copy.landingSubtitle, 'عربي بس', 'the stored English subtitle is ignored')
  assert.equal(JSON.stringify(en).includes('Rafeeq guide'), false, 'no stored English copy leaks into the result')
  assert.equal(JSON.stringify(en).includes('Question'), false, 'no stored English FAQ leaks into the result')
  // 2026-12-14: removed by owner decision - the mockup always shows. The switch is gone from
  // src/site/settings.js (showMockups is true unconditionally).
  assert.equal(ar.showMockups, true)
  assert.equal(ar.customFaqs.length, 2)
  assert.deepEqual(en.customFaqs, [['سؤال', 'إجابة'], ['سؤال تاني', 'إجابة تانية']], 'FAQs stay Arabic and complete-pair filtering uses the Arabic fields')
})

test('independent pricing takes priority over older landing prices', () => {
  const config = { proPriceMonthly: 47, proPriceYearly: 400 }
  assert.equal(resolveLandingSettings(config, null, 'ar', apk).monthly.egp, 47)
  const result = resolveLandingSettings(config, { monthlyEgp: 60, yearlyEgp: 470 }, 'ar', apk)
  assert.equal(result.monthly.egp, 60)
  assert.equal(result.yearly.egp, 470)
})

test('report exports include aggregate totals and exclude personal fields', () => {
  const fixture = {
    st: { events: 3, installs: null, usersTotal: 1, email: 'private@example.test' },
    users: [{ email: 'private@example.test' }],
    tickets: [{ ip: '192.0.2.7', text: 'private contents' }],
    paymentsLoaded: true,
    payReqs: [{ status: 'activated', amount: 50, currency: 'EGP', receiptData: 'private receipt', payerAccount: 'test account' }]
  }
  assert.deepEqual(dashboardReport(fixture, new Date(0)), {
    exportedAt: '1970-01-01T00:00:00.000Z',
    events: 3, installs: null, userRecords: 1,
    paymentSample: { size: 1, pendingCount: 0, EGP: 50, USD: 0 }
  })
  assert.equal(dashboardReport({ paymentsLoaded: false }).paymentSample, null)
})

test('summary CSV rows allowlist attributes and discard free text and identifiers', () => {
  // The provider and platform ids now have their own columns beside the readable words (see USER_EXPORT_HEADERS); the
  // rule this test protects is unchanged: free text and anything off the allowlist is still discarded.
  assert.deepEqual(publicUserRow({ provider: 'anonymous', platform: 'web', appVersion: '2.8.0', uid: 'secret' }), ['زائر بدون حساب', 'anonymous', 'متصفح', 'web', '2.8.0'])
  assert.deepEqual(publicUserRow({ provider: 'email@example.test', platform: 'custom platform', appVersion: 'secret' }), ['', '', '', '', ''])
  assert.deepEqual(publicPaymentRow({ plan: 'شهري', method: 'instapay', amount: 50, currency: 'EGP', status: 'activated', txRef: 'private' }), ['شهري', 'instapay', 50, 'EGP', 'activated'])
  assert.deepEqual(publicTicketRow({ status: 'closed', text: 'private' }), ['closed'])
})

test('payment receipts accept raster data URLs and reject active or external content', async () => {
  const { isReceiptImage } = await import('../src/utils/receiptImage.js')
  assert.equal(isReceiptImage('data:image/jpeg;base64,YQ=='), true)
  assert.equal(isReceiptImage('data:image/svg+xml;base64,YQ=='), false)
  assert.equal(isReceiptImage('https://example.test/receipt.png'), false)
  assert.equal(isReceiptImage('data:image/png;base64,' + 'a'.repeat(1400000)), false)
})

test('dashboard activity skips invalid dates and timestamps ahead of the measurement window', async () => {
  const { activeUsers } = await import('../src/admin/analytics.js')
  const now = Date.parse('2026-11-20T12:00:00Z')
  assert.deepEqual(activeUsers([
    { lastSeen: '2026-11-20T10:00:00Z' },
    { lastSeen: '2026-11-20T14:00:00Z' },
    { lastSeen: { seconds: Infinity } },
    { firstSeen: '2026-11-15T12:00:00Z' }
  ], now), { dau: 1, wau: 2, mau: 2 })
})
