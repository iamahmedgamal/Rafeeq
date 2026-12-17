// The automation cards say when a job last ran and what it processed. A clock time with no day reads as today, and a
// dash in a value slot reads as zero, so both now name their state.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arDateTime } from '../src/utils/dateFormat.js'

const panel = fs.readFileSync(new URL('../src/AdminAutomation.jsx', import.meta.url), 'utf8')

test('the last-run line carries the day, not only the clock time', () => {
  assert.ok(panel.includes('const lastRun=formatRunDate(st.lastRunAt,lang)'), 'the card formats the run through the dated helper')
  assert.ok(!panel.includes('new Date(st.lastRunAt).toLocaleTimeString'), 'a bare clock time reads as today')
  assert.match(arDateTime(new Date('2026-12-05T18:12:00Z')), /^\d{1,2} [\u0600-\u06FF]+ \d{4}/, 'the helper that formats it prints a date in words')
})

test('a missing duration or count says so instead of printing a dash', () => {
  assert.ok(!panel.includes("st.lastDurationMs ?? '—'"))
  assert.ok(!panel.includes("st.lastProcessed ?? '—'"))
  assert.ok(!panel.includes("r.processedCount ?? '—'"))
  assert.ok(!panel.includes("r.durationMs ?? '—'"))
  assert.ok(panel.includes('المدة مش مسجّلة'))
  assert.ok(panel.includes('عدد السجلات مش مسجّل'))
})

test('the school sync counts are guarded and named when absent', () => {
  assert.ok(panel.includes('أعداد المطابقة مش مسجّلة في التقرير.'))
  assert.ok(panel.includes('Number.isFinite(lastReport.summary?.[key])'), 'a report without those counts must not render blanks')
})
