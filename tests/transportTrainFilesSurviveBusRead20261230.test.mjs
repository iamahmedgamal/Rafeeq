// The train read writes tomorrow's chunk files, and the bus read deletes the files of every day the index does not
// name. On 29 and 30 Dec 2026 nothing named the day in between, so each run deleted the trains it had just read and the
// gate refused the buses with them.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { pruneChunkFiles } from '../scripts/transport-fetch.mjs'

const daily = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')

test('the workflow names the train set before the buses are read', () => {
  const trains = daily.indexOf('- name: Read the trains for tomorrow')
  const named = daily.indexOf('- name: Name the train set in the index before the buses are read')
  const buses = daily.indexOf('- name: Read the buses for tomorrow')
  const again = daily.indexOf('- name: Merge the train set into the index')
  assert.ok(trains > -1 && named > trains && buses > named && again > buses)
  assert.match(daily.slice(named, buses), /merge-train-set\.mjs --set-file \/tmp\/train-set\.json/)
})

test('a merged train day keeps its files through the bus read, and an unnamed one loses them', async () => {
  const base = mkdtempSync(path.join(tmpdir(), 'trains-'))
  const dir = path.join(base, 'transportPrices', 'train')
  mkdirSync(dir, { recursive: true })
  const file = path.join(dir, 'train-1231-01.json')
  const rows = [{ originAr: 'القاهرة', origin: 'CAIRO', priceTravelDate: '2026-12-31' }]
  writeFileSync(file, JSON.stringify(rows))
  const indexFile = path.join(base, 'transport-prices.index.json')
  writeFileSync(indexFile, JSON.stringify({ meta: { sets: { busesByDate: { '2026-12-30': { rows: 1 } }, trainsByDate: {} } }, buses: { dates: ['2026-12-30'], sets: { '2026-12-30': { rows: 1, total: 1, origins: [] } }, total: 1 }, trains: { dates: [], sets: {}, origins: [], total: 0 } }))
  const setFile = path.join(base, 'train-set.json')
  writeFileSync(setFile, JSON.stringify({ travelDate: '2026-12-31', fetchedAt: '2026-12-30', readStartedAt: '2026-12-30T08:41:41Z', readFinishedAt: '2026-12-30T08:47:20Z', complete: true, rows: 1, files: [{ name: 'train-1231-01.json', rows: 1 }] }))

  execFileSync('node', ['scripts/merge-train-set.mjs', '--set-file', setFile, '--index', indexFile, '--today', '2026-12-30', '--travel-date', '2026-12-31'])
  await pruneChunkFiles(base, JSON.parse(readFileSync(indexFile, 'utf8')))
  assert.ok(existsSync(file), 'the day the index names keeps its files')

  const unnamed = JSON.parse(readFileSync(indexFile, 'utf8'))
  delete unnamed.meta.sets.trainsByDate['2026-12-31']
  delete unnamed.trains.sets?.['2026-12-31']
  await pruneChunkFiles(base, unnamed)
  assert.ok(!existsSync(file), 'which is what the bus read did before the day was named')
})

test('a smaller second read of a held train day does not replace the fuller one', () => {
  const base = mkdtempSync(path.join(tmpdir(), 'trains-held-'))
  const dir = path.join(base, 'transportPrices', 'train')
  mkdirSync(dir, { recursive: true })
  const file = path.join(dir, 'train-1231-01.json')
  const row = { originAr: 'القاهرة', origin: 'CAIRO', priceTravelDate: '2026-12-31' }
  writeFileSync(file, JSON.stringify([row, row, row]))
  const set = { travelDate: '2026-12-31', fetchedAt: '2026-12-30', readStartedAt: '2026-12-30T08:41:41Z', readFinishedAt: '2026-12-30T08:47:20Z', complete: true, rows: 3, files: [{ name: 'train-1231-01.json', rows: 3 }] }
  const indexFile = path.join(base, 'transport-prices.index.json')
  writeFileSync(indexFile, JSON.stringify({ meta: { sets: { busesByDate: {}, trainsByDate: { '2026-12-31': set } } }, buses: { dates: [], sets: {}, total: 0 }, trains: { dates: ['2026-12-31'], sets: { '2026-12-31': set }, origins: [], total: 3 } }))
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: base, stdio: 'ignore' })
  git('init'); git('add', '.'); git('commit', '-m', 'held')

  // The second read: one origin came back with fewer rows, and an extra chunk appeared.
  writeFileSync(file, JSON.stringify([row]))
  const extra = path.join(dir, 'train-1231-02.json')
  writeFileSync(extra, JSON.stringify([row]))
  const setFile = path.join(base, 'train-set.json')
  writeFileSync(setFile, JSON.stringify({ ...set, rows: 2, files: [{ name: 'train-1231-01.json', rows: 1 }, { name: 'train-1231-02.json', rows: 1 }] }))
  const run = () => execFileSync('node', ['scripts/merge-train-set.mjs', '--set-file', setFile, '--index', indexFile, '--today', '2026-12-30', '--travel-date', '2026-12-31'], { encoding: 'utf8' })
  assert.match(run(), /the fuller read is kept/)
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).length, 3)
  assert.ok(!existsSync(extra))
  assert.equal(JSON.parse(readFileSync(indexFile, 'utf8')).meta.sets.trainsByDate['2026-12-31'].rows, 3)

  // A read that came back fuller does replace it.
  writeFileSync(file, JSON.stringify([row, row, row, row]))
  assert.doesNotMatch(run(), /the fuller read is kept/)
  assert.equal(JSON.parse(readFileSync(indexFile, 'utf8')).meta.sets.trainsByDate['2026-12-31'].rows, 4)
})
