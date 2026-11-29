import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMedicalQr, formatExpiry, hasMedicalData, isMedicalQrExpired, normalizeMedicalCard } from '../src/utils/medicalCard.js'

test('normalize trims, drops control characters and caps length', () => {
  const card = normalizeMedicalCard({ bloodType: ' O+ \n', allergies: 'x'.repeat(500), junk: 'no' })
  assert.equal(card.bloodType, 'O+')
  assert.equal(card.allergies.length, 200)
  assert.equal('junk' in card, false)
})
test('empty card builds no QR', () => {
  assert.equal(hasMedicalData({}), false)
  assert.equal(buildMedicalQr('أحمد', {}, 1), null)
})
test('QR text carries data and Latin-digit expiry', () => {
  const now = new Date(2026, 10, 30, 10, 5).getTime()
  const q = buildMedicalQr('أحمد', { bloodType: 'A+', contactPhone: '01000000000' }, 24, now)
  assert.equal(q.expiresAt, now + 24 * 3600000)
  assert.match(q.text, /فصيلة الدم: A\+/)
  assert.match(q.text, /صالحة حتى: 01\/12\/2026 10:05/)
  assert.equal(formatExpiry(now), '30/11/2026 10:05')
})
test('unknown duration falls back to one hour; expiry check', () => {
  const now = 1000000
  const q = buildMedicalQr('س', { bloodType: 'B+' }, 999, now)
  assert.equal(q.expiresAt, now + 3600000)
  assert.equal(isMedicalQrExpired(q.expiresAt, now + 3599999), false)
  assert.equal(isMedicalQrExpired(q.expiresAt, now + 3600000), true)
  assert.equal(isMedicalQrExpired(NaN), true)
})
