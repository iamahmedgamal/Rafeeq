import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { prayerCardSpec, trainCardSpec, specShareText, validateSpec } from '../src/utils/shareCardSpecs.js'

// Useful-result sharing (Ahmed, 2026-12-17): prayer times and a train result
// leave as a clean image plus words, both carrying the generic download link.
// Service papers, metro and product already had image cards; this locks the
// two that were missing and the shared text shape.
test('prayer card spec and share text carry times, place and download link', () => {
  const spec = prayerCardSpec({
    times: { fajr: '05:12', sunrise: '06:45', dhuhr: '11:51', asr: '14:39', maghrib: '16:58', isha: '18:21' },
    dateLabel: 'الخميس 17 ديسمبر 2026',
    place: 'القاهرة',
  })
  assert.equal(validateSpec(spec).ok, true)
  assert.equal(spec.rows.length, 6)
  const text = specShareText(spec)
  assert.match(text, /الفجر: 5:12 ص/)
  assert.match(text, /القاهرة/)
  assert.match(text, /حمّل رفيق مجانًا: https:\/\/rafeeq-eg\.pages\.dev\/$/)
})

test('train card spec keeps route, times and fares, never seats', () => {
  const spec = trainCardSpec({
    no: '15', from: 'القاهرة', to: 'الإسكندرية', dateLabel: 'الخميس 17 ديسمبر 2026',
    depart: '12:15', arrive: '16:00', duration: '3 س 45 د',
    classes: [{ label: 'درجة ثانية', value: '65 ج.م', seats: 175 }],
  })
  assert.equal(validateSpec(spec).ok, true)
  assert.match(spec.title, /قطار 15/)
  const text = specShareText(spec)
  assert.match(text, /قيام: 12:15/)
  assert.match(text, /درجة ثانية: 65 ج\.م/)
  assert.doesNotMatch(text, /175/)
  assert.match(text, /rafeeq-eg\.pages\.dev/)
})

test('empty results are never shared', () => {
  assert.equal(specShareText(prayerCardSpec({ times: {} })), '')
  assert.equal(specShareText(trainCardSpec({})), '')
  assert.equal(validateSpec(trainCardSpec({ no: '15' })).ok, false)
})

test('prayer and train share buttons are wired to the card specs', () => {
  const worship = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.match(worship, /ShareCardButton[^>]*prayerCardSpec/)
  assert.match(worship, /شارك المواقيت/)
  const board = fs.readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')
  assert.match(board, /trainCardSpec/)
  assert.match(board, /شارك القطار/)
  const button = fs.readFileSync(new URL('../src/components/ShareCardButton.jsx', import.meta.url), 'utf8')
  assert.match(button, /specShareText\(built\)/)
})
