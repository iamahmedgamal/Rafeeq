import test from 'node:test'
import assert from 'node:assert/strict'
import { addMonthsClamped, nextVaccineStage } from '../src/utils/familyDates.js'

test('addMonthsClamped never overflows into the next month', () => {
  const d = addMonthsClamped(new Date(2026, 0, 31), 1)
  assert.equal(d.getMonth(), 1); assert.equal(d.getDate(), 28)
  assert.equal(addMonthsClamped(new Date(2024, 0, 31), 1).getDate(), 29)
  assert.equal(addMonthsClamped(new Date(2026, 2, 31), 12).getDate(), 31)
  assert.equal(addMonthsClamped(new Date(2026, 7, 31), 6).getMonth(), 1)
})

test('next vaccine stage: upcoming first, missed shown as overdue and never as today or hidden', () => {
  const stages = [{ months: 2, label: 'a' }, { months: 4, label: 'b' }, { months: 6, label: 'c' }]
  const born = new Date(2026, 0, 1)
  const now = new Date(2026, 4, 20).getTime() // a and b are long past, c is upcoming
  const up = nextVaccineStage(stages, born, () => true, now)
  assert.equal(up.stage.label, 'c'); assert.equal(up.overdue, false); assert.ok(up.days > 0); assert.ok(up.missed > 0)
  const late = nextVaccineStage(stages.slice(0, 2), born, () => true, now)
  assert.equal(late.overdue, true); assert.equal(late.stage.label, 'b'); assert.ok(late.days > 10)
  assert.equal(nextVaccineStage(stages, born, () => false, now), null)
  assert.equal(nextVaccineStage(stages, '', () => true, now), null)
})
