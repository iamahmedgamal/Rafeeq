// A day must not hold rows from two different read dates.
//
// 29 Dec 2026: the resume restored the checkpoint, which carried Super Jet and High Jet rows read on the 28th, and the
// run then read Go Bus and Blue Bus on the 29th. The set said `fetchedAt 2026-12-29` and its oldest source answered on
// the 28th, so the gate refused it - and a day published that way would show yesterday's trips as today's.
// Main's rule: the rows whose source was read on another day are dropped and asked again.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dropOtherDaySources, sourcesAlreadyRead } from '../scripts/transport-fetch.mjs'

const DAY = '2026-12-29'
const TODAY = '2026-12-29'

function tree({ superjetAt = '2026-12-28T17:47:20.649Z', gobusAt = '2026-12-29T02:52:17.322Z' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dropday-'))
  const busDir = join(dir, 'transportPrices', 'bus')
  mkdirSync(busDir, { recursive: true })
  writeFileSync(join(busDir, 'bus-1229-super-jet-01.json'), JSON.stringify({ rows: [1, 2, 3] }))
  writeFileSync(join(busDir, 'bus-1229-go-bus-01.json'), JSON.stringify({ rows: [1] }))
  const index = {
    meta: { sources: { [DAY]: {
      superjet: { done: true, at: superjetAt, rows: 3 },
      gobus: { done: true, at: gobusAt, rows: 1 },
    } } },
    buses: { sets: { [DAY]: { rows: 4, total: 4, origins: [
      { operator: 'Super Jet (Arab Union for Land Transport)', file: 'bus-1229-super-jet-01.json', rows: 3 },
      { operator: 'Go Bus', file: 'bus-1229-go-bus-01.json', rows: 1 },
    ] } } },
  }
  writeFileSync(join(dir, 'transport-prices.index.json'), JSON.stringify(index, null, 1))
  return { dir, busDir }
}

test("yesterday's rows are dropped, file and index together", () => {
  const { dir, busDir } = tree()
  const out = dropOtherDaySources(dir, DAY, TODAY)
  assert.deepEqual(out.dropped, ['superjet'])
  assert.equal(out.files, 1)
  assert.equal(existsSync(join(busDir, 'bus-1229-super-jet-01.json')), false, 'the file goes too')
  assert.equal(existsSync(join(busDir, 'bus-1229-go-bus-01.json')), true, "today's rows stay")
  const index = JSON.parse(readFileSync(join(dir, 'transport-prices.index.json'), 'utf8'))
  assert.equal(index.buses.sets[DAY].origins.length, 1)
  assert.equal(index.buses.sets[DAY].rows, 1, 'the row count follows the rows that are left')
  assert.equal(index.meta.sources[DAY].superjet, undefined, 'the mark goes, so the read asks again')
  assert.ok(index.meta.sources[DAY].gobus, "today's mark stays")
})

test('a day read entirely today is left alone', () => {
  const { dir } = tree({ superjetAt: '2026-12-29T01:00:00.000Z' })
  const out = dropOtherDaySources(dir, DAY, TODAY)
  assert.deepEqual(out.dropped, [])
  assert.equal(out.files, 0)
})

test('the skip list only trusts a mark from today', () => {
  const index = { meta: { sources: { [DAY]: {
    superjet: { done: true, at: '2026-12-28T17:47:20.649Z' },
    gobus: { done: true, at: '2026-12-29T02:52:17.322Z' },
    bluebus: { done: false, at: '2026-12-29T02:52:17.322Z' },
  } } } }
  const already = sourcesAlreadyRead(index, DAY, TODAY)
  assert.deepEqual(Object.keys(already), ['gobus'], "yesterday's operator and an unfinished one are both asked again")
})

test('the resume step drops them before the read starts', () => {
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const checkout = yml.indexOf('git checkout origin/transport-data --')
  const drop = yml.indexOf('dropOtherDaySources')
  assert.ok(checkout > -1 && drop > checkout, 'the drop has to follow the checkout of the checkpoint')
})
