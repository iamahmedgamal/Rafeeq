import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CPA_COMPLAINT_URL, CPA_HOTLINE, rightsChecklist, changeReportCode, takeChangeReportSlot, CHANGE_REPORT_DAILY_MAX } from '../src/utils/productRights.js'

test('rights checklist is static, https CPA link, hotline only', () => {
  assert.match(CPA_COMPLAINT_URL, /^https:\/\/cpa\.gov\.eg\//)
  assert.equal(rightsChecklist().length, 4)
  assert.equal(rightsChecklist(true).length, 4)
  assert.ok(rightsChecklist().join(' ').includes(CPA_HOTLINE))
  assert.ok(!/[٠-٩]/.test(rightsChecklist().join('')))
})
test('change report sends only a valid barcode', () => {
  assert.equal(changeReportCode({ gtin: '6221155000012' }), '6221155000012')
  assert.equal(changeReportCode({ gtin: 'abc' }), '')
  assert.equal(changeReportCode(null), '')
})
test('product sheet wires report and rights section; trips summary exists', () => {
  const sheet = readFileSync(new URL('../src/components/ProductSheet.jsx', import.meta.url), 'utf8')
  assert.match(sheet, /product-changed-report/)
  assert.match(sheet, /consumer-rights/)
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.match(app, /aria-label="قبل ما تنزل"/)
})
test('change reports are capped per device per day', () => {
  const mem = {}; const st = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v } }
  const now = Date.UTC(2026, 10, 28, 9)
  for (let i = 0; i < CHANGE_REPORT_DAILY_MAX; i++) assert.equal(takeChangeReportSlot(st, now), true)
  assert.equal(takeChangeReportSlot(st, now), false)
  assert.equal(takeChangeReportSlot(st, now + 86400000), true)
})

test('metro note carries the winter timetable and concession fares', async () => {
  const { TRANSIT_SOURCES } = await import('../src/data/transit.js')
  const note = TRANSIT_SOURCES.metro.note
  assert.match(note, /05:15/)
  assert.match(note, /23:40/)
  assert.match(note, /00:05/)
  assert.match(note, /5\/6\/8\/10/)
  assert.ok(!/05:00-24:00/.test(note))
  assert.match(note, /2\.45/)
  assert.ok(!/6 خارجها/.test(note))
})
