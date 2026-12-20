#!/usr/bin/env node
/**
 * refresh-transport-digests.mjs — recompute every chunk digest and row count the published transport
 * index carries, from the bytes on disk.
 *
 * Why this exists: the index is what the app checks a bundled chunk against. The native sync gate
 * refuses a file whose bundled bytes do not match the published digest ("sync: MISMATCH train
 * 2026-12-20: not carried - train-1220-01.json: bundled bytes do not match the published digest").
 * On 20 December 2026 a rewrite filled the missing route stations in 39 train chunks and left the
 * index on the old digests: the web served the new files, the app refused all 39, and the two sides
 * would have shown different routes for the same train. A digest is only worth something computed
 * from the bytes at the moment of writing, so it is computed here and never carried by hand.
 *
 * The day record lives twice in this file — sets[day] for the web and meta.sets.<kind>ByDate[day] for
 * the native parser (see scripts/dayRecords.mjs) — and both copies are refreshed from the same read,
 * so they cannot drift apart.
 *
 * Usage: node scripts/refresh-transport-digests.mjs [--check] [--root <dir>]
 *   --check       print every stale value as `<where> <file>: sha256 <old> -> <new>` and exit 1
 *                 instead of writing the file.
 *   --root <dir>  read the index and the chunks under another tree (the tests build one in a temp dir).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const rootFlag = argv.indexOf('--root')
const root = rootFlag >= 0 && argv[rootFlag + 1]
  ? path.resolve(argv[rootFlag + 1])
  : path.resolve(here, '..')
const check = argv.includes('--check')

const INDEX = 'public/data/transport-prices.index.json'
const indexPath = path.join(root, INDEX)
if (!existsSync(indexPath)) {
  console.error(`${INDEX} is missing under ${root}`)
  process.exit(1)
}
const index = JSON.parse(readFileSync(indexPath, 'utf8'))

const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const rowCount = file => {
  const parsed = JSON.parse(readFileSync(file, 'utf8'))
  const list = Array.isArray(parsed) ? parsed : parsed.items || parsed.rows || parsed.trains || []
  return list.length
}

// The index says trains/buses; the chunks live under train/ and bus/.
const DIRECTORY = { trains: 'train', buses: 'bus' }

const changes = []
const missing = []

// Every place the index names a chunk and carries a digest of it.
function entries(kind) {
  const found = []
  // A train set lists its chunks in `files`; a bus set lists them in `origins`, one entry per pick-up point. Both are
  // the same claim — this file is the bytes this digest was taken from — so both are read here. A bus file had no
  // digest at all until 20 Dec 2026: a bus chunk that changed or went missing was accepted in silence.
  const collect = (set, where) => {
    for (const file of set.files || []) found.push({ where, file })
    for (const file of set.origins || []) found.push({ where, file })
  }
  for (const [day, set] of Object.entries(index?.[kind]?.sets || {})) collect(set, `${kind}.sets.${day}`)
  for (const [day, set] of Object.entries(index?.meta?.sets?.[`${kind}ByDate`] || {})) collect(set, `meta.sets.${kind}ByDate.${day}`)
  for (const file of index?.[kind]?.origins || []) found.push({ where: `${kind}.origins`, file })
  return found
}

let checked = 0
for (const kind of ['trains', 'buses']) {
  for (const { where, file } of entries(kind)) {
    const name = file.name || file.file
    if (!name) continue
    const onDisk = path.join(root, 'public', 'data', 'transportPrices', DIRECTORY[kind], name)
    if (!existsSync(onDisk)) {
      missing.push(`${where} ${name}: named in the index and not on disk`)
      continue
    }
    checked += 1
    const digest = sha256(onDisk)
    const rows = rowCount(onDisk)
    if (file.sha256 !== digest) {
      changes.push(`${where} ${name}: sha256 ${file.sha256} -> ${digest}`)
      file.sha256 = digest
    }
    if (typeof file.rows === 'number' && file.rows !== rows) {
      changes.push(`${where} ${name}: rows ${file.rows} -> ${rows}`)
      file.rows = rows
    }
  }
}

if (missing.length) {
  for (const problem of missing) console.error(`MISSING ${problem}`)
  console.error(`${missing.length} chunk(s) named in the index are not on disk; the index is not refreshed.`)
  process.exit(1)
}

if (!changes.length) {
  console.log(`transport index digests: ${INDEX} matches the ${checked} chunk entries it names`)
  process.exit(0)
}

for (const line of changes) console.log(`STALE ${line}`)
if (check) {
  console.error(`transport index digests: ${changes.length} stale value(s) in ${INDEX}`)
  process.exit(1)
}

// The file is written back in its own shape (one-space indent, trailing newline), so a refresh of the
// digests is the only line that moves in the diff.
writeFileSync(indexPath, JSON.stringify(index, null, 1) + '\n', 'utf8')
console.log(`transport index digests: ${changes.length} value(s) refreshed in ${INDEX}`)
