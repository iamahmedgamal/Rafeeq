// The pipeline's state file: the record that survives a refused publish.
//
// 29 Dec 2026, the automation agent's finding: `readAttempts` and `missedDays` were written into the index, and the
// index only reaches main when the gate passes - so on the one path the counter exists for (the gate refusing) the
// counter never reached the clock. It read zero every time, the cap never fired, and the queue retried forever. That
// is the deadlock the counter was written to prevent, re-created by where it was stored.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readState, writeState, STATE_PATH } from '../scripts/transportStateFile.mjs'
import { attemptsFor } from '../scripts/readAttempts.mjs'

const dir = mkdtempSync(join(tmpdir(), 'state-'))
const file = join(dir, 'state.json')

test('a missing file is an empty state, never a reason to stop', () => {
  const state = readState(join(dir, 'nope.json'))
  assert.deepEqual(state.days, {})
  assert.deepEqual(state.missedDays, [])
  assert.equal(state.schemaVersion, 1)
})

test('writing keeps the shape and stamps the time', () => {
  writeState({ days: { '2026-12-29': { attempts: 2, lastAt: new Date().toISOString() } }, missedDays: ['2026-12-27'] }, file)
  const back = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(back.schemaVersion, 1)
  assert.ok(back.updatedAt)
  assert.equal(back.days['2026-12-29'].attempts, 2)
  assert.deepEqual(back.missedDays, ['2026-12-27'])
})

test('the state file is a source the attempt counter reads, and the later record still wins', () => {
  const now = Date.parse('2026-12-29T06:00:00Z')
  const state = { days: { '2026-12-29': { attempts: 3, lastAt: '2026-12-29T05:30:00.000Z' } } }
  assert.equal(attemptsFor('2026-12-29', { state, now }), 3)
  const older = { days: { '2026-12-29': { attempts: 1, lastAt: '2026-12-29T01:00:00.000Z' } } }
  const published = { meta: { readAttempts: { '2026-12-29': { attempts: 2, lastAt: '2026-12-29T05:00:00.000Z' } } } }
  assert.equal(attemptsFor('2026-12-29', { state: older, published, now }), 2, 'the later record is the published one')
})

test('an expired streak in the state file opens the door again', () => {
  const now = Date.parse('2026-12-29T20:00:00Z')
  const state = { days: { '2026-12-29': { attempts: 3, lastAt: '2026-12-29T05:00:00.000Z' } } }
  assert.equal(attemptsFor('2026-12-29', { state, now }), 0)
})

test('the workflows carry the file: the clock reads it, the daily commits it on both paths', () => {
  const clock = readFileSync(new URL('../.github/workflows/transport-clock.yml', import.meta.url), 'utf8')
  const daily = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  assert.match(clock, /transport-read-state\.json/)
  assert.match(clock, /state: readState/)
  assert.match(daily, /paths="public\/data\/transport-prices\.index\.json public\/data\/transportPrices public\/data\/transport-read-state\.json"/, 'the refused path commits it too')
  assert.equal(STATE_PATH, 'public/data/transport-read-state.json')
})

test('the index carries dataThrough and todayCairo so a surface needs no clock of its own', () => {
  const src = readFileSync(new URL('../scripts/mark-missed-days.mjs', import.meta.url), 'utf8')
  assert.match(src, /meta\.dataThrough = served\[served\.length - 1\]/)
  assert.match(src, /meta\.todayCairo = today/)
})
