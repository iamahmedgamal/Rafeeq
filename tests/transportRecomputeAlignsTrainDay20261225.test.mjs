import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

// One day in one index (Ahmed, 25 Dec 2026): the bus header and the train header name the same day. A read that only
// touches the buses leaves the train header on the newest day it carries, so the script that republishes the flags is
// where the invariant gets republished too.
const script = new URL('../scripts/recompute-bus-day-complete.mjs', import.meta.url).pathname
const file = (name, rows) => ({ originAr: 'القاهرة', name, rows, sha256: 'a'.repeat(64) })

function index() {
  const origins = []
  for (const [operator, count] of Object.entries({ 'Go Bus': 57, 'Super Jet (Arab Union for Land Transport)': 56, 'High Jet': 7, 'Blue Bus': 3 })) {
    for (let i = 0; i < count; i += 1) origins.push({ operator, origin: `${operator} ${i}`, rows: 2, file: `${operator}-${i}.json` })
  }
  return {
    meta: {
      busesNetwork: { operators: { 'Go Bus': 57, 'Super Jet (Arab Union for Land Transport)': 56, 'High Jet': 7, 'Blue Bus': 3 }, total: 123 },
      busesBaseline: { rows: origins.length * 2, assets: origins.length, day: '2026-12-25', provisional: false },
      sets: {
        buses: { travelDate: '2026-12-25', fetchedAt: '2026-12-24' },
        busesByDate: { '2026-12-25': { travelDate: '2026-12-25', rows: origins.length * 2 }, '2026-12-26': { travelDate: '2026-12-26', rows: 4 } },
        trains: { travelDate: '2026-12-26', fetchedAt: '2026-12-25' },
        trainsByDate: {
          '2026-12-25': { travelDate: '2026-12-25', fetchedAt: '2026-12-24', rows: 10, complete: true, files: [file('train-1225-01.json', 10)] },
          '2026-12-26': { travelDate: '2026-12-26', fetchedAt: '2026-12-25', rows: 12, complete: true, files: [file('train-1226-01.json', 12)] },
        },
      },
    },
    buses: { sets: { '2026-12-25': { travelDate: '2026-12-25', total: origins.length * 2, complete: true, origins } } },
    trains: { dates: ['2026-12-25', '2026-12-26'], total: 22, origins: [{ origin: 'القاهرة', file: 'train-1226-01.json', rows: 12 }], sets: {} },
  }
}

test('the recompute script moves the train header to the bus day', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'align-'))
  const target = path.join(dir, 'index.json')
  fs.writeFileSync(target, JSON.stringify(index()))
  execFileSync(process.execPath, [script, '--index', target, '--write'], { stdio: 'pipe' })
  const after = JSON.parse(fs.readFileSync(target, 'utf8'))
  assert.equal(after.meta.sets.trains.travelDate, '2026-12-25', 'the train header follows the bus header')
  assert.deepEqual(after.trains.origins.map(o => o.file), ['train-1225-01.json'], "the header names that day's own files")
  assert.equal(after.trains.total, 22, 'the total is still every row the file carries')
})
