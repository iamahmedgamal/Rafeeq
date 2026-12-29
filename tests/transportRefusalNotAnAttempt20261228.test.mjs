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

// 29 Dec 2026 (main), which narrows the ruling above: «الرفض الكامل مايزودش العدّاد ... يوم فيه ٥٠٠ وفيه صفوف → العدّاد
// يزيد». So the counter is held back by a refusal that brought NOTHING back - the source said no and there is no read to
// judge - and it moves when the day still came back with rows, because then the source did answer something and the
// day's shape can still change. The refusal is recorded by name in both cases, which is what the rest of this file is
// about. (Flagged to main as a conflict with the 28 Dec ruling: a partial refusal now charges the day.)
test('a refusal that brought nothing back does not consume an attempt, and it is recorded by name', () => {
  const refused = { gobus: { rows: 0, at: '2026-12-28T13:44:00.000Z', done: false, refused: { why: 'gobus: 57 من 113 زوج مرفوض (50%)', at: '2026-12-28T13:44:00.000Z' } } }
  const empty = indexWith(refused, 1)
  empty.buses.sets[DAY].rows = 0
  empty.meta.sets.busesByDate[DAY].rows = 0
  const after = run(empty)
  assert.equal(after.attempts, 1, 'the count stays where it was: the source closed the door')
  assert.equal(after.blocked?.why ? true : false, true, 'and the day is blocked for the rest of the Cairo day')
  assert.equal(after.lastRefusal.operator, 'gobus')
  assert.match(after.lastRefusal.why, /57 من 113/)
})

test('a refusal that still brought rows is a read of the day, so it counts', () => {
  const refused = { gobus: { rows: 0, at: '2026-12-28T13:44:00.000Z', done: false, refused: { why: 'gobus: 57 من 113 زوج مرفوض (50%)', at: '2026-12-28T13:44:00.000Z' } } }
  const after = run(indexWith(refused, 1))
  assert.equal(after.attempts, 2, '414 rows came back: the source answered something')
  assert.equal(after.blocked, undefined)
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

// 29 Dec 2026 (main): the day's record carried 44 present, 103 baseline, missingCount 48 and 40 names. The list was cut
// to 40 and the count was not, and nothing said how many present origins the baseline does not know. One set produces
// all of them now, so the numbers cannot disagree with each other.
test('the count, the names and the present figure come from one set and cannot contradict each other', () => {
  const origins = Array.from({ length: 103 }, (_, i) => `origin-${i + 1}`)
  const presentOrigins = origins.slice(0, 55).map((origin) => ({ origin })).concat([{ origin: 'اسم جديد مش في الأساس' }])
  const doc = {
    buses: { dates: [DAY], total: 307, sets: { [DAY]: { rows: 307, complete: false, origins: presentOrigins } } },
    meta: { busesBaseline: { origins }, sets: { busesByDate: { [DAY]: { rows: 307, complete: false, origins: presentOrigins } } } },
  }
  const after = run(doc)
  assert.equal(after.missingCount, after.missing.length, 'the count IS the length of the list')
  assert.equal(after.missingCount, 48, 'and it is the baseline minus what came back')
  assert.equal(after.presentInBaseline + after.missingCount, after.baselineSize, 'present + missing = baseline, by construction')
  assert.equal(after.presentCount, 56, 'the present figure counts what the day holds, including a name the baseline does not know')
  assert.deepEqual(after.missing.slice(0, 2), ['origin-56', 'origin-57'], 'and the names are the ones actually missing')
})
