// Applies the second verdict batch (20 Dec 2026) to the product catalogue.
//
// Input: docs/data/products-final-2026-12-20/verdict-patch-2.json - 3,516 entries of barcode -> { brand, verdict },
// verdict being boycott or clear. Nothing is removed in this batch; it only rules on rows that are already here.
//
// The catalogue's vocabulary is yes (boycotted) and no (cleared) - src/utils/products.js
// currentProductClassification() reads exactly those two strings - so boycott -> yes and clear -> no.
//
// The batch carries no per-row basis text, so the row records where the ruling came from instead: the batch file, its
// date and the method (the brand matched against the brand reference). A verdict with no record of where it came from
// is what the catalogue refuses to print.
//
// Usage: node scripts/apply-verdict-patch-2-2026-12-20.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const batchPath = 'docs/data/products-final-2026-12-20/verdict-patch-2.json'
const check = process.argv.includes('--check')
const BASIS = 'مطابقة العلامة على مرجع العلامات — الدفعة التانية ٢٠ ديسمبر (docs/data/products-final-2026-12-20/verdict-patch-2.json)'

const FILES = [
  { file: 'src/data/productsOffEgypt.json', pretty: false },
  { file: 'src/data/productsOffEgypt622.json', pretty: false },
  { file: 'src/data/productsOpenFoodFacts.json', pretty: true },
]
const digits = value => String(value ?? '').replace(/\D/g, '').replace(/^0+/, '')
const VERDICT = { boycott: 'yes', clear: 'no' }

const patch = new Map()
for (const [barcode, entry] of Object.entries(JSON.parse(readFileSync(path.join(root, batchPath), 'utf8')))) {
  const key = digits(barcode)
  const verdict = VERDICT[String(entry?.verdict || '').toLowerCase()]
  if (!key || !verdict) throw new Error(`bad entry for ${barcode}: ${JSON.stringify(entry)}`)
  patch.set(key, { verdict, brand: String(entry.brand || '').trim() })
}

const used = new Set()
const report = { files: [], brandsSet: 0, verdictsSet: 0 }
for (const { file, pretty } of FILES) {
  const full = path.join(root, file)
  const rows = JSON.parse(readFileSync(full, 'utf8'))
  const next = rows.map(row => {
    const key = digits(row.gtin)
    const hit = key ? patch.get(key) : null
    if (!hit) return row
    used.add(key)
    const out = { ...row }
    if (hit.brand) { out.brand = hit.brand; delete out.brandMissing; report.brandsSet++ }
    out.verdict = hit.verdict
    out.verdictBasis = BASIS
    report.verdictsSet++
    return out
  })
  report.files.push({ file, rows: rows.length, changed: next.filter((row, index) => row !== rows[index]).length })
  if (!check) writeFileSync(full, (pretty ? JSON.stringify(next, null, 2) : JSON.stringify(next)) + '\n')
}
console.log(JSON.stringify({
  entries: patch.size,
  applied: used.size,
  unmatched: [...patch.keys()].filter(key => !used.has(key)).length,
  verdictsSet: report.verdictsSet,
  brandsSet: report.brandsSet,
  files: report.files,
}, null, 1))
