// A finished mark in the index is not a file on disk.
//
// 29 Dec 2026: the index claimed Go Bus answered for 2026-12-29 (142 rows) and Blue Bus too (15), while none of the
// five files existed. Every run after that skipped both as "already read for this date", rebuilt the day from the 45
// files that were there, and the gate refused it again - 571 rows claimed, 414 on disk.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sourceFilesOnDisk } from '../scripts/transport-fetch.mjs'

const DAY = '2026-12-29'
const indexWith = (origins) => ({ buses: { sets: { [DAY]: { origins } } } })

const dir = mkdtempSync(join(tmpdir(), 'reask-'))
const busDir = join(dir, 'transportPrices', 'bus')
mkdirSync(busDir, { recursive: true })
writeFileSync(join(busDir, 'bus-1229-go-bus-01.json'), JSON.stringify({ rows: [] }))
writeFileSync(join(busDir, 'bus-1229-blue-bus-01.json'), '')

test('a source whose files are all on disk stays skipped', () => {
  const index = indexWith([{ operator: 'Go Bus', file: 'bus-1229-go-bus-01.json' }])
  assert.equal(sourceFilesOnDisk(index, DAY, 'gobus', dir), true)
})

test('a source with one file missing is asked again', () => {
  const index = indexWith([
    { operator: 'Go Bus', file: 'bus-1229-go-bus-01.json' },
    { operator: 'Go Bus', file: 'bus-1229-go-bus-02.json' },
  ])
  assert.equal(sourceFilesOnDisk(index, DAY, 'gobus', dir), false)
})

test('a file that exists but does not parse is not a file', () => {
  const index = indexWith([{ operator: 'Blue Bus', file: 'bus-1229-blue-bus-01.json' }])
  assert.equal(sourceFilesOnDisk(index, DAY, 'bluebus', dir), false)
})

test('a source the index lists no files for is not proven present', () => {
  assert.equal(sourceFilesOnDisk(indexWith([]), DAY, 'gobus', dir), false)
  assert.equal(sourceFilesOnDisk(null, DAY, 'gobus', dir), false)
})
