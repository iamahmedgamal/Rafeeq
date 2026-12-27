// Every fee row with no price records the page that was checked for it, and the day it was checked.
//
// main, 27 Dec 2026: «كل صف رسم من غير سعر (الـ٧٢)، يتكتب معاه الصفحة اللي اتفحصت عشانه — ولو الصفحة دي مش بتذكر سعر،
// يبقى ده نفسه مسجّل». So a row with no number is not a row with no evidence: it carries the page, the day it was read,
// and (for the not-published ones) a verdict saying why there is no number.
//
// What the read found on 27 Dec 2026, across 71 pages fetched that day: currency appears on four of them and on none of
// them as this service's price - the traffic FAQ prints the vehicle-licence table from the traffic law, maspero prints
// fuel prices, and the two GAFI pages print capital minimums (١٠٠٠ جنيه / ٢٥٠ ألف جنيه). No row gained a price.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

const noPrice = []
for (const service of BUILTIN) for (const fee of (service.fees || [])) {
  if (!String(fee.price || '').trim()) noPrice.push({ service, fee })
}

test('no fee row is left without a price and without the page that was checked for it', () => {
  assert.ok(noPrice.length > 0, 'the fixture found no row without a price - it is measuring nothing')
  for (const { service, fee } of noPrice) {
    assert.match(String(fee.source || ''), /^https:\/\//, `${service.id}: «${fee.label}» has no price and no openable page`)
    assert.match(String(fee.sourceCheckedAt || ''), /^\d{4}-\d{2}-\d{2}$/, `${service.id}: «${fee.label}» does not say the day its page was read`)
  }
})

test('a row with no price says why there is no number', () => {
  for (const { service, fee } of noPrice) {
    if (fee.state === 'not_published' || fee.state === 'no_fee_by_nature') {
      assert.ok(String(fee.verdictText || '').trim().length > 0, `${service.id}: «${fee.label}» has no price and no verdict text`)
    }
  }
})

test('the read day is the day this was done, not a date carried over', () => {
  const stale = noPrice.filter(({ fee }) => fee.sourceCheckedAt < '2026-12-27')
  assert.deepEqual(stale.map(({ service, fee }) => `${service.id}: ${fee.label}`), [], 'a row still carries an older check day')
})
