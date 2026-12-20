#!/usr/bin/env node
/**
 * gen-transport-set-dates.mjs — writes tests/fixtures/transportSetDates.json from the index.
 *
 * The fixture exists so no test pins a travel or read date in its own source. It used to be written by
 * recipes/daily_transport_set.py, which belongs to the older single-day bus pipeline and no longer runs, so it sat on
 * 19 December while the index moved to 21 - two guards failed for a reason nobody had caused (20 Dec 2026). It now runs
 * from the same pipeline that runs the tests (npm pretest), so it cannot go stale.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { priceDatesFor, readRange, snapshotKey } from '../src/utils/transportPriceDates.js'

const INDEX = 'src/data/transportPrices.index.json'
const FIXTURE = 'tests/fixtures/transportSetDates.json'
const index = JSON.parse(readFileSync(INDEX, 'utf8'))

const entry = kind => {
  const dates = priceDatesFor(index, kind)
  const range = readRange(dates)
  return { travelDate: dates.travelDate, readFrom: range.from, readTo: range.to, key: snapshotKey(index, kind) }
}

const out = {
  _comment: 'The dates of the transport sets this tree ships. Written by scripts/gen-transport-set-dates.mjs from src/data/transportPrices.index.json on every test run (npm pretest) and checked against the index by tests/transportSetDates.test.mjs, so a test never pins a date the set no longer holds.',
  bus: entry('bus'),
  train: entry('train'),
}
writeFileSync(FIXTURE, JSON.stringify(out, null, 2) + '\n', 'utf8')
console.log(`fixture: bus ${out.bus.travelDate} (${out.bus.key}), train ${out.train.travelDate} (${out.train.key})`)
