// The copy the panel edits, and the floor under it: whatever happens to the stored text, a message still goes out
// with the code string rather than an empty one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  NOTIFICATION_TEMPLATES, fillNotificationTemplate, normalizeNotificationTemplates, notificationDate, renderNotification, validNotificationTemplate
} from '../src/utils/notificationTemplates.js'

// The sending path spells the date before it fills the template, so the test passes what the server passes.
const payment = { requestId: 'REQ-1042', until: notificationDate('2027-01-15') }

test('a date in a message is spelled, because 2027-01-15 reads as 15-01-2027 in an Arabic line', () => {
  // Right-to-left text reorders the three numbers around the hyphens, so the reader sees 15-01-2027 and cannot tell
  // which is the day. The copy spells it; anything that is not an ISO day passes through untouched.
  assert.equal(notificationDate('2027-01-15'), '15 يناير 2027')
  assert.equal(notificationDate('2026-12-01'), '1 ديسمبر 2026')
  assert.equal(notificationDate('15 يناير 2027'), '15 يناير 2027')
  assert.equal(notificationDate(''), '')
  assert.equal(notificationDate(null), '')
})

test('with nothing stored the code string is what goes out', () => {
  const out = renderNotification('payment_activated', payment, {})
  assert.equal(out.source, 'code')
  // 16 Dec 2026, Muse's final copy: the Pro notice says what happened and carries the request number.
  assert.equal(out.title, 'رفيق Pro اتفعّل')
  assert.equal(out.body, 'اشتراكك شغال لحد 15 يناير 2027. طلبك رقم REQ-1042.')
})

test('a stored template replaces the code string and keeps the values', () => {
  const stored = { payment_activated: { title: 'رفيق برو اتفعّل', body: 'دفعتك {requestId} اتأكدت، والاشتراك لحد {until}.' } }
  const out = renderNotification('payment_activated', payment, stored)
  assert.equal(out.source, 'custom')
  assert.equal(out.title, 'رفيق برو اتفعّل')
  assert.equal(out.body, 'دفعتك REQ-1042 اتأكدت، والاشتراك لحد 15 يناير 2027.')
})

test('a stored template that lost a value falls back to the code string', () => {
  const stored = { payment_activated: { title: 'رفيق برو اتفعّل', body: 'الاشتراك اتفعل.' } }
  const out = renderNotification('payment_activated', payment, stored)
  assert.equal(out.source, 'code', 'a message without the date it runs to is not a message')
})

test('a token nobody can fill is refused at save time, not left in the message', () => {
  const checked = validNotificationTemplate('transit_reward', { title: 'مكافأة', body: 'اتضافت {points} نقطة لخط {route} من {somewhere}.' })
  assert.equal(checked.ok, false)
  assert.match(checked.error, /\{somewhere\}/)
})

test('an empty or oversized message is refused with the reason', () => {
  assert.match(validNotificationTemplate('transit_reward', { title: ' ', body: 'نص {points} {route}' }).error, /العنوان فاضي/)
  assert.match(validNotificationTemplate('transit_reward', { title: 'مكافأة', body: '' }).error, /النص فاضي/)
  const long = 'ا'.repeat(400)
  assert.match(validNotificationTemplate('transit_reward', { title: 'مكافأة', body: `${long} {points} {route}` }).error, /أطول/)
})

test('the document refuses the whole set when one row is unusable, and drops keys no template owns', () => {
  const bad = normalizeNotificationTemplates({ templates: { transit_reward: { title: 'x', body: 'بدون متغيرات' } } })
  assert.equal(bad.ok, false)
  assert.match(bad.error, /transit_reward|مكافأة/)
  const cleaned = normalizeNotificationTemplates({ templates: { not_a_template: { title: 'x', body: 'y' } } })
  assert.deepEqual(cleaned, { ok: true, templates: {} })
})

test('every template keeps its required values in the code string', () => {
  for (const tpl of NOTIFICATION_TEMPLATES) {
    const checked = validNotificationTemplate(tpl.key, { title: tpl.title, body: tpl.body })
    assert.equal(checked.ok, true, `${tpl.key}: ${checked.error}`)
    assert.equal(fillNotificationTemplate(tpl.body, tpl.params).includes('{'), false, `${tpl.key} leaves a token unfilled with its own samples`)
  }
})

test('the sending paths ask the store for the copy instead of carrying it inline', () => {
  const paymentReview = readFileSync(new URL('../server/_paymentReview.js', import.meta.url), 'utf8')
  const transit = readFileSync(new URL('../server/_transitModeration.js', import.meta.url), 'utf8')
  const community = readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
  assert.match(paymentReview, /storedNotification\('payment_activated', \{ requestId, until: notificationDate\(expiresAt\.slice\(0, 10\)\) \}\)/, 'the sending path hands the store a spelled date, not a hyphenated one the reader has to decode')
  assert.match(transit, /storedNotification\('transit_reward', \{ points: rewardedPts, route: route\.name \|\| '' \}\)/)
  for (const key of ['community_mention', 'community_reply', 'community_comment', 'community_like_post', 'community_like_comment']) {
    assert.ok(community.includes(`storedNotification('${key}'`) || community.includes(`'community_like_post' : 'community_like_comment'`), key)
  }
  assert.equal(/title:\s*'تم تفعيل رفيق برو'/.test(paymentReview), false, 'the payment copy is not inline any more')
})

test('the store never throws for a caller that has no service account', async () => {
  const saved = process.env.FIREBASE_SERVICE_ACCOUNT
  delete process.env.FIREBASE_SERVICE_ACCOUNT
  try {
    const { storedNotification } = await import('../server/_notificationTemplatesStore.js')
    const out = await storedNotification('transit_reward', { points: 5, route: 'المعادي' })
    assert.equal(out.source, 'code')
    assert.equal(out.body, 'خط «المعادي» اتعتمد، والنقاط دخلت حسابك.')
  } finally {
    if (saved !== undefined) process.env.FIREBASE_SERVICE_ACCOUNT = saved
  }
})

test('a save without the confirmation is refused before it can change anyone\'s copy', () => {
  const api = readFileSync(new URL('../server/_notificationTemplatesApi.js', import.meta.url), 'utf8')
  assert.match(api, /if \(confirmed !== true\) return res\.status\(400\)/, 'the confirmation is required')
  assert.match(api, /requireStaff\(req, 'settings'\)/, 'and the permission comes first')
  const account = readFileSync(new URL('../api/account.js', import.meta.url), 'utf8')
  assert.match(account, /action\.startsWith\('notification_templates_'\)\) return handleNotificationTemplates/, 'the screen action is routed')
})
