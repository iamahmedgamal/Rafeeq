// Plans & limits and Integrations & log have to answer the question a reader arrives with, not just draw a value.
//
// Ahmed, 19 Dec 2026: «"كمّل" معناها مش "بيشتغل". معناها "محدش يحتاج يسأل"» - a bare 12 is not a limit, a "Working"
// with no time is not a statement about now, and a lock written in small print is not a lock. These assertions pin
// the three answers on each screen so a later edit cannot quietly take them away.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ENTITLEMENT_BOUNDS, UNWIRED_ENTITLEMENT_KEYS } from '../src/utils/entitlements.js'

const settings = readFileSync(new URL('../src/admin/AdminLiveSettings.jsx', import.meta.url), 'utf8')
const row = readFileSync(new URL('../src/admin/LiveLimitRow.jsx', import.meta.url), 'utf8')
const health = readFileSync(new URL('../src/AdminHealth.jsx', import.meta.url), 'utf8')
const enSettings = readFileSync(new URL('../src/admin/adminI18nLiveSettings.js', import.meta.url), 'utf8')
const enHealth = readFileSync(new URL('../src/admin/adminI18nHealth.js', import.meta.url), 'utf8')

// The keys the screen draws: everything in the bounds map minus the ones nothing enforces and the one Muse kept off.
const HIDDEN = ['reminderGraceDays']
const shownKeys = Object.keys(ENTITLEMENT_BOUNDS).filter(key => !UNWIRED_ENTITLEMENT_KEYS.includes(key) && !HIDDEN.includes(key))

test('every limit on the screen says what it stops and what happens at it', () => {
  const block = settings.slice(settings.indexOf('const LIMIT_EFFECTS'), settings.indexOf('}', settings.indexOf('const LIMIT_EFFECTS')))
  for (const key of shownKeys) assert.match(block, new RegExp(key + ':'), `${key} has no effect sentence`)
  assert.match(settings, /hint=\{LIMIT_EFFECTS\[key\]\}/, 'the sentence has to reach the row')
  assert.match(row, /hint&&/, 'the row has to draw the sentence')
})

test('the effect sentences are translated, not left in Arabic on the English screen', () => {
  for (const key of shownKeys) {
    const match = settings.match(new RegExp(key + ":'([^']+)'"))
    assert.ok(match, `${key} sentence missing`)
    assert.ok(enSettings.includes('"' + match[1] + '"'), `${key} sentence has no English entry`)
  }
})

test('a changed draft says it is not live yet, in the header, the row, and a count above the table', () => {
  assert.match(settings, /data-testid="draft-not-live"/, 'the count of changed limits above the table')
  assert.match(settings, /المسودة \(مش حيّة\)/, 'the draft column header says it is not live')
  assert.match(row, /مسودة — مش حيّة/, 'a changed row says it is a draft that is not live')
})

test('the publish lock is a visible state, not a footnote', () => {
  assert.match(settings, /data-testid="publish-locked"/, 'the lock needs its own element')
  assert.match(settings, /النشر مقفول: اعمل معاينة للمسودة الأول\./, 'the lock says what to do')
})

test('a probe prints when it was asked, so "Working" is not read as a statement about now', () => {
  assert.match(health, /checkedAt:at0/, 'a full run stamps every probe')
  assert.match(health, /checkedAt:Date\.now\(\)/, 'a single re-check stamps its own row')
  assert.match(health, /at\('آخر فحص'\)/, 'the row prints the moment')
  assert.match(health, /arDateTime\(c\.checkedAt,\{lang\}\)/, 'the moment is formatted, not a raw number')
})

test('a failing integration is a different card, and its detail is kept apart from its state', () => {
  assert.match(health, /probe-'\+c\.ok/, 'the row carries its state for the reader and for a test')
  assert.match(health, /bg-red-50/, 'a failed probe is drawn as a fault, not as a red word in a green row')
  assert.match(health, /at\('التفاصيل'\)/, 'the detail has its own label')
  assert.ok(enHealth.includes('"آخر فحص"'), 'the moment label is translated')
})
