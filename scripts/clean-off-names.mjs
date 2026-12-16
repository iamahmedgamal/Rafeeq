#!/usr/bin/env node
// Cleans the imported Egypt catalogue of rows whose name is not a name.
//
//   node scripts/clean-off-names.mjs           # report only
//   node scripts/clean-off-names.mjs --write   # rewrite the two data files
//
// A row whose primary name is unusable but whose English name is a name is repaired (the English name becomes the
// name). A row with no usable name at all is removed: the directory must not print a row called «06/01/2025».
// The predicate lives in src/utils/productNameGuard.js, which the merge that feeds the screen also uses.
import fs from 'node:fs'
import { productNameProblem, pickProductName, UNNAMED_PRODUCT } from '../src/utils/productNameGuard.js'

const FILES = ['src/data/productsOffEgypt.json', 'src/data/productsOffEgypt622.json']
const write = process.argv.includes('--write')

let scanned = 0
let repaired = 0
let removed = 0
let unnamed = 0
const byReason = new Map()
const removedSamples = []

for (const file of FILES) {
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'))
  const kept = []
  let fileRepaired = 0
  let fileRemoved = 0
  let fileUnnamed = 0
  for (const row of rows) {
    scanned += 1
    // offOrigins is a list of places, not a date: one row carried «11/05/2021» there, which the screen would print
    // as a day. A date-shaped origin is dropped rather than shown.
    if (typeof row.offOrigins === 'string' && /^\s*\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}\s*$/.test(row.offOrigins)) {
      row.offOrigins = ''
      byReason.set('cleared:offOrigins-date', (byReason.get('cleared:offOrigins-date') || 0) + 1)
    }
    const problem = productNameProblem(row.name)
    if (!problem) { kept.push(row); continue }
    const fallback = pickProductName(row)
    if (fallback) {
      kept.push({ ...row, name: fallback })
      fileRepaired += 1
      repaired += 1
      byReason.set(`repaired:${problem}`, (byReason.get(`repaired:${problem}`) || 0) + 1)
      continue
    }
    // A row that carries a barcode keeps its place: the barcode is what a shopper scans, and a scan that finds
    // nothing is worse than a scan that finds a product we cannot name. Only a row with no barcode and no name is
    // dropped, because nothing can ever find it.
    if (row.gtin) {
      // Both name fields are replaced: the bad value is often the English one, and leaving it would keep the
      // date or the barcode in the file the screen reads.
      kept.push({ ...row, name: UNNAMED_PRODUCT, nameEn: 'Unnamed product' })
      fileUnnamed += 1
      unnamed += 1
      byReason.set(`unnamed:${problem}`, (byReason.get(`unnamed:${problem}`) || 0) + 1)
      if (removedSamples.length < 10) removedSamples.push(`kept as «${UNNAMED_PRODUCT}»: ${row.gtin} (${problem}) was "${row.name ?? ''}"`)
      continue
    }
    fileRemoved += 1
    removed += 1
    byReason.set(`removed:${problem}`, (byReason.get(`removed:${problem}`) || 0) + 1)
    if (removedSamples.length < 10) removedSamples.push(`dropped (no barcode): ${row.id} (${problem})`)
  }
  console.log(`${file}: ${rows.length} rows -> kept ${kept.length} (unnamed ${fileUnnamed}), repaired ${fileRepaired}, removed ${fileRemoved}`)
  if (write) fs.writeFileSync(file, JSON.stringify(kept, null, 0) + '\n')
}

console.log('scanned', scanned, 'repaired', repaired, 'kept-unnamed', unnamed, 'removed', removed)
console.log('by reason', JSON.stringify(Object.fromEntries([...byReason].sort())))
if (removedSamples.length) console.log('removed samples:\n  ' + removedSamples.join('\n  '))
if (!write) console.log('(report only - pass --write to apply)')
