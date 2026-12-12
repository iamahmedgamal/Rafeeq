// The dashboard's assistant numbers are read as "how the product is doing now", so every one of them has to name its
// window and survive a few very slow answers.
//
// On 12 Dec 2026 the overview card printed 17,127ms as the assistant's latency: it averaged the last fifty usage rows,
// whatever their date, and those rows reached back to 18 Nov and carried 105s and 259s answers from a model that has
// since changed. The card now reads the same seven-day server summary the assistant tab reads, and the figure it leads
// with is the median, with the share above nine seconds beside it.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { summarizeAiUsage, AI_SLOW_MS } from '../src/admin/metricDefinitions.js'
import { summarizeAiWindow, validAiUsageSummary } from '../src/admin/aiUsageMetrics.js'

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('the median ignores the outliers the average follows', () => {
  const rows = [100, 120, 900, 30000, 259000].map(latencyMs => ({ latencyMs, ok: true, fallbackUsed: false }))
  const summary = summarizeAiUsage(rows)
  assert.equal(summary.medianMs, 900)
  assert.ok(summary.avgMs > 50000, 'the average is dragged by the two outliers')
  assert.equal(summary.slow, 2, 'both outliers are over the nine-second line')
  assert.equal(summary.latencySamples, 5)
  assert.equal(AI_SLOW_MS, 9000)
})

test('an even number of samples takes the middle two, and no samples means no median', () => {
  assert.equal(summarizeAiUsage([{ latencyMs: 100 }, { latencyMs: 300 }]).medianMs, 200)
  assert.equal(summarizeAiUsage([]).medianMs, null)
  assert.equal(summarizeAiUsage([{ latencyMs: 'fast' }]).medianMs, null)
})

test('the seven-day window carries the median and the slow share, and drops what is outside it', () => {
  const now = Date.parse('2026-12-12T00:00:00Z')
  const day = 24 * 3600e3
  const rows = [
    { ts: new Date(now - day).toISOString(), latencyMs: 1000, ok: true, fallbackUsed: false },
    { ts: new Date(now - day).toISOString(), latencyMs: 2000, ok: true, fallbackUsed: false },
    { ts: new Date(now - 20 * day).toISOString(), latencyMs: 259000, ok: true, fallbackUsed: false }
  ]
  const summary = summarizeAiWindow(rows, now)
  assert.equal(summary.total, 2, 'the 20-day-old row is outside the window')
  assert.equal(summary.medianMs, 1500)
  assert.equal(summary.slow, 0)
  assert.equal(summary.windowDays, 7)
})

test('a summary with a broken median or an impossible slow share is refused rather than printed', () => {
  // The validator is for the server's answer, which carries sampleLimit; a browser-computed summary does not.
  const good = { ...summarizeAiWindow([{ ts: new Date().toISOString(), latencyMs: 1200, ok: true, fallbackUsed: false }], Date.now()), sampleLimit: 500, partial: false }
  assert.equal(validAiUsageSummary(good), true)
  assert.equal(validAiUsageSummary({ ...good, medianMs: null }), false)
  assert.equal(validAiUsageSummary({ ...good, slow: good.latencySamples + 1 }), false)
  assert.equal(validAiUsageSummary({ ...good, medianMs: -5 }), false)
})

test('the overview card reads the seven-day server summary and never an average from a sample', () => {
  const card = source('src/admin/AdminOverview.jsx')
  assert.ok(card.includes('المساعد الذكي · آخر 7 أيام'), 'the card names its window')
  const line = card.split('\n').find(row => row.includes('المساعد الذكي · آخر 7 أيام'))
  assert.ok(line.includes('aiWindow'), 'the value comes from the server window')
  assert.ok(line.includes('medianMs'), 'the figure is the median')
  assert.ok(!line.includes('avgMs'), 'the average is not what the card prints')
  assert.ok(!line.includes('آخر عينة مقروءة'), 'the sample label is gone')
  const admin = source('src/Admin.jsx')
  assert.ok(admin.includes("action:'admin_ai_stats'"), 'the overview asks the server for the same summary the tab reads')
  assert.ok(admin.includes('validAiUsageSummary(result)'), 'an invalid summary is dropped, not printed')
})
