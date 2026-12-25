import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

// The standalone recompute script republishes a day's `complete` flag, and it used to call markBusDayComplete without
// the operator network. Without it the per-operator rule (a day is whole only when every operator reached its own
// sellable-station count) is skipped and the row share alone decides. On 25 Dec 2026 it wanted to mark 26 Dec complete
// with Go Bus at 47 origins of 57 and Super Jet at 41 of 56; the writer in transport-fetch.mjs has always passed the
// network, so only this script could overwrite the writer's honest false with a true.
const script = new URL('../scripts/recompute-bus-day-complete.mjs', import.meta.url).pathname
const NETWORK = { 'Go Bus': 57, 'Super Jet (Arab Union for Land Transport)': 56, 'High Jet': 7, 'Blue Bus': 3 }

function indexWith(perOperator) {
  const origins = []
  for (const [operator, count] of Object.entries(perOperator)) {
    for (let i = 0; i < count; i += 1) origins.push({ operator, origin: `${operator} ${i}`, rows: 2, file: `${operator}-${i}.json` })
  }
  return {
    meta: {
      busesNetwork: { operators: NETWORK, total: 123 },
      // A confirmed baseline is what lets a day reach the complete branch at all: while the reference is provisional
      // every day is a sample. The counts are the fixture's own, so the floor is not what the test is measuring.
      busesBaseline: { rows: origins.length * 2, assets: origins.length, day: '2026-12-26', provisional: false },
      sets: { busesByDate: { '2026-12-26': { travelDate: '2026-12-26' } } },
    },
    buses: { sets: { '2026-12-26': { travelDate: '2026-12-26', total: origins.length * 2, complete: false, origins } } },
  }
}

function run(index) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recompute-'))
  const file = path.join(dir, 'index.json')
  fs.writeFileSync(file, JSON.stringify(index))
  execFileSync(process.execPath, [script, '--index', file, '--write'], { stdio: 'pipe' })
  return JSON.parse(fs.readFileSync(file, 'utf8')).buses.sets['2026-12-26'].complete
}

test('a day one origin short for a single operator stays incomplete through the recompute script', () => {
  // 123 origins, so the station floor is met and the row share is 100%: Go Bus alone is one origin below its own 57.
  const short = run(indexWith({ 'Go Bus': 56, 'Super Jet (Arab Union for Land Transport)': 57, 'High Jet': 7, 'Blue Bus': 3 }))
  assert.equal(short, false, 'Go Bus below its own count leaves the day a sample')
})

test('the same shape is complete once every operator reaches its own count', () => {
  const whole = run(indexWith({ 'Go Bus': 57, 'Super Jet (Arab Union for Land Transport)': 56, 'High Jet': 7, 'Blue Bus': 3 }))
  assert.equal(whole, true, 'every operator whole means the day is whole')
})
