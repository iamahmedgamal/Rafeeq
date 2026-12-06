import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { nullState, readCount, readLine, reasonText } from '../src/admin/summaryModel.js'

test('a null is a state that says why, a real zero stays a number', () => {
  assert.deepEqual(nullState(null, 'القراءة فشلت'), { text: 'مش مقروء', line: 'مش متاح: القراءة فشلت', warn: true })
  assert.deepEqual(nullState(null, ''), { text: 'مش مقروء', line: 'مش متاح', warn: false })
  assert.equal(nullState(0, 'القراءة فشلت'), null, 'a real zero is a number and never a state')
  assert.equal(nullState(4, ''), null)
})

test('the strip says how many of its numbers it actually read', () => {
  assert.deepEqual(readCount([1, null, 0, null]), { read: 2, total: 4, complete: false })
  assert.deepEqual(readCount([1, 0]), { read: 2, total: 2, complete: true })
  assert.deepEqual(readCount([]), { read: 0, total: 0, complete: true })
})

test('the strip renders the state instead of a dash and carries the count of read numbers', () => {
  const strip = fs.readFileSync(new URL('../src/admin/SummaryStrip.jsx', import.meta.url), 'utf8')
  assert.ok(!strip.includes("'—'"), 'no bare dash is left standing for an unread number')
  assert.ok(strip.includes('nullState(s[key], whyOf(key))'))
  assert.ok(strip.includes('{readLine(counts)}'))
  assert.ok(strip.includes('readCount(GROUPS'))
})

test('a key waiting on other keys reads as blocked, not as a failure', () => {
  const blocked = nullState(null, 'blocked by usersTotal, usersGoogle, usersAnonymous, usersPassword')
  assert.deepEqual(blocked, { text: 'مش مقروء', line: 'متوقف على الأرقام التانية', warn: false })
  assert.equal(blocked.warn, false, 'a blocked key keeps the calm tone, it did not fail')
  assert.equal(nullState(null, 'failed: http 400 Unknown name').warn, true, 'a failure keeps the warning tone')
})

test('a reason is read by its class, so a cause that carries detail still says the same sentence', () => {
  assert.equal(reasonText('failed: http 400 Unknown name "aggregations"'), 'القراءة فشلت')
  assert.equal(reasonText('quota: daily reads exhausted'), 'حصة القراءة خلصت')
  assert.equal(reasonText('denied: missing scope'), 'الصلاحية مرفوضة')
  assert.equal(reasonText('not-found: /api/account'), 'المسار مش موجود')
  assert.equal(reasonText('something-new: whatever'), 'القراءة فشلت')
  assert.equal(reasonText(''), '')
})

test('the read count spells out one and two and uses the numeral from three up', () => {
  assert.equal(readLine({ read: 1, total: 7, complete: false }), 'قرأنا رقم واحد من 7 أرقام. الباقي مش متاح.')
  assert.equal(readLine({ read: 2, total: 7, complete: false }), 'قرأنا رقمين من 7 أرقام. الباقي مش متاح.')
  assert.equal(readLine({ read: 3, total: 7, complete: false }), 'قرأنا 3 من 7 أرقام. الباقي مش متاح.')
  assert.equal(readLine({ read: 10, total: 12, complete: false }), 'قرأنا 10 من 12 أرقام. الباقي مش متاح.')
  assert.equal(readLine({ read: 0, total: 7, complete: false }), 'مقدرناش نقرا ولا رقم من 7.')
  assert.equal(readLine({ read: 7, total: 7, complete: true }), '', 'a complete read has nothing to add')
  assert.equal(readLine(readCount([1, null, null, null, null, null, null])), 'قرأنا رقم واحد من 7 أرقام. الباقي مش متاح.')
  assert.equal(readLine(readCount([1, 2, null, null, null, null, null])), 'قرأنا رقمين من 7 أرقام. الباقي مش متاح.')
})

test('an incomplete strip does not claim every number was just calculated', () => {
  const strip = fs.readFileSync(new URL('../src/admin/SummaryStrip.jsx', import.meta.url), 'utf8')
  assert.ok(strip.includes('{counts.complete && <span>{live ?'), 'the live sentence only renders when every number was read')
  assert.ok(strip.includes('{!counts.complete && <span>{readLine(counts)}</span>}'), 'when the read is partial the foot says how many came back')
})
