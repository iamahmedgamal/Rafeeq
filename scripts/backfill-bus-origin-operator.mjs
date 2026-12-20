// Fills the operator on a bus day's origin entries that were written before the writer named it.
//
// `buses.sets["2026-12-19"].origins[]` carried no `operator` on any of its 103 entries, while the rows themselves did
// and every later day carries it on both (Ahmed, 20 Dec 2026, from a data check). The screen reads the rows, so nothing
// looked wrong; the metadata was the half that lied. The operator is not guessed: it is read from the rows in the file
// the entry names, which is the same value the writer would have put there.
//
// Usage: node scripts/backfill-bus-origin-operator.mjs [--write]
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { syncDayCopies } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const INDEX = path.join(root, 'public', 'data', 'transport-prices.index.json')
const DIR = path.join(root, 'public', 'data', 'transportPrices', 'bus')

const RUNNING = !!(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
if (RUNNING) {
  const index = JSON.parse(readFileSync(INDEX, 'utf8'))
  const report = []
  let filled = 0
  const unresolved = []
  for (const [date, set] of Object.entries(index?.buses?.sets || {})) {
    let dayFilled = 0
    for (const origin of set.origins || []) {
      if (origin.operator) continue
      const file = path.join(DIR, String(origin.file || ''))
      if (!existsSync(file)) {
        unresolved.push(`${date}/${origin.file}`)
        continue
      }
      const rows = JSON.parse(readFileSync(file, 'utf8'))
      const operator = Array.isArray(rows) && rows.find(r => r && r.operator)?.operator
      if (!operator) {
        unresolved.push(`${date}/${origin.file}`)
        continue
      }
      origin.operator = operator
      dayFilled += 1
    }
    filled += dayFilled
    report.push({ date, origins: (set.origins || []).length, filled: dayFilled })
  }
  console.log(JSON.stringify({ filled, unresolved: unresolved.slice(0, 5), days: report }, null, 2))
  if (process.argv.includes('--write')) {
    syncDayCopies(index)
    writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n', 'utf8')
    console.log('written')
  } else if (filled || unresolved.length) {
    console.error(`::error::${filled} origin entries still have no operator${unresolved.length ? `, ${unresolved.length} could not be resolved` : ''}`)
    process.exitCode = 1
  }
}
