// A read the source refused whole is one failure, not an attempt: it does not move the counter, it marks the day
// blocked, and the clock stops dispatching that day for the rest of the Cairo day.
//
// 29 December 2026: five runs went at a source that answered HTTP 500 to every pair, and the counter climbed to 9
// against a cap of 3 - the cap was never the thing that stops a closed door, it is the thing that stops a short day.
// main: «الرفض الكامل مايزودش العدّاد، ويعلّم اليوم blocked، ويوقف أى dispatch لبقية اليوم» و«المحاولة اللى كلها ٥٠٠
// مش محاولة، هى فشل واحد». And the rows that did come back are kept: a partial refusal is a partial read, not a
// cancelled day.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { blockedFor, attemptsFor } from '../scripts/readAttempts.mjs'
import { cairoTomorrow } from '../scripts/transport-date.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const DAY = '2026-12-29'

const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

// One day in the index: `rows` for the set, and a refusal recorded on an operator exactly as transport-fetch.mjs
// writes it when a pass comes back Refused (rows 0, done false, refused {why, at}).
function fixture({ rows = 0, refused = true, attempts = 1 } = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'blocked-'))
  const index = {
    buses: { sets: { [DAY]: { rows, total: rows, complete: false, origins: [] } }, dates: [DAY], total: rows },
    trains: { sets: {}, dates: [], total: 0 },
    meta: {
      busesBaseline: { origins: ['القاهرة'] },
      sets: { busesByDate: { [DAY]: { rows, total: rows, complete: false, origins: [] } }, trainsByDate: {} },
      readAttempts: { [DAY]: { attempts, lastAt: new Date().toISOString(), baselineSize: 1, rows, complete: false } },
      sources: refused
        ? { [DAY]: { gobus: { rows: 0, at: new Date().toISOString(), done: false, refused: { why: 'every pair answered 500', at: new Date().toISOString() } } } }
        : { [DAY]: { gobus: { rows, at: new Date().toISOString(), done: true } } },
    },
  }
  const file = path.join(dir, 'transport-prices.index.json')
  writeFileSync(file, JSON.stringify(index, null, 1) + '\n', 'utf8')
  const stateFile = path.join(dir, 'read-state.json')
  return { dir, file, stateFile, index }
}

const track = ({ file, stateFile }, day = DAY) => spawnSync(
  process.execPath,
  ['scripts/track-read-attempts.mjs', '--day', day, '--file', file, '--state-file', stateFile, '--write'],
  { cwd: ROOT, encoding: 'utf8' },
)

test('a read that brought nothing and was refused everywhere does not move the counter, and blocks the day', () => {
  const box = fixture({ rows: 0, refused: true, attempts: 1 })
  const run = track(box)
  assert.equal(run.status, 0, run.stderr)
  const after = JSON.parse(readFileSync(box.file, 'utf8')).meta.readAttempts[DAY]
  assert.equal(after.attempts, 1, 'the refusal is not an attempt')
  assert.equal(after.blocked?.day, cairoToday(), 'the day is blocked on the Cairo day it was refused')
  assert.match(String(after.blocked?.why || ''), /refused/)

  const state = JSON.parse(readFileSync(box.stateFile, 'utf8'))
  assert.equal(state.days[DAY].blocked?.day, cairoToday(), 'the state file carries the block, because that is the copy that survives a refused gate')

  // The clock's own question, asked the way the clock asks it.
  assert.ok(blockedFor(DAY, { state, today: cairoToday() }), 'today the day is blocked')
  assert.equal(blockedFor(DAY, { state, today: cairoTomorrow() }), null, 'tomorrow the block has expired and the probe may run')
})

test('a refusal that still brought rows keeps the rows and counts as an attempt, and blocks nothing', () => {
  const box = fixture({ rows: 22, refused: true, attempts: 1 })
  const run = track(box)
  assert.equal(run.status, 0, run.stderr)
  const after = JSON.parse(readFileSync(box.file, 'utf8')).meta.readAttempts[DAY]
  assert.equal(after.attempts, 2, 'a partial read is an attempt: the source answered something')
  assert.equal(after.blocked, undefined, 'a partial read does not close the day')
  assert.equal(after.rows, 22, 'the rows that came back are kept')
})

test('a block with no day on it never expires, so it is ignored rather than obeyed', () => {
  const record = { attempts: 2, lastAt: new Date().toISOString(), blocked: { why: 'no day recorded' } }
  assert.equal(blockedFor(DAY, { state: { days: { [DAY]: record } }, today: cairoToday() }), null)
  assert.equal(attemptsFor(DAY, { state: { days: { [DAY]: record } } }), 2, 'the counter is still read the way it was')
})
