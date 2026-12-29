// A day the source will not answer for again is written down, and the record survives the pipeline.
//
// 29 Dec 2026, measured: the same Go Bus pair answered `[]` for 28/12, 6,774 bytes for 29/12 and 24,038 for 30/12. A
// passed day is gone, not late. main: «اكتب فى ميتاداتا اليوم إن الـ٢٣ مش قابلة للاسترجاع ... وحُطّ السبب فى الفهرس نفسه
// عشان محدش يجرى وراها تانى».
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { refreshIndexNotes, prunePastDays } from '../scripts/transport-fetch.mjs'

const script = new URL('../scripts/mark-unreadable-day.mjs', import.meta.url).pathname

const fixture = () => {
  const dir = mkdtempSync(join(tmpdir(), 'unreadable-'))
  const file = join(dir, 'transport-prices.index.json')
  writeFileSync(file, JSON.stringify({
    buses: { sets: { '2026-12-27': { total: 615, complete: false, origins: [] } }, dates: ['2026-12-27'], total: 615 },
    trains: { sets: {}, dates: [], total: 0 },
    meta: { sets: { busesByDate: { '2026-12-27': { rows: 615, complete: false } }, trainsByDate: {} } },
  }, null, 1) + '\n')
  return file
}

test('the record is written once, with the count and the reason', () => {
  const file = fixture()
  execFileSync(process.execPath, [script, '--file', file, '--day', '2026-12-27', '--missing', '23', '--write'], { encoding: 'utf8' })
  const index = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(index.meta.unreadableDays['2026-12-27'].missing, 23)
  assert.match(index.meta.unreadableDays['2026-12-27'].why, /empty list for a travel date that has passed/)
  // A second run keeps the first measurement instead of rewriting the record.
  execFileSync(process.execPath, [script, '--file', file, '--day', '2026-12-27', '--missing', '40', '--write'], { encoding: 'utf8' })
  const again = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(again.meta.unreadableDays['2026-12-27'].missing, 23, 'the first count is the record')
  assert.ok(again.meta.unreadableDays['2026-12-27'].seenAgainAt, 'and a later run says it saw it again')
})

test('the note survives the notes refresh and the prune', () => {
  const file = fixture()
  execFileSync(process.execPath, [script, '--file', file, '--day', '2026-12-27', '--missing', '23', '--write'], { encoding: 'utf8' })
  const index = JSON.parse(readFileSync(file, 'utf8'))
  refreshIndexNotes(index, '2026-12-29')
  prunePastDays(index, '2026-12-29', { publishedDays: new Set() })
  assert.equal(index.meta.unreadableDays?.['2026-12-27']?.missing, 23, 'the pipeline must not drop a fact about the source')
})
