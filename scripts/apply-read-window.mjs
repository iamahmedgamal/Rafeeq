// Re-derive every bus day's read window from the sources map, and correct a stale source mark from the day's own rows.
//
// Why this exists (28 Dec 2026): day 2026-12-28 was assembled by hand from a run checkpoint after the run hit its job
// ceiling. The rows came across; the sources map did not, so it still said Go Bus had 210 rows from the 27th while the
// set held 566 read on the 28th. The assembly moment was written into `fetchedAt`, the day's read window still pointed
// at the 27th, and meta.readStartedAt was null. Three fields, three different stories about the same day.
//
// The rule this script enforces: a day's window is the oldest and newest instant its sources actually answered at, and
// `fetchedAt` is the day of the oldest of them. `assembledAt` is the separate fact of when the day was put together.
//
//   node scripts/apply-read-window.mjs                        # report only
//   node scripts/apply-read-window.mjs --write                # write the windows
//   node scripts/apply-read-window.mjs --write --assembled-at 2026-12-28T08:30:00Z
//   node scripts/apply-read-window.mjs --write --set-source gobus=566:51:2026-12-28T08:21:41.276Z
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { refreshIndexReadWindows, dayReadWindow } from './dayRecords.mjs'

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg) => {
  if (arg.startsWith('--')) pairs.push([arg.slice(2), true])
  else if (pairs.length) pairs[pairs.length - 1][1] = arg
  return pairs
}, []))
const root = args.root || '.'
const file = path.join(root, 'public/data/transport-prices.index.json')
const index = JSON.parse(readFileSync(file, 'utf8'))
const day = String(args.date || index?.meta?.travelDateBuses || '')
if (!day) { console.error('no day to work on: pass --date'); process.exit(2) }

// A stale mark is corrected from the day's own rows, and only with an instant somebody measured: the script never
// invents one. --set-source key=rows:origins:at
for (const spec of String(args['set-source'] || '').split(',').filter(Boolean)) {
  const [key, value] = spec.split('=')
  // The instant carries colons of its own, so only the first two fields are split off.
  const [rows, origins, ...atParts] = String(value || '').split(':')
  const at = atParts.join(':')
  if (!key || !Number.isFinite(Date.parse(at))) { console.error(`--set-source ${spec}: needs key=rows:origins:<ISO instant>`); process.exit(2) }
  index.meta.sources = index.meta.sources || {}
  index.meta.sources[day] = index.meta.sources[day] || {}
  const before = index.meta.sources[day][key] || {}
  index.meta.sources[day][key] = { ...before, rows: Number(rows) || 0, ...(Number(origins) ? { origins: Number(origins) } : {}), at, done: true }
  console.log(`source ${day}/${key}: ${JSON.stringify(before)} -> ${JSON.stringify(index.meta.sources[day][key])}`)
}

const set = index?.buses?.sets?.[day] || {}
const before = {
  fetchedAt: set.fetchedAt || '', fetchedAtIso: set.fetchedAtIso || '',
  readStartedAt: set.readStartedAt || '', readFinishedAt: set.readFinishedAt || '', assembledAt: set.assembledAt || '',
  metaReadStartedAt: index?.meta?.readStartedAt ?? null, metaReadFinishedAt: index?.meta?.readFinishedAt ?? null,
  metaFetchedAtBuses: index?.meta?.fetchedAtBuses ?? null,
}
const windows = refreshIndexReadWindows(index, { assembledAt: args['assembled-at'] ? String(args['assembled-at']) : '' })
const after = {
  fetchedAt: set.fetchedAt || '', readStartedAt: set.readStartedAt || '', readFinishedAt: set.readFinishedAt || '',
  assembledAt: set.assembledAt || '', metaReadStartedAt: index?.meta?.readStartedAt ?? null,
  metaReadFinishedAt: index?.meta?.readFinishedAt ?? null, metaFetchedAtBuses: index?.meta?.fetchedAtBuses ?? null,
}
console.log(`day ${day}`)
for (const key of Object.keys(after)) console.log(`  ${key}: ${JSON.stringify(before[key])} -> ${JSON.stringify(after[key])}`)
const win = windows[day] || dayReadWindow(index, day)
console.log(`  window: ${win ? `${win.oldest} .. ${win.newest}` : 'no measured read instant'}`)
if (args.write) { writeFileSync(file, JSON.stringify(index, null, 1) + '\n'); console.log(`written: ${file}`) }
else console.log('report only: pass --write to save')
