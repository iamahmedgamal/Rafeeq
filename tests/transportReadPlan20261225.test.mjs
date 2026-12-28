// 25 December 2026 (main): a day that came back short stayed short forever, because the read is always "tomorrow in
// Cairo" and nothing ever went back for it. 26 December was published at 538 rows over 66 origins and the next run
// would have read the 27th. These cases pin the recovery: short days are re-read, the number of them is bounded, the
// gate only fails on the day the run read, and the fallback reference is a real floor rather than a two-day window.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planReadDays, chooseDay, MAX_EXTRA_DAYS, READ_ATTEMPTS_MAX } from '../scripts/readPlan.mjs'
import { busCompletenessProblems } from '../scripts/busCompleteness.mjs'
import { BUS_ASSETS_FLOOR } from '../scripts/dayBaseline.mjs'

const day = origins => ({ total: origins * 6, origins: Array.from({ length: origins }, (_, i) => ({ operator: 'op', origin: `o${i}`, rows: 6 })) })
const index = (sets, baseline) => ({ meta: baseline ? { busesBaseline: baseline } : {}, buses: { sets } })

test('a day short of the baseline assets is added to the read plan', () => {
  const idx = index({ '2026-12-25': day(100), '2026-12-26': day(66) }, { rows: 1424, assets: 100, day: '2026-12-24' })
  assert.deepEqual(planReadDays({ tomorrow: '2026-12-27', index: idx }), ['2026-12-27', '2026-12-26'])
})

test('a full day is not re-read, and the extras are capped at two, newest first', () => {
  const idx = index({
    '2026-12-25': day(100),
    '2026-12-26': day(66),
    '2026-12-24': day(70),
    '2026-12-23': day(60),
  }, { rows: 1424, assets: 100, day: '2026-12-22' })
  const planned = planReadDays({ tomorrow: '2026-12-27', index: idx })
  assert.equal(planned.length, 1 + MAX_EXTRA_DAYS)
  assert.deepEqual(planned, ['2026-12-27', '2026-12-26', '2026-12-24'], 'the newest short days first, the full one skipped')
})

test('with no stored baseline the floor is the station network (123), not the widest day in a two-day window', () => {
  assert.equal(BUS_ASSETS_FLOOR, 123)
  const idx = index({ '2026-12-25': day(89), '2026-12-26': day(66) })
  // 89 was the widest day in the window, and it is still short: the plan re-reads both.
  assert.deepEqual(planReadDays({ tomorrow: '2026-12-27', index: idx }), ['2026-12-27', '2026-12-26', '2026-12-25'])
})

test('the gate fails on the day this run read and warns about an older short day', () => {
  const sets = { '2026-12-26': { ...day(66), complete: false }, '2026-12-25': { ...day(89), complete: false } }
  const baseline = { rows: 1424, assets: 100, day: '2026-12-24' }
  const asReadDay = busCompletenessProblems(sets, { require: true, baseline, requireDay: '2026-12-26' })
  assert.equal(asReadDay.length, 2)
  const readDayLine = asReadDay.find(line => line.includes('2026-12-26'))
  const oldDayLine = asReadDay.find(line => line.includes('2026-12-25'))
  assert.ok(!readDayLine.startsWith('WARNING '), 'the day the run read must fail')
  assert.ok(oldDayLine.startsWith('WARNING '), 'an older short day is a warning even when a newer one fails')
  const asOldDay = busCompletenessProblems(sets, { require: true, baseline, requireDay: '2026-12-27' })
  assert.ok(asOldDay.every(line => line.startsWith('WARNING ')), 'a day this run did not read must not fail it')
})

// 28 Dec 2026 (main): «٢٩ كامل أهم من ٣٠ في يومه». The read is always tomorrow, so 2026-12-29 sat at 50 of 103 origins
// while the next dispatch would have read 30 first and reached 29 only as an extra day, if at all. An unnamed day is
// now chosen from the checkpoint instead: the newest day older than tomorrow that is not complete, whose read started,
// and that still has attempts left. A named day always wins.
const short = (origins, extra = {}) => ({ ...day(origins), complete: false, readStartedAt: '2026-12-28T12:57:00.055Z', ...extra })

