import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { deepLinkRouteFromParams, parseAppDeepLink } from '../src/utils/appDeepLinks.js'
import { proBenefits, proDataNote } from '../src/utils/proCopy.js'
import { proExpiryReminders } from '../src/utils/familyReminders.js'
import { HEALTH_FEATURES } from '../src/utils/features.js'

const read = f => fs.readFileSync(f, 'utf8')

test('browser ?tab=worship&sub=quran and radio use the same parser as native links', () => {
  for (const sub of ['quran', 'radio', 'adhkar']) {
    const web = deepLinkRouteFromParams(new URLSearchParams(`tab=worship&sub=${sub}`))
    assert.deepEqual(web, { targetTab: 'worship', worshipIntent: { sub } })
    assert.deepEqual(parseAppDeepLink(`eg.rafeeq.app://open?tab=worship&sub=${sub}`), web)
  }
  assert.deepEqual(deepLinkRouteFromParams(new URLSearchParams('tab=worship&sub=evil')), { targetTab: 'worship' })
  assert.equal(deepLinkRouteFromParams(new URLSearchParams('tab=nope')), null)
  assert.match(read('src/App.jsx'), /deepLinkRouteFromParams\(params\)/)
})

test('vault benefit line uses the live policy value, not a hardcoded 40', () => {
  const line = proBenefits({ proDocuments: 25 }).find(l => l.includes('الخزنة'))
  assert.ok(line.includes('لحد 25') && !line.includes('40'))
  assert.ok(proBenefits({}).some(l => l.includes('لحد 40')))
})

test('data note: the 7-day transition claim only exists with medication features', () => {
  const note = proDataNote({ medicationGraceDays: 7 })
  assert.ok(note.includes('بياناتك بتفضل محفوظة'))
  assert.equal(note.includes('انتقالية'), HEALTH_FEATURES)
  if (HEALTH_FEATURES) assert.ok(note.includes('جداول الأدوية'))
})

test('plan card: label الباقات, comparison before payment, no payment while loading', () => {
  const c = read('src/components/SubscriptionCard.jsx')
  assert.ok(c.includes("'الباقات'") && !c.includes("'ترقية'"))
  assert.match(c, /const showPayment = !loading && shouldShowPayment/)
  assert.ok(c.indexOf('<table') < c.indexOf('{showPayment && <>'))
  const app = read('src/App.jsx')
  assert.ok(app.indexOf('id="pf-plan"') > app.indexOf('id="pf-app"'))
  assert.ok(app.indexOf('id="pf-plan"') < app.indexOf('id="pf-support"'))
})

test('expiry notices: one before expiry for affected schedules, none after, extras opt-in', () => {
  const end = Date.UTC(2027, 0, 20)
  const endIso = new Date(end).toISOString()
  const policy = { proNoticeLeadDays: 7, proNoticeFinalDays: 1, proNoticeAtExpiry: 1, proNoticeFollowUpDays: 7 }
  assert.deepEqual(proExpiryReminders(endIso, 7, policy, {}), [])
  const affected = proExpiryReminders(endIso, 7, policy, { affected: true })
  assert.equal(affected.length, HEALTH_FEATURES ? 1 : 0)
  const optIn = proExpiryReminders(endIso, 7, policy, { affected: true, optIn: true })
  assert.equal(optIn.length, HEALTH_FEATURES ? 2 : 1)
  for (const n of optIn) assert.ok(n.at.getTime() < end)
  const src = read('src/utils/familyReminders.js')
  assert.ok(!/getNotifPrefs\(\)\.general/.test(src.slice(src.indexOf('export const syncProExpiryNotices'))))
})
