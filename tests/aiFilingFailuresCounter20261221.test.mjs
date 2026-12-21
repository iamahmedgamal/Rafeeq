// The number on screen, from the rows that are actually loaded (owner, 21 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { filingFailures, FILING_FAILURE_REASON, FILING_WINDOW_MS } from '../src/admin/aiFilingFailures.js'

const now = Date.parse('2026-12-21T18:00:00.000Z')
const row = (ts, reason = FILING_FAILURE_REASON) => ({ ts, reason, ok: false })

test('only the filing failures inside the window are counted', () => {
  const logs = [
    row('2026-12-21T17:00:00.000Z'),
    row('2026-12-21T12:00:00.000Z'),
    row('2026-12-20T10:00:00.000Z'),
    row('2026-12-21T17:30:00.000Z', 'api_error'),
    { ts: '2026-12-21T17:45:00.000Z', ok: true },
    row('not-a-date')
  ]
  const out = filingFailures(logs, now)
  assert.equal(out.count, 2)
  assert.equal(out.lastAt, '2026-12-21T17:00:00.000Z', 'the newest counted failure is the one shown')
  assert.equal(out.windowMs, FILING_WINDOW_MS)
})

test('nothing loaded is unread, not zero', () => {
  assert.equal(filingFailures(null, now).count, null)
  assert.equal(filingFailures(undefined, now).count, null)
  assert.equal(filingFailures([], now).count, 0, 'an empty page that did load is a real zero')
})

test('zero failures is zero, whatever else is in the log', () => {
  assert.equal(filingFailures([row('2026-12-21T17:00:00.000Z', 'fallback:api_error')], now).count, 0)
})
