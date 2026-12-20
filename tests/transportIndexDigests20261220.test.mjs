import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// 20 Dec 2026: the 39 train-1220 chunks gained their intermediate stations and the published index kept the old
// digests. The web served the new bytes, the native sync gate refused every one of them ("bundled bytes do not
// match the published digest"), and the two sides would have shown a different route count for the same train.
// A digest beside data that has moved is the same defect as a sha256 taken from another copy, so the index is
// recomputed from the bytes on every write and checked here. These tests pin the two halves of that guard: a
// clean tree passes, a stale value fails loudly with the file name and both digests, and the write fixes it.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const script = path.join(root, 'scripts/refresh-transport-digests.mjs')

const run = args => {
  try {
    const stdout = execFileSync(process.execPath, [script, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return { code: 0, out: stdout, err: '' }
  } catch (error) {
    return { code: error.status ?? 1, out: error.stdout || '', err: error.stderr || '' }
  }
}

const sha256 = text => createHash('sha256').update(text).digest('hex')

// A tree the size of the real one is 195 chunk entries; the shape is what matters here, not the volume.
const buildTree = (digestOverride) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'transport-digests-'))
  const chunks = path.join(dir, 'public', 'data', 'transportPrices', 'train')
  mkdirSync(chunks, { recursive: true })
  const rows = [{ id: 'a', stopsAr: ['القاهره', 'الجيزه'] }, { id: 'b', stopsAr: ['الجيزه', 'اسيوط'] }]
  const chunk = JSON.stringify(rows)
  writeFileSync(path.join(chunks, 'train-1220-01.json'), chunk)
  const file = { name: 'train-1220-01.json', originAr: 'ابوتشت', rows: rows.length, sha256: digestOverride ?? sha256(chunk) }
  const day = { travelDate: '2026-12-20', complete: true, rows: rows.length, files: [file] }
  const index = {
    meta: { sets: { trainsByDate: { '2026-12-20': JSON.parse(JSON.stringify(day)) } } },
    trains: { total: rows.length, origins: [{ origin: 'ابوتشت', ...JSON.parse(JSON.stringify(file)) }], sets: { '2026-12-20': day } },
    buses: {},
  }
  writeFileSync(path.join(dir, 'public', 'data', 'transport-prices.index.json'), JSON.stringify(index, null, 1) + '\n')
  return { dir, index, chunk, file, day }
}

test('the tree as committed matches the digests its index carries', () => {
  const result = run(['--check'])
  assert.equal(result.code, 0, `the index is stale: ${result.out}${result.err}`)
  assert.match(result.out, /matches the \d+ chunk entries it names/)
})

test('a stale digest fails the check with the file name and both digests', () => {
  const { dir, chunk } = buildTree('0'.repeat(64))
  try {
    const result = run(['--check', '--root', dir])
    assert.equal(result.code, 1)
    assert.match(result.out, /STALE trains\.sets\.2026-12-20 train-1220-01\.json: sha256 0{64} -> [0-9a-f]{64}/)
    // The day record lives in two copies and the origins list names the same chunk, so all three carry
    // the same claim and all three are named rather than one being quietly left behind.
    assert.match(result.out, /STALE meta\.sets\.trainsByDate\.2026-12-20 train-1220-01\.json/)
    assert.match(result.out, /STALE trains\.origins train-1220-01\.json/)
    assert.match(result.out, new RegExp(sha256(chunk)))
    assert.match(result.err, /3 stale value\(s\)/)
    // --check never writes.
    const untouched = JSON.parse(readFileSync(path.join(dir, 'public', 'data', 'transport-prices.index.json'), 'utf8'))
    assert.equal(untouched.trains.sets['2026-12-20'].files[0].sha256, '0'.repeat(64))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the write refreshes both day copies from the bytes, and the check then passes', () => {
  const { dir, chunk } = buildTree('0'.repeat(64))
  try {
    const write = run(['--root', dir])
    assert.equal(write.code, 0)
    assert.match(write.out, /3 value\(s\) refreshed/)
    const index = JSON.parse(readFileSync(path.join(dir, 'public', 'data', 'transport-prices.index.json'), 'utf8'))
    const digest = sha256(chunk)
    assert.equal(index.trains.sets['2026-12-20'].files[0].sha256, digest)
    assert.equal(index.meta.sets.trainsByDate['2026-12-20'].files[0].sha256, digest)
    assert.equal(run(['--check', '--root', dir]).code, 0)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a chunk the index names and the tree does not hold is a failure, not a quiet pass', () => {
  const { dir } = buildTree()
  try {
    rmSync(path.join(dir, 'public', 'data', 'transportPrices', 'train', 'train-1220-01.json'))
    const result = run(['--check', '--root', dir])
    assert.equal(result.code, 1)
    assert.match(result.err, /MISSING trains\.sets\.2026-12-20 train-1220-01\.json: named in the index and not on disk/)
    assert.match(result.err, /are not on disk; the index is not refreshed/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a row count that moved with the bytes is refreshed beside the digest', () => {
  const { dir } = buildTree()
  try {
    const index = JSON.parse(readFileSync(path.join(dir, 'public', 'data', 'transport-prices.index.json'), 'utf8'))
    for (const day of [index.trains.sets['2026-12-20'], index.meta.sets.trainsByDate['2026-12-20']]) day.files[0].rows = 99
    writeFileSync(path.join(dir, 'public', 'data', 'transport-prices.index.json'), JSON.stringify(index, null, 1) + '\n')
    const result = run(['--check', '--root', dir])
    assert.equal(result.code, 1)
    assert.match(result.out, /train-1220-01\.json: rows 99 -> 2/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
