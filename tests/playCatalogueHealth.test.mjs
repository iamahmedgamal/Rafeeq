import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { OFFICE_CATS_BY_SERVICE } from '../src/utils/officeCats.js'

// The four medical guides left the catalogue with the health section, so the rule is no longer about a Play flavour:
// no row anywhere may be a medical, hospital, health-insurance or medical-exam record again.
// Patterns avoid صحيفة (newspaper/document) and صحة في «صحة شهادة» (validity of a certificate).
const HEALTH = /مستشف|التأمين الصحي|صحية|علاج|طبي|طبيب|أدوية|دواء|سموم|إسعاف|ولادة|health|hospital|medical|clinic/i

test('no health, hospital, UHIA, SMC, health-insurance or medical-exam row is in the catalogue', () => {
  const offenders = BUILTIN.filter(r => HEALTH.test(r.id + ' ' + r.name + ' ' + (r.source || '')))
  assert.deepEqual(offenders.map(r => r.id), [])
})

test('no service maps to a health, ambulance or insurance office list', () => {
  for (const [id, cat] of Object.entries(OFFICE_CATS_BY_SERVICE)) {
    assert.ok(!['health', 'ambulance', 'insurance'].includes(cat), id + ' -> ' + cat)
  }
})

test('the four medical records are gone from the catalogue', () => {
  for (const id of ['universal-health', 'poison-centers', 'state-treatment', 'marriage-health-cert']) {
    assert.equal(BUILTIN.find(r => r.id === id), undefined, id)
  }
})
