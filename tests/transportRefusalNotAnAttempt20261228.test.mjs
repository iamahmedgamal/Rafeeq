// 28 Dec 2026: Go Bus refused 57 of the first 113 pairs, twice, and each refusal consumed one of the day's three
// attempts. Two more and 2026-12-29 would have been accepted short at 45 of 99 origins and never read again - a day the
// source closed the door on, counted against us.
//
// main's ruling: «الرفض من المصدر مايستهلكش محاولة» - the counter charges our failures (a timeout, a crash, an answer
// nobody understands), not the source's answer. The refusal is recorded in the index by name so the next run can tell
// "Go Bus said no" from "nobody asked".
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const SCRIPT = new URL('../scripts/track-read-attempts.mjs', import.meta.url).pathname
const DAY = '2026-12-29'

const indexWith = (sources, attempts) => ({
  buses: { dates: [DAY], total: 414, sets: { [DAY]: { rows: 414, total: 414, complete: false, origins: [{ origin: 'نزهة' }] } } },
  meta: {
    busesBaseline: { origins: ['نزهة', 'دهب', 'نويبع'] },
    sets: { busesByDate: { [DAY]: { rows: 414, complete: false } } },
    sources: { [DAY]: sources },
    ...(attempts ? { readAttempts: { [DAY]: { attempts, lastAt: '2026-12-28T12:00:00.000Z', baselineSize: 3 } } } : {})
  }
})

const run = (doc) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'attempts-'))
  const file = path.join(dir, 'index.json')
  writeFileSync(file, JSON.stringify(doc, null, 1))
  execFileSync('node', [SCRIPT, '--file', file, '--day', DAY, '--write'], { encoding: 'utf8' })
  return JSON.parse(readFileSync(file, 'utf8')).meta.readAttempts[DAY]
}

test('a refusal does not consume an attempt, and it is recorded by name', () => {
  const refused = { gobus: { rows: 0, at: '2026-12-28T13:44:00.000Z', done: false, refused: { why: 'gobus: 57 من 113 زوج مرفوض (50%)', at: '2026-12-28T13:44:00.000Z' } } }
  const after = run(indexWith(refused, 1))
  assert.equal(after.attempts, 1, 'the count stays where it was')
  assert.equal(after.lastRefusal.operator, 'gobus')
  assert.match(after.lastRefusal.why, /57 من 113/)
})

test('our own failure still counts', () => {
  const plain = { superjet: { rows: 403, at: '2026-12-28T12:00:00.000Z', done: true } }
  const after = run(indexWith(plain, 1))
  assert.equal(after.attempts, 2, 'no refusal on the day: this attempt is ours')
  assert.equal(after.lastRefusal, undefined)
})

test('a day with no prior count starts at one when nothing refused', () => {
  const after = run(indexWith({}, null))
  assert.equal(after.attempts, 1)
})
