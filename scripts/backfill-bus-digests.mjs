/**
 * Stamp a sha256 on every bus entry of the published index that has none.
 *
 * The writer did not record a digest, so 23 December reached the site with {origin, file, rows, operator} on all 100
 * of its entries and no sha256 anywhere. The bundle copy had them (sync-bundle-transport stamps what it copies), the
 * public index did not - and the public index is the one the native sync gate reads.
 *
 * The digest is computed from the file that is published now. That is weaker than a digest recorded at write time: it
 * says "this is what the file holds", not "this is what the read produced". It is the honest repair for a day already
 * published, and the writer now stamps at write time so the next day does not need this script at all.
 *
 *   node scripts/backfill-bus-digests.mjs [--check]
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const DIR = 'public/data/transportPrices'
const INDEX = 'public/data/transport-prices.index.json'
const checkOnly = process.argv.includes('--check')

const digest = file => createHash('sha256').update(readFileSync(path.join(ROOT, DIR, 'bus', file))).digest('hex')
const index = JSON.parse(readFileSync(path.join(ROOT, INDEX), 'utf8'))

let stamped = 0
let missingFile = 0
const lists = [
  ...Object.values(index?.buses?.sets || {}).map(set => set?.origins),
  ...Object.values(index?.meta?.sets?.busesByDate || {}).map(entry => entry?.origins)
]
for (const list of lists) {
  for (const entry of Array.isArray(list) ? list : []) {
    const file = String(entry?.file || '')
    if (!file || entry.sha256) continue
    if (!existsSync(path.join(ROOT, DIR, 'bus', file))) {
      console.log(`missing file: ${file}`)
      missingFile += 1
      continue
    }
    entry.sha256 = digest(file)
    stamped += 1
  }
}
console.log(JSON.stringify({ stamped, missingFile, checkOnly }))
if (!checkOnly && stamped) writeFileSync(path.join(ROOT, INDEX), JSON.stringify(index, null, 1) + '\n', 'utf8')