test('a short day older than tomorrow is read before tomorrow', () => {
  const idx = index({ '2026-12-28': { ...day(103), complete: true }, '2026-12-29': short(50) }, { rows: 996, assets: 103, day: '2026-12-28' })
  assert.equal(chooseDay({ tomorrow: '2026-12-30', index: idx }), '2026-12-29')
})

test('a complete day is not chosen, and an older backlog is left to the read plan extras', () => {
  const idx = index({ '2026-12-28': { ...day(103), complete: true }, '2026-12-27': short(70), '2026-12-29': short(50) })
  assert.equal(chooseDay({ tomorrow: '2026-12-30', index: idx }), '2026-12-29', 'the day just before tomorrow')
  const onlyOld = index({ '2026-12-28': { ...day(103), complete: true }, '2026-12-27': short(70) })
  assert.equal(chooseDay({ tomorrow: '2026-12-30', index: onlyOld }), '2026-12-30',
    'a two-day-old short day is a backlog: reading it would leave tomorrow unread')
  assert.deepEqual(planReadDays({ tomorrow: '2026-12-30', index: onlyOld }).includes('2026-12-27'), true, 'and the extras still go back for it')
  const whole = index({ '2026-12-29': { ...day(103), complete: true } })
  assert.equal(chooseDay({ tomorrow: '2026-12-30', index: whole }), '2026-12-30', 'nothing short means tomorrow')
})

test('a day that has spent its attempts is accepted short and stops holding the clock', () => {
  const idx = index({ '2026-12-29': short(50) })
  idx.meta.readAttempts = { '2026-12-29': { attempts: READ_ATTEMPTS_MAX } }
  assert.equal(chooseDay({ tomorrow: '2026-12-30', index: idx }), '2026-12-30')
  idx.meta.readAttempts['2026-12-29'].attempts = READ_ATTEMPTS_MAX - 1
  assert.equal(chooseDay({ tomorrow: '2026-12-30', index: idx }), '2026-12-29', 'the last attempt is still worth spending')
})

test('a set whose read never started is not chosen: there is nothing to resume from', () => {
  const idx = index({ '2026-12-29': { ...day(50), complete: false } })
  assert.equal(chooseDay({ tomorrow: '2026-12-30', index: idx }), '2026-12-30')
})

test('a named day wins, and the choice is made before the resume step reads it', () => {
  const workflow = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const at = workflow.indexOf('- name: Which day this run is for')
  const step = workflow.slice(at, workflow.indexOf('- name: Resume from the last checkpoint', at))
  assert.match(step, /let travel = asked/, 'the date input is the first answer')
  assert.match(step, /if \(!travel\) \{/, 'the checkpoint only decides when nothing was named')
  assert.match(step, /chooseDay\(\{ tomorrow, index \}\)/, 'and it is the same rule the plan uses')
  assert.match(step, /origin\/transport-data:public\/data\/transport-prices\.index\.json/, 'read from the checkpoint branch')
  assert.ok(at < workflow.indexOf('- name: Resume from the last checkpoint'), 'chosen before the resume step looks it up')
})

test('the attempt cap the read plan uses is the one the counter keeps', () => {
  // Not imported from scripts/track-read-attempts.mjs: loading that file counts an attempt, so the number is copied
  // there and pinned here.
  const counter = readFileSync(new URL('../scripts/track-read-attempts.mjs', import.meta.url), 'utf8')
  assert.match(counter, new RegExp(`export const MAX_ATTEMPTS = ${READ_ATTEMPTS_MAX}\\b`))
})

test('a day that reached the baseline is not re-read just because its set is flagged incomplete', () => {
  // 2026-12-28 carries complete: false and all 103 origins. Choosing by that flag would send a run back to a day the
  // site already serves in full, which is how a repair loop starts.
  const idx = index({ '2026-12-28': { ...day(103), complete: false, readStartedAt: '2026-12-27T12:00:00.000Z' } }, { rows: 996, assets: 103, day: '2026-12-27' })
  assert.equal(chooseDay({ tomorrow: '2026-12-29', index: idx }), '2026-12-29')
})
