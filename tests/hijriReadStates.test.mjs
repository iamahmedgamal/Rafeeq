import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')

test('a failed revision read no longer claims the months were not read', () => {
  // the months read and the revision read sit in separate try blocks, and the list state is set by the list read
  const listTry = src.indexOf('mergeMonthRows(data.rows || [])')
  const revisionTry = src.indexOf("action: 'hijri_month_revision'")
  assert.ok(listTry > 0 && revisionTry > listTry)
  assert.match(src, /setRows\(loaded\)\s*\n\s*setLoadState\('ready'\)/)
  // the failure text for the list is inside the list's own catch, before the revision call
  const listCatch = src.indexOf("setError(at('تعذر قراءة الشهور من الخادم. حدّث الصفحة.'))")
  assert.ok(listCatch > 0 && listCatch < revisionTry)
  // and nothing sets the list to error after the revision read starts
  assert.equal(src.slice(revisionTry).includes("setLoadState('error')"), false)
})

test('the failed-read line announces itself, and the last column says whose name it is', () => {
  // the failed-read sentence is passed on the error branch, and CardState draws a failed read as role="alert"
  // (tests/adminCardState.test.mjs holds that mapping)
  assert.match(src, /loadState === 'error' \? at\('الشهور مش مقروءة من الخادم/)
  assert.match(readFileSync(new URL('../src/admin/CardState.jsx', import.meta.url), 'utf8'), /line\.role === 'alert' \? ALARM : MUTED/)
  // 19 Dec 2026: the header cell and the value cell are separate elements now; the rule is asserted in two places.
  assert.match(src, /\{at\('بواسطة'\)\}/, 'the last column is named')
  assert.match(src, /<bdi>\{row\.confirmedBy \|\| at\('مش مسجّل'\)\}<\/bdi>/, 'and its value names who set the month')
  assert.ok(!/<span className="text-slate-400">\{row\.confirmedBy\}<\/span>/.test(src))
})
