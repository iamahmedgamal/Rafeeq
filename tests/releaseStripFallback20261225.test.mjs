// 25 December 2026 (Ahmed, P0): the release card on the dashboard home showed
// «بيانات النشر المتحقق منها مش متاحة حاليًا» - the first thing he sees - and the console was clean, so the empty
// state was the code's own answer. The strip now falls back to the stored release record and, failing that, names the
// reason (rate limit, offline, timeout, unexpected body) instead of a flat "not available". This test pins all three
// states and both languages, so a later change to the response shape cannot quietly empty the card again.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { releaseStrip } from '../src/admin/releaseMetrics.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const ARABIC = /[\u0600-\u06FF]/
const verified = { version: '2.12.0', build: 481, apkUrl: 'https://example.test/rafeeq.apk', workflowRunId: '51468097537' }
const stored = { version: '2.12.0', build: 481, apkUrl: 'https://example.test/rafeeq.apk' }

test('a verified release is printed as verified', () => {
  const line = releaseStrip(verified, null, 'ready', 'ar')
  assert.equal(line.source, 'verified')
  assert.equal(line.version, '2.12.0')
  assert.equal(line.build, 481)
  assert.equal(line.message, '')
})

test('an empty read falls back to the stored release instead of emptying the card', () => {
  const line = releaseStrip(null, stored, 'quota', 'ar')
  assert.equal(line.source, 'stored')
  assert.equal(line.version, '2.12.0')
  assert.equal(line.build, 481)
  assert.match(line.message, /سجل الإصدار المحفوظ/, 'the fallback must say it is the stored record')
  assert.equal(line.apkUrl, 'https://example.test/rafeeq.apk')
})

test('a rate-limited read says it hit the limit, not that there is no release', () => {
  const line = releaseStrip(null, null, 'quota', 'ar')
  assert.equal(line.source, 'none')
  assert.match(line.message, /حد الاستخدام/)
  assert.ok(!/مش متاحة/.test(line.message), 'the flat "not available" is what the owner saw: ' + line.message)
})

test('an offline read says the source could not be reached', () => {
  const line = releaseStrip(null, null, 'offline', 'ar')
  assert.match(line.message, /الاتصال بالمصدر/)
})

test('nothing known at all still answers in the owner words', () => {
  const line = releaseStrip(null, null, 'empty', 'ar')
  assert.equal(line.source, 'none')
  assert.match(line.message, /مش متاحة/)
})

test('an English screen never prints the Arabic of any of these', () => {
  for (const state of ['quota', 'offline', 'timeout', 'invalid', 'forbidden', 'empty']) {
    const line = releaseStrip(null, state === 'invalid' ? { version: '2.12.0', build: 481, apkUrl: 'https://example.test/a.apk' } : null, state, 'en')
    assert.ok(!ARABIC.test(line.message), `Arabic reached an English screen for ${state}: ${line.message}`)
    assert.ok(line.message.length > 0, 'an English screen got an empty line for ' + state)
  }
  const fallback = releaseStrip(null, stored, 'offline', 'en')
  assert.ok(!ARABIC.test(fallback.message), 'the stored-record note carries Arabic in English: ' + fallback.message)
})

test('the card prints the strip, it does not print its own empty sentence', () => {
  const src = read('src/admin/AdminOverview.jsx')
  assert.match(src, /releaseStrip\(androidRelease, storedRelease, releaseState, lang\)/, 'the card must use releaseStrip')
  assert.ok(!/\{androidRelease\?<>/.test(src), 'the card still prints the verified release or nothing')
  assert.match(src, /action=app_update/, 'the fallback reads the stored release record')
})
