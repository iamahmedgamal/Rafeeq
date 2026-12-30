// Every refusal keeps its reason.
//
// 29 Dec 2026, main: twelve of twenty pairs refused for 2026-12-29 and sixteen of twenty for 2026-12-30, while 28 was
// read to ninety of ninety. "Refused" without a status is a number nobody can act on: 429 is pace, 403 is headers, an
// HTML page is a captcha, and a 200 with an empty timetable is the origin rather than the door. So each attempt keeps
// its status, the first two hundred characters of the answer, and the gap since the request before it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getJson } from '../scripts/transport-fetch.mjs'

const realFetch = globalThis.fetch
const stub = (status, body) => {
  globalThis.fetch = async () => ({ ok: status >= 200 && status < 300, status, text: async () => body, json: async () => ({}) })
}

test('a refusal keeps the first two hundred characters of what came back', async () => {
  stub(429, "Too many requests. " + "x".repeat(500))
  try {
    const r = await getJson('https://example.test/x', null, { attempts: 1 })
    assert.equal(r.ok, false)
    assert.equal(r.status, 429)
    assert.equal(r.text.length, 200)
    assert.match(r.text, /Too many requests/)
  } finally { globalThis.fetch = realFetch }
})

test('a 403 keeps its page so a captcha can be told from a header problem', async () => {
  stub(403, '<html><title>Just a moment...</title></html>')
  try {
    const r = await getJson('https://example.test/x', null, { attempts: 1 })
    assert.equal(r.status, 403)
    assert.match(r.text, /Just a moment/)
  } finally { globalThis.fetch = realFetch }
})

test('the pass counts refusals by status and keeps the first few in full', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(src, /const byStatus = \{\}/)
  assert.match(src, /byStatus\[key\] = \(byStatus\[key\] \|\| 0\) \+ 1/)
  assert.match(src, /refusalSamples\.push\(\{ from: a\.nameAr, to: b\.nameAr, status: r\.status \|\| 0, body: r\.text \|\| r\.error \|\| "", gapMs: r\.gapMs \}\)/)
  assert.match(src, /pairs: \{ asked: pairsAsked, refused: refusedSoFar, breaker: breakerTripped, probe: false, byStatus, refusals: refusalSamples, stoppedByClock \}/)
})

test('the gap since the previous request is recorded, not estimated', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(src, /const gapMs = lastRequestAt \? Date\.now\(\) - lastRequestAt : null/)
})
