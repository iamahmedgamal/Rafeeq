// 25 December 2026: the audit log on the English dashboard printed «16 ديسمبر 2026 03:19 م (القاهرة)». The label
// formatted the date, the clock and the city in Arabic whatever the screen's language. These tests pin both languages
// so the date a person reads always matches the interface they are reading it in.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { exchangeUpdatedLabel } from '../src/utils/exchangeDisplay.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const ARABIC = /[\u0600-\u06FF]/
const when = Date.parse('2026-12-16T13:19:00Z')

test('an English screen gets an English date, clock and city', () => {
  const label = exchangeUpdatedLabel(when, 'en')
  assert.ok(!ARABIC.test(label), 'Arabic reached an English label: ' + label)
  assert.match(label, /2026/)
  assert.match(label, /Cairo/)
  assert.match(label, /\d{1,2}:\d{2}/)
})

test('an Arabic screen keeps the words it had', () => {
  const label = exchangeUpdatedLabel(when, 'ar')
  assert.match(label, /القاهرة/)
  assert.ok(ARABIC.test(label))
})

test('a missing value is said in the screen language, not in Arabic', () => {
  assert.ok(!ARABIC.test(exchangeUpdatedLabel(null, 'en')))
  assert.ok(!ARABIC.test(exchangeUpdatedLabel('not a date', 'en')))
  assert.match(exchangeUpdatedLabel(null, 'ar'), /مش مسجل/)
})

test('the default stays Arabic, so a caller that passes no language is unchanged', () => {
  assert.match(exchangeUpdatedLabel(when), /القاهرة/)
})

test('the dashboard audit log passes the screen language', () => {
  const src = read('src/admin/AdminOwnerGrants.jsx')
  assert.match(src, /exchangeUpdatedLabel\(row\.at, lang\)/, 'the audit log must format in the screen language')
})
