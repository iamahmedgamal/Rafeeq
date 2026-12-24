// The adhan notification carries two lines: the title Ahmed asked for, and the advice line under it. On 24 December
// 2026 the title was right in all four places and the body was missing from all of them, so the phone showed a title
// with nothing under it. The advice line is not new: it was the body of the same notification in the tree at 037ec746
// (adhanPlan.js:64, liveNotices.js:78, notificationPrefs.js:567) and it is still in the dictionary at
// src/utils/worshipI18n.js:557.
//
// Fails on the code as it stood: no event, notice or scheduled notification carried a body.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import { buildAdhanPlan } from '../src/utils/adhanPlan.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
export const ADHAN_ADVICE = 'حافظ على صلاتك في وقتها — رفيق معاك في كل خطوة.'

const day = {
  dateKey: '2026-12-24', timezone: 'Africa/Cairo',
  timings: { Fajr: '05:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '17:00', Isha: '18:30' },
}
const now = new Date('2026-12-24T00:00:00Z')

test('every event in the native plan carries the advice line and the full title', () => {
  const { events } = buildAdhanPlan({
    prefs: { prayers: { Fajr: 'adhan', Dhuhr: 'adhan', Asr: 'adhan', Maghrib: 'adhan', Isha: 'adhan' } },
    days: [day], now, coveredUntil: 0, allowAdhan: false,
  })
  assert.ok(events.length >= 5, 'the plan is empty, so this proves nothing')
  for (const e of events) {
    assert.equal(e.title, `حان الآن موعد أذان ${e.label}`, `${e.prayer} lost the full title`)
    assert.equal(e.body, ADHAN_ADVICE, `${e.prayer}/${e.kind} has no advice line`)
  }
})

test('the in-app notice and the scheduled notification carry the same line', () => {
  const live = read('src/utils/liveNotices.js')
  const prefs = read('src/utils/notificationPrefs.js')
  assert.match(live, /body:\s*ADHAN_ADVICE/, 'the in-app adhan notice has no body')
  assert.match(prefs, /body:\s*ADHAN_ADVICE/, 'the scheduled adhan notification has no body')
})

test('the advice line has one source, and it is the literal from the dictionary', () => {
  const copy = read('src/data/adhanCopy.js')
  assert.ok(copy.includes(ADHAN_ADVICE), 'the advice line is not in one place')
  assert.ok(read('src/utils/worshipI18n.js').includes(`"${ADHAN_ADVICE}":`), 'the dictionary no longer holds the same literal')
})
