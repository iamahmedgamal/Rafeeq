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

import fs from 'node:fs'
test('Ask Rafeeq floating button shows on every tab including home and sits on the physical right', () => {
  const src = fs.readFileSync('src/components/AiAssistant.jsx', 'utf8')
  const line = src.split('\n').find(l => l.includes('assistant-floating-entry'))
  assert.ok(line && !line.includes("tab!=='home'"))
  const cls = src.split('\n').find(l => l.includes('rf-ai-entry'))
  assert.ok(cls.includes(' right-3 ') && !cls.includes(' end-3 '))
})

test('an upcoming stage does not hide an older overdue stage', async () => {
  const { nextVaccineStage } = await import('../src/utils/familyDates.js')
  const now = new Date(2026, 11, 2).getTime()
  const r = nextVaccineStage([{ months: 2, label: 'شهرين' }, { months: 12, label: '12 شهر' }], new Date(2026, 0, 1), () => true, now)
  assert.equal(r.overdue, false)
  assert.equal(r.missedStage.label, 'شهرين')
  assert.ok(r.missed > 0)
})
