import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The month list starts empty, so the screen used to say «مفيش شهور محفوظة لحد الآن.» while the read was still in
// flight, and again when the read had failed. Three different situations, one sentence. And the form saves a
// month with a year the screen never showed.
const source = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')

test('the empty month list is only claimed once the read has answered', () => {
  // The card hands its state to CardState, and 'ready' with no rows is the only path that draws the empty line.
  // 18 Dec: Muse's v3 added lang and text/next props; the guarantee is that the empty line waits for loadState.
  assert.match(source, /<CardState lang=\{lang\}\s*\n\s*state=\{loadState\}\s*\n\s*empty=\{rows\.length === 0\}/)
  assert.doesNotMatch(source, /\{rows\.length === 0 &&/)
})

test('a read in flight says so', () => {
  assert.match(source, /loadState === 'loading' \? at\('جاري تحميل الشهور من الخادم…'\)/)
})

test('a failed read does not read as an empty list', () => {
  assert.match(source, /loadState === 'error' \? at\('الشهور مش مقروءة من الخادم/)
  assert.match(source, /setLoadState\('error'\)/)
})

test('the month the save will write is named with its year', () => {
  // 2026-12-10: the line under the form now names the month from the app's own table («هتحفظ رجب سنة 1448») instead
  // of printing its number, because the owner reads a month by its name. The guarantee kept: the line says which
  // month and which year the click will write.
  // 2026-12-10 (r9): the parent asked for the whole sentence before the click - month, year and the first day in
  // words («هتحفظ شعبان 1448، أول يومه 8 فبراير 2027») - so the line is now built from formMonthName and arDate.
  // The guarantee kept: the line names the month and the year the click will write, and the day it starts.
  assert.match(source, /at\('هتحفظ \{month\} \{year\}، أول يومه \{date\}\.',\{month:at\(formMonthName\),year:form\.hy,date:arDate\(startIso,lang\)\}\)/)
  assert.match(source, /const formMonthName = form\.hm \? HIJRI_MONTHS_AR\[Number\(form\.hm\) - 1\]/, 'the name still comes from the app table')
})
