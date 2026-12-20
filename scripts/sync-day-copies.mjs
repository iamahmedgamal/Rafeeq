// Make a day's two descriptions in the index the same object, or say how they differ.
//
// The published index carries every travel day twice - buses.sets[day] / trains.sets[day] for the web, and
// meta.sets.busesByDate[day] / meta.sets.trainsByDate[day] for the native parser - and the two were written by
// different passes, so they drifted (see scripts/dayRecords.mjs for the 20 December 2026 measurement). This script is
// the one place that reconciles them.
//
// Usage:
//   node scripts/sync-day-copies.mjs           rewrite both index files so the copies match
//   node scripts/sync-day-copies.mjs --check   report every disagreement and exit non-zero, writing nothing
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { syncDayCopies, compareDayCopies, DAY_KEYS } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// The site's index and the app's bundled copy are different files with different day sets; each has to hold its own
// copies consistent, so both are reconciled here.
const FILES = ['public/data/transport-prices.index.json', 'src/data/transportPrices.index.json']
const check = process.argv.includes('--check')

let bad = 0
for (const file of FILES) {
  const full = path.join(root, file)
  if (!existsSync(full)) continue
  const before = readFileSync(full, 'utf8')
  let index
  try {
    index = JSON.parse(before)
  } catch (error) {
    console.error(`MISMATCH ${file}: does not parse (${error.message})`)
    bad++
    continue
  }
  if (check) {
    const problems = compareDayCopies(index)
    for (const problem of problems) console.error(`MISMATCH ${file}: ${problem}`)
    bad += problems.length
    continue
  }
  syncDayCopies(index)
  const after = JSON.stringify(index, null, 1) + '\n'
  if (after !== before) writeFileSync(full, after, 'utf8')
  const problems = compareDayCopies(index)
  for (const problem of problems) console.error(`MISMATCH ${file}: ${problem}`)
  bad += problems.length
  const days = ['bus', 'train'].flatMap(type => {
    const side = type === 'bus' ? 'buses' : 'trains'
    const dated = type === 'bus' ? 'busesByDate' : 'trainsByDate'
    return Object.keys(index?.[side]?.sets || {}).map(day => {
      const record = index[side].sets[day]
      const same = JSON.stringify(record) === JSON.stringify(index.meta.sets[dated][day])
      return `${type} ${day}: rows=${record.rows} complete=${record.complete} keys=${Object.keys(record).length}/${DAY_KEYS[type].length} copies=${same ? 'identical' : 'DIFFERENT'}`
    })
  })
  // Bytes, not string length: the index is mostly Arabic, and a character count understates it by a third.
  console.log(`${file}: ${Buffer.byteLength(before)} -> ${Buffer.byteLength(after)} bytes${after === before ? ' (unchanged)' : ''}`)
  for (const line of days) console.log('  ' + line)
}

if (bad) {
  console.error(`${bad} disagreement(s) between the two copies of a day`)
  process.exit(1)
}
console.log(check ? 'day copies agree in every index' : 'day copies reconciled')
