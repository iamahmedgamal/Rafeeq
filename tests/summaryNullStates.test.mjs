import test from 'node:test'
import assert from 'node:assert/strict'
import {tagAround} from './helpers/jsxTag.mjs'
import fs from 'node:fs'
import { nullState, readCount, readLine, reasonText, windowLine } from '../src/admin/summaryModel.js'

test('a null is one line of state, a real zero stays a number', () => {
  assert.deepEqual(nullState(null, 'القراءة فشلت'), { text: 'مش متاح', detail: 'القراءة فشلت', warn: true })
  assert.deepEqual(nullState(null, ''), { text: 'مش متاح', detail: '', warn: false })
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
  assert.ok(strip.includes('nullState(value, why, lang)'), 'the cell renders the state through the one helper')
  assert.ok(strip.includes('{readLine(counts, lang)}'))
  assert.ok(strip.includes('readCount([...COUNTED.map(key => s[key]), shownOpens])'), 'the read count covers every number the strip states, counting the opens figure actually shown')
})

test('a key waiting on other keys reads as blocked, not as a failure', () => {
  const blocked = nullState(null, 'blocked by usersTotal, usersGoogle, usersAnonymous, usersPassword')
  assert.deepEqual(blocked, { text: 'متوقف على الأرقام التانية', detail: '', warn: false })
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

test('a cell says its state once, and an incomplete strip does not claim every number was just calculated', () => {
  const strip = fs.readFileSync(new URL('../src/admin/SummaryStrip.jsx', import.meta.url), 'utf8')
  assert.ok(!strip.includes('state.line'), 'a failed cell no longer prints a second line repeating its state')
  assert.ok(!strip.includes('{counts.complete && <span>{live ?'), 'the age line is not gated on a complete read')
  assert.ok(strip.includes("{live ? at('آخر تحديث {age}',{age:ageLabel(summary, Date.now(), lang)})"), 'the age renders in both states, which is when it matters')
  assert.ok(strip.includes('{!counts.complete && <p className="mt-1 text-xs'), 'the read line is its own block, not a span in the age row')
  const readAt = strip.indexOf('{readLine(counts, lang)}')
  assert.ok(readAt > 0, 'the read line is gone')
  const holder = tagAround(strip, readAt)
  assert.equal(holder.name, 'p', 'the read line sits in its own paragraph, not inside the age row')
  assert.ok(strip.slice(Math.max(0, holder.open - 40), holder.open).includes('!counts.complete'), 'and it is drawn only when the read is partial')
  assert.ok(strip.includes('{readLine(counts, lang)}'), 'when the read is partial the foot says how many came back')
  assert.ok(strip.includes('onRetry') && strip.includes('حاول تاني'), 'a partial read offers a retry instead of leaving the reader stuck')
})

test('the strip names the two windows once, instead of disclaiming them in every cell', () => {
  assert.equal(windowLine({ cutoff: Date.parse('2026-12-02T19:43:00.000Z') }, 'Africa/Cairo'), 'الاستخدام: كل السجلات. النشاط: منذ 02/12')
  assert.equal(windowLine({ cutoff: Date.parse('2026-12-02T19:43:00.000Z') }, 'UTC'), 'الاستخدام: كل السجلات. النشاط: منذ 02/12')
  assert.equal(windowLine({}, 'Africa/Cairo'), 'الاستخدام: كل السجلات.', 'no cutoff, no claim about the activity window')
  assert.equal(windowLine(null, 'Africa/Cairo'), 'الاستخدام: كل السجلات.')
  assert.ok(!windowLine({ cutoff: Date.parse('2026-12-02T19:43:00.000Z') }, 'Africa/Cairo').endsWith('.'), 'a label takes no terminal stop')
})

test('the footer says when the numbers were read, and never that they were read just now and are old', () => {
  const strip = fs.readFileSync(new URL('../src/admin/SummaryStrip.jsx', import.meta.url), 'utf8')
  assert.ok(!strip.includes('محسوبة دلوقتي'), 'a sentence cannot say it was counted now and name an age in the same breath')
  assert.ok(strip.includes("at('آخر تحديث {age}',{age:ageLabel(summary, Date.now(), lang)})"), 'it says when it was read')
  assert.ok(strip.includes('windowLine(s, undefined, lang)'), 'the two windows are named once, under the numbers')
})
