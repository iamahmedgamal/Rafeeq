#!/usr/bin/env node
// The boycott agent reads packs and finds that the brand token a catalogue row carries is not the brand printed on it:
// «Double Dutch» where every pack says «double dare», «Bomby» where every pack reads موسي, «Owo» where the packs read
// OWN. A wrong token is a wrong verdict - the row is resolved against the wrong brand - so the corrections land in the
// source files here, never in the generated catalogue, which is regenerated from them (Ahmed, 20 Dec 2026).
//
// The list is docs/data/catalogue-brand-corrections-2026-12-20.tsv: 36 corrections, 8 rows the agent deliberately did
// not change, and 4 it wants decided. This script applies the 36, leaves the other 12 exactly as they are, and says so
// by name. A row whose brand no longer matches `brand_today` fails instead of being overwritten: the list describes the
// catalogue it was written against, and a silent overwrite is how a correction lands on the wrong product.
//
// Usage: node scripts/apply-brand-corrections-2026-12-20.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const LIST = 'docs/data/catalogue-brand-corrections-2026-12-20.tsv'
const CHECK = process.argv.includes('--check')

const text = fs.readFileSync(path.join(root, LIST), 'utf8')
const rows = text
  .split('\n')
  .filter(line => line.trim() && !line.startsWith('#'))
  .map(line => line.split('\t'))
const header = rows.shift()
const col = name => header.indexOf(name)
const at = { barcode: col('barcode'), today: col('brand_today'), fixed: col('brand_corrected'), file: col('file') }
if (Object.values(at).some(i => i < 0)) {
  console.error('apply-brand-corrections: the list is missing a column')
  process.exit(1)
}

const fixes = []
const skipped = []
for (const row of rows) {
  const corrected = row[at.fixed].trim()
  if (corrected.startsWith('(no change)') || corrected.startsWith('(decide')) skipped.push({ barcode: row[at.barcode], today: row[at.today], why: corrected })
  else fixes.push({ barcode: row[at.barcode], today: row[at.today], corrected, file: row[at.file] })
}

const byFile = new Map()
for (const fix of fixes) {
  if (!byFile.has(fix.file)) byFile.set(fix.file, [])
  byFile.get(fix.file).push(fix)
}

let applied = 0
const mismatched = []
for (const [file, list] of byFile) {
  const full = path.join(root, 'src/data', file)
  const source = fs.readFileSync(full, 'utf8')
  // Write the file back in the shape it arrived in: two of these are one line per row and one is pretty-printed, and a
  // correction that reformats 50,000 lines buries the 36 that changed (Ahmed, 20 Dec 2026).
  const pretty = /\n  \{/.test(source.slice(0, 400))
  const data = JSON.parse(source)
  const index = new Map(data.map(row => [String(row.gtin || ''), row]))
  for (const fix of list) {
    const row = index.get(fix.barcode)
    if (!row) { mismatched.push(`${fix.barcode}: not in ${file}`); continue }
    if (String(row.brand || '') !== fix.today) {
      mismatched.push(`${fix.barcode}: ${file} says «${row.brand}», the list says «${fix.today}»`)
      continue
    }
    row.brand = fix.corrected
    applied++
  }
  if (!CHECK) fs.writeFileSync(full, JSON.stringify(data, null, pretty ? 2 : 0) + '\n')
}

const manifest = {
  list: LIST,
  listSha256: createHash('sha256').update(text).digest('hex'),
  rows: rows.length,
  applied,
  skipped: skipped.length,
  skippedRows: skipped,
  mismatched,
  byFile: Object.fromEntries([...byFile].map(([file, list]) => [file, list.length])),
}
const out = path.join(root, 'docs/data/catalogue-brand-corrections-2026-12-20.applied.json')
if (!CHECK) fs.writeFileSync(out, JSON.stringify(manifest, null, 2) + '\n')

console.log(`list ${manifest.listSha256.slice(0, 12)} · ${manifest.rows} rows · applied ${applied} · skipped ${skipped.length}`)
for (const [file, count] of Object.entries(manifest.byFile)) console.log(`  ${file}: ${count}`)
for (const line of mismatched) console.error('  MISMATCH ' + line)
if (mismatched.length) process.exit(1)
