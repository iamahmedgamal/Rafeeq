// The days that were never published, kept where a pruned day cannot erase them.
//
// The index keeps the days it still serves and drops the rest: a travel day that has passed cannot be read whole, so
// publishing it would be publishing a half day. That pruning is right, and it is also why "no data" and "no longer
// served" look identical from the outside - which is how a screen ends up showing yesterday's prices as if they were
// today's.
//
// So the index carries its own record: `meta.missedDays`, an append-only list of travel dates that were owed and never
// arrived. It is written here, in the publish path, where the day that disappeared is still known, and it survives the
// prune because it is a field on the file rather than a set inside it.
//
// Two rules, both about not inventing anything:
//   - a day is only counted from `meta.firstPublishedDay` forward: before the first day this pipeline ever served,
//     there was nothing to miss;
//   - a day is only counted once it is behind us in Cairo. A day that is still ahead is not missed, it is pending.
//
// Run: node scripts/mark-missed-days.mjs [--file public/data/transport-prices.index.json] [--write]
import fs from 'node:fs'
import path from 'node:path'
import { readState, writeState } from './transportStateFile.mjs'
import { cairoTomorrow } from './transport-date.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const file = arg('--file', 'public/data/transport-prices.index.json')
// The state file sits beside the index it describes, so a run on a fixture never writes the repository's own record.
const statePath = arg('--state-file', path.join(path.dirname(file), 'transport-read-state.json'))
const write = process.argv.includes('--write')
const KEEP_DAYS = 120

const cairoToday = (now = new Date()) => cairoTomorrow(new Date(now.getTime() - 24 * 60 * 60 * 1000))
const addDays = (key, n) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

const index = JSON.parse(fs.readFileSync(file, 'utf8'))
const meta = index.meta || (index.meta = {})
const buses = meta?.sets?.busesByDate || {}
const trains = meta?.sets?.trainsByDate || {}

const served = [...Object.keys(buses), ...Object.keys(trains)].filter(isDay).sort()
const existing = (Array.isArray(meta.missedDays) ? meta.missedDays : []).filter(isDay)
const today = cairoToday()

// The floor. A file written before this field existed starts counting from the oldest day it still serves.
const earliestServed = served[0] || today
const firstPublishedDay = isDay(meta.firstPublishedDay) ? meta.firstPublishedDay : earliestServed

const missed = new Set(existing)
let added = []
// Only the window that could still matter, so a file that is years old does not grow a list of every quiet week.
const floor = addDays(today, -KEEP_DAYS) > firstPublishedDay ? addDays(today, -KEEP_DAYS) : firstPublishedDay
for (let day = floor; day < today; day = addDays(day, 1)) {
  if (buses[day] || trains[day]) continue
  if (missed.has(day)) continue
  missed.add(day)
  added.push(day)
}

const next = [...missed].filter((d) => d >= floor).sort()
const changed = added.length > 0 || !Array.isArray(meta.missedDays) || JSON.stringify(next) !== JSON.stringify(meta.missedDays) || meta.firstPublishedDay !== firstPublishedDay

// The newest day the published index actually serves, and the day it is in Cairo. A surface compares the two and
// says "prices for 28 December" instead of presenting a past day as today. Both live in the index because the app
// already loads it, and the same two go to the state file for the clocks (automation agent, 29 Dec 2026).
meta.dataThrough = served[served.length - 1] || ''
meta.todayCairo = today

if (changed) {
  meta.firstPublishedDay = firstPublishedDay
  meta.missedDays = next
}

if (write) {
  fs.writeFileSync(file, JSON.stringify(index, null, 1) + '\n')
  // Always, changed or not: dataThrough moves every day, and the state file is how a surface knows the day is behind.
  const state = readState(statePath)
  state.missedDays = next
  state.dataThrough = meta.dataThrough
  state.todayCairo = today
  writeState(state, statePath)
}

console.log(JSON.stringify({ file, today, firstPublishedDay, servedDays: served.length, added, missedDays: next.length, changed, written: changed && write }))
