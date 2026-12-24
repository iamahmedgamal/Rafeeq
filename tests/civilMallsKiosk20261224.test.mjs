// The mall kiosks issue certificates, not national ID cards.
//
// The entry used to ask the reader for a national ID papers list, which sent a person to a mall expecting a card
// the machine cannot print. The two official pages read on 24 December 2026 say what the machine does: mechanised
// birth/death/marriage/divorce certificates, identity checked by matching the face and one finger against the
// biometric national ID database, cash paid in the machine, and no documents required at all. These tests pin the
// corrected entry so the papers question cannot come back.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN as services } from '../src/data/services.js'

const malls = () => {
  const row = services.find(s => s.id === 'cairo-giza-civil-malls')
  assert.ok(row, 'cairo-giza-civil-malls is missing from the catalogue')
  return row
}

test('the kiosk entry says certificates, and says it is not an ID card', () => {
  const row = malls()
  const text = [row.online, ...(row.docs || []), ...(row.steps || [])].join(' ')
  assert.match(text, /شهادات ميلاد\/وفاة\/زواج\/طلاق/)
  assert.match(row.online, /مفيش بطاقة رقم قومي من الماكينة/)
  assert.doesNotMatch(text, /بطاقة رقم قومي موحدة/)
  assert.doesNotMatch(text, /لم نثبت قائمة بطاقة/)
})

test('the kiosk entry records the identity check and that no papers are needed', () => {
  const row = malls()
  const text = [row.online, ...(row.docs || [])].join(' ')
  assert.match(text, /بصمة الوجه وأحد الأصابع/)
  assert.match(text, /مفيش مستندات مطلوبة/)
  assert.match(row.online, /الدفع نقدي/)
})

test('the kiosk entry carries both official sources and todays date', () => {
  const row = malls()
  assert.ok((row.extraSources || []).includes('https://cso.moi.gov.eg/smartrecords'))
  assert.equal(row.checkedAt, '2026-12-24')
  assert.ok((row.checkedFields || []).includes('kiosk-issuance-type'))
  assert.ok(!(row.unresolvedFields || []).includes('id-card-docs'), 'the ID card papers question does not apply to this kiosk')
})
