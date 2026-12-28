import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { keepNewest } from '../scripts/sync-bundle-transport.mjs'
import { priceSets } from '../src/utils/transportPriceDates.js'

// Ahmed's ruling, 22 Dec 2026: one train day stays in the bundle (17 MB for a second day is not worth it), the day it
// keeps is TODAY, and an offline screen says it is offline. Seats are a different rule: live or nothing.
const src = fs.readFileSync(new URL('../src/components/TransportPrices.jsx', import.meta.url), 'utf8')

test('the offline line names the day it is showing', () => {
  assert.match(src, /data-testid="transport-index-source"/)
  assert.match(src, /بدون اتصال · بيانات يوم \{day\}/)
  assert.match(src, /أي رقم مقاعد بيتقرا لايف أو مبيظهرش خالص/)
})

const trainSet = date => ({ travelDate: date, fetchedAt: '2026-12-21', fetchedFrom: date, fetchedTo: date, readStartedAt: '', readFinishedAt: '', complete: true, rows: 1, total: 1, files: [] })
const busSet = date => ({ travelDate: date, fetchedAt: '2026-12-21', total: 1 })
const index = {
  meta: { sets: { buses: busSet('2026-12-22'), busesByDate: {}, trainsByDate: { '2026-12-22': trainSet('2026-12-22'), '2026-12-23': trainSet('2026-12-23') } } },
  buses: { dates: ['2026-12-22', '2026-12-23'], sets: { '2026-12-22': busSet('2026-12-22'), '2026-12-23': busSet('2026-12-23') } },
  trains: { total: 2, dates: ['2026-12-22', '2026-12-23'], sets: {} }
}

test('the bundle keeps the newest day and today, for both kinds', () => {
  // 23 Dec 2026: with a budget of one this kept TODAY and dropped tomorrow, so the trains bundle shipped the 23rd while
  // the site served the 23rd and the 24th. The newest day now always ships, today joins it when the budget is two, and
  // buses and trains follow the same rule.
  const two = keepNewest(index, { buses: 2, trains: 2, today: '2026-12-22' })
  assert.deepEqual(Object.keys(two.meta.sets.trainsByDate), ['2026-12-22', '2026-12-23'], 'today and the newest day')
  assert.deepEqual([...two.buses.dates], ['2026-12-22', '2026-12-23'], 'buses follow the same rule as trains')
  const one = keepNewest(index, { buses: 1, trains: 1, today: '2026-12-22' })
  assert.deepEqual(Object.keys(one.meta.sets.trainsByDate), ['2026-12-23'], 'a budget of one keeps the newest day, never a day the site does not serve')
  // A day the index does not carry still keeps the newest one it has, rather than shipping nothing.
  const later = keepNewest(index, { buses: 2, trains: 2, today: '2026-12-30' })
  assert.deepEqual(Object.keys(later.meta.sets.trainsByDate), ['2026-12-22', '2026-12-23'])
})

test('one rule, one place: both generators call the same function', async () => {
  const fs = await import('node:fs')
  const { defaultTravelDay } = await import('../scripts/dayRecords.mjs')
  const notes = fs.readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  const bundle = fs.readFileSync(new URL('../scripts/sync-bundle-transport.mjs', import.meta.url), 'utf8')
  assert.match(notes, /import \{[^}]*defaultTravelDay[^}]*\} from '\.\/dayRecords\.mjs'/, 'the index notes compute their own day again')
  assert.match(bundle, /import \{[^}]*keepDays[^}]*\} from '\.\/dayRecords\.mjs'/, 'the bundle computes its own days again')
  assert.ok(!/includes\(today\)/.test(notes), 'a second copy of the rule is back in transport-fetch')
  assert.ok(!/includes\(today\)/.test(bundle), 'a second copy of the rule is back in the bundle sync')
  assert.equal(defaultTravelDay(['2026-12-22', '2026-12-23'], '2026-12-22'), '2026-12-22')
  assert.equal(defaultTravelDay(['2026-12-22', '2026-12-23'], '2026-12-25'), '2026-12-23')
  assert.equal(defaultTravelDay([], '2026-12-22'), '')
})
