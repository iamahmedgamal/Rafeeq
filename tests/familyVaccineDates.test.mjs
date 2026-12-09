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
// Ahmed, 9 Dec: «البالونة العايمة تتشال… الـR اللي في الهيدر هو نفسه يبقى زرار المساعد - 44×44، بحلقة ومظهر
// مميز عن لوجو ساكت، وaria-label «اسأل رفيق»». The coverage stays the same, the entry moved: every tab still has
// a named assistant entry, it is 44x44, and the balloon that used to cover the cards is gone.
test('Ask Rafeeq has a 44px named entry in the app bar on every tab, and no floating balloon', () => {
  const ai = fs.readFileSync('src/components/AiAssistant.jsx', 'utf8')
  assert.ok(!ai.includes('assistant-floating-entry'), 'the floating balloon is back')
  assert.ok(!ai.includes('rf-ai-entry'), 'the floating balloon styles are back')
  const at = ai.indexOf('data-testid="assistant-header-entry"')
  assert.ok(at > 0, 'the app bar entry is not rendered by the assistant')
  const entry = ai.slice(Math.max(0, at - 320), at + 200)
  assert.match(entry, /aria-label=\{tx\('ai-ask'\)\}/)
  assert.match(entry, /h-11 w-11/)
  // 9 Dec: the ring is on the 36dp disc inside the 44dp button now, not on the button itself.
  assert.match(entry, /h-9 w-9/)
  assert.match(entry, /ring-\[1\.5px\] ring-brand\/20/)
  assert.ok(!entry.includes("tab!=='home'"), 'the entry is withheld on home')
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  assert.equal((app.match(/<AskEntry onOpen=\{\(\)=>openPortal\('ask'\)\}/g) || []).length, 2, 'the home bar and the sub-screen bar both need the entry')
})

test('an upcoming stage does not hide an older overdue stage', async () => {
  const { nextVaccineStage } = await import('../src/utils/familyDates.js')
  const now = new Date(2026, 11, 2).getTime()
  const r = nextVaccineStage([{ months: 2, label: 'شهرين' }, { months: 12, label: '12 شهر' }], new Date(2026, 0, 1), () => true, now)
  assert.equal(r.overdue, false)
  assert.equal(r.missedStage.label, 'شهرين')
  assert.ok(r.missed > 0)
})
