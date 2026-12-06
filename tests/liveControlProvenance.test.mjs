import test from 'node:test'
import assert from 'node:assert/strict'
import { liveConfiguration, liveNeedsSource, liveSourceIssues, stampLiveReview, liveSection } from '../src/utils/liveControl.js'

const config = rows => ({ schemaVersion: 1, cards: rows, banner: {} })
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })

// A label is our own copy; a sentence with a figure, a date or a claim about the world is not, and needs a source.
test('a label with a figure, a date or a claim needs a source; plain copy does not', () => {
  assert.equal(liveNeedsSource({ title: 'المواصلات' }), false)
  assert.equal(liveNeedsSource({ description: 'مواعيد القطارات والمواصلات' }), false)
  assert.equal(liveNeedsSource({ maintenance: 'الصيانة مستمرة لحد 8 مساءً' }), true)
  assert.equal(liveNeedsSource({ description: 'الخدمات الحكومية الرسمية' }), true)
  assert.equal(liveNeedsSource({ maintenanceEn: 'Back at 18:00' }), true)
})

test('a factual label without a source blocks publication, and a valid HTTPS source clears it', () => {
  const draft = config([{ id: 'transit', state: 'maintenance', maintenance: 'الصيانة لحد 6 مساءً' }])
  assert.deepEqual(liveSourceIssues(draft, null), ['transit'])
  const sourced = config([{ id: 'transit', state: 'maintenance', maintenance: 'الصيانة لحد 6 مساءً', source: 'https://enr.gov.eg/notice' }])
  assert.deepEqual(liveSourceIssues(sourced, null), [])
  const insecure = config([{ id: 'transit', state: 'maintenance', maintenance: 'الصيانة لحد 6 مساءً', source: 'http://enr.gov.eg/notice' }])
  assert.deepEqual(liveSourceIssues(insecure, null), ['transit'])
})

// An older config is not retroactively blocked: hundreds of published labels exist without provenance, and freezing
// publication until someone hunts sources for all of them would stop the panel working. Rewriting the sentence is
// what brings the requirement back.
test('a published label is grandfathered until its text changes', () => {
  const published = config([{ id: 'bills', description: 'فاتورة الكهرباء بتتحدث كل 3 شهور' }])
  assert.deepEqual(liveSourceIssues(published, published), [])
  const edited = config([{ id: 'bills', description: 'فاتورة الكهرباء بتتحدث كل 4 شهور' }])
  assert.deepEqual(liveSourceIssues(edited, published), ['bills'])
  const untouchedOtherField = config([{ id: 'bills', description: 'فاتورة الكهرباء بتتحدث كل 3 شهور', title: 'الفواتير' }])
  assert.deepEqual(liveSourceIssues(untouchedOtherField, published), [])
})

test('reviewer and review date come from the session and survive normalization only when they are real', () => {
  const stamped = stampLiveReview(config([{ id: 'services', title: 'الخدمات' }]), { email: 'reviewer@rafeeq.app' })
  assert.equal(stamped.reviewedAt, today())
  assert.equal(stamped.reviewedBy, 'reviewer@rafeeq.app')
  const kept = liveConfiguration(stamped)
  assert.equal(kept.reviewedAt, today())
  assert.equal(kept.reviewedBy, 'reviewer@rafeeq.app')
  assert.equal(liveConfiguration({ ...stamped, reviewedBy: 'not an email' }).reviewedBy, undefined)
  assert.equal(liveConfiguration({ ...stamped, reviewedAt: '2099-01-01' }).reviewedAt, undefined)
  assert.equal(liveConfiguration({ ...stamped, reviewedAt: '6/12/2026' }).reviewedAt, undefined)
})

test('a config published before this change still reads: no provenance keys, same cards, same labels', () => {
  const legacy = { schemaVersion: 1, cards: [{ id: 'transit', state: 'maintenance', maintenance: 'الصيانة لحد 6 مساءً' }, { id: 'vault', title: 'الخزنة' }], banner: { text: 'جديد' } }
  const read = liveConfiguration(legacy)
  assert.equal(read.cards.length, 2)
  assert.equal(read.cards[0].maintenance, 'الصيانة لحد 6 مساءً')
  assert.equal(Object.hasOwn(read, 'reviewedAt'), false)
  assert.equal(Object.hasOwn(read, 'reviewedBy'), false)
  assert.equal(liveSection(read, 'transit').message, 'الصيانة لحد 6 مساءً')
  assert.equal(liveSection(read, 'vault').title, 'الخزنة')
})

test('a source rides with the card only when it is a real HTTPS URL', () => {
  const read = liveConfiguration(config([
    { id: 'bills', description: 'كل 3 شهور', source: 'https://capmas.gov.eg/stat' },
    { id: 'goals', description: 'أهدافك', source: 'javascript:alert(1)' }
  ]))
  assert.equal(read.cards[0].source, 'https://capmas.gov.eg/stat')
  assert.equal(read.cards[1].source, undefined)
  assert.equal(Object.hasOwn(read.cards[1], 'source'), false)
})
