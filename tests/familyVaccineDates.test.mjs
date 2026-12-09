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
// Ahmed, 9 Dec (17:11 video): the assistant's entry is a pulsing mark at the bottom of the screen now, and the app
// bar carries the logo again. The coverage stays the same: every tab still has one named way into the assistant.
test('Ask Rafeeq has one named, pulsing entry at the bottom on every tab but its own', () => {
  const ai = fs.readFileSync('src/components/AiAssistant.jsx', 'utf8')
  assert.ok(!ai.includes('assistant-floating-entry'), 'the floating balloon is back')
  assert.ok(!ai.includes('assistant-header-entry'), 'the app bar entry is back')
  const at = ai.indexOf('data-testid="assistant-bottom-entry"')
  assert.ok(at > 0, 'the bottom entry is not rendered by the assistant')
  const entry = ai.slice(Math.max(0, at - 320), at + 300)
  assert.match(entry, /aria-label=\{tx\('ai-ask'\)\}/)
  assert.match(entry, /rf-ask-entry-btn/)
  assert.ok(!entry.includes("tab!=='home'"), 'the entry is withheld on home')
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  // 10 Dec (shell): one entry still, drawn inline inside the shelf the scroller ends above.
  assert.equal((app.match(/<AskEntry inline onOpen=\{\(\)=>openPortal\('ask'\)\}\/>/g) || []).length, 1, 'one entry, in the shelf the scroller ends above')
  // Ahmed, 9 Dec: the mark's bottom padding follows the mark, so the render condition moved behind askEntryShown.
  // The intent is unchanged: the entry is not drawn over the assistant, nor over a keyboard.
  assert.match(app, /const askEntryShown=liveSection\(live,'ask'\)\.state==='active'&&tab!=='ask'/, 'the entry is not withheld from the assistant tab')
  assert.match(app, /\{askEntryShown&&!keyboardOpen/, 'the entry is not drawn over the assistant or a keyboard')
})

test('an upcoming stage does not hide an older overdue stage', async () => {
  const { nextVaccineStage } = await import('../src/utils/familyDates.js')
  const now = new Date(2026, 11, 2).getTime()
  const r = nextVaccineStage([{ months: 2, label: 'شهرين' }, { months: 12, label: '12 شهر' }], new Date(2026, 0, 1), () => true, now)
  assert.equal(r.overdue, false)
  assert.equal(r.missedStage.label, 'شهرين')
  assert.ok(r.missed > 0)
})
