import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { deepLinkRouteFromParams, parseAppDeepLink } from '../src/utils/appDeepLinks.js'
import { proBenefits, proDataNote } from '../src/utils/proCopy.js'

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
  const note = proDataNote({ reminderGraceDays: 7 })
  assert.ok(note.includes('بياناتك بتفضل محفوظة'))
  // The medication schedules are gone, so the note must not promise a transition for them any more.
  assert.equal(note.includes('انتقالية'), false)
  assert.equal(note.includes('جداول الأدوية'), false)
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
