import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { serviceVisible } from '../src/utils/playContent.js'
import { OFFICE_CATS_BY_SERVICE } from '../src/utils/officeCats.js'

// Play flavour must not surface any medical, hospital, health-insurance or medical-exam record.
// Patterns avoid صحيفة (newspaper/document) and صحة في «صحة شهادة» (validity of a certificate).
const HEALTH = /مستشف|التأمين الصحي|صحية|علاج|طبي|طبيب|أدوية|دواء|سموم|إسعاف|ولادة|health|hospital|medical|clinic/i

test('no health, hospital, UHIA, SMC, health-insurance or medical-exam row is visible in the Play catalogue', () => {
  const visible = BUILTIN.filter(r => serviceVisible(r, false))
  const offenders = visible.filter(r => HEALTH.test(r.id + ' ' + r.name + ' ' + (r.source || '')))
  assert.deepEqual(offenders.map(r => r.id), [])
})

test('no Play-visible service page maps to a health, ambulance or insurance office list', () => {
  const visible = new Set(BUILTIN.filter(r => serviceVisible(r, false)).map(r => r.id))
  for (const [id, cat] of Object.entries(OFFICE_CATS_BY_SERVICE)) {
    if (!visible.has(id)) continue
    assert.ok(!['health', 'ambulance', 'insurance'].includes(cat), id + ' -> ' + cat)
  }
})

test('known health records stay hidden in the Play catalogue', () => {
  for (const id of ['universal-health', 'poison-centers', 'state-treatment', 'marriage-health-cert']) {
    const row = BUILTIN.find(r => r.id === id)
    assert.ok(row && !serviceVisible(row, false), id)
  }
})
