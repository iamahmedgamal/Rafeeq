// The last batch of the boycott pass (20 Dec 2026): 28 rows take a brand and a verdict, 31 brandless rows leave.
//
// Inputs, in docs/data/products-final-2026-12-20/:
//   verdict-patch-3.json  28 entries: barcode -> { brand, verdict } (boycott | clear)
//   removed-3.txt         31 rows: barcode | name | reason
//
// Same vocabulary and the same record-keeping as the two batches before it: boycott -> verdict yes, clear -> verdict
// no, the basis names the batch file, and every removed row is written to an archive with its reason.
//
// Usage: node scripts/apply-verdict-patch-3-2026-12-20.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const batchDir = 'docs/data/products-final-2026-12-20'
const check = process.argv.includes('--check')
const BASIS = 'مطابقة العلامة على مرجع العلامات — الدفعة التالتة ٢٠ ديسمبر (docs/data/products-final-2026-12-20/verdict-patch-3.json)'
const FILES = [
  { file: 'src/data/productsOffEgypt.json', pretty: false },
  { file: 'src/data/productsOffEgypt622.json', pretty: false },
  { file: 'src/data/productsOpenFoodFacts.json', pretty: true },
]
const digits = value => String(value ?? '').replace(/\D/g, '').replace(/^0+/, '')
const VERDICT = { boycott: 'yes', clear: 'no' }

const patch = new Map()
for (const [barcode, entry] of Object.entries(JSON.parse(readFileSync(path.join(root, batchDir, 'verdict-patch-3.json'), 'utf8')))) {
  const key = digits(barcode)
  const verdict = VERDICT[String(entry?.verdict || '').toLowerCase()]
  if (!key || !verdict) throw new Error(`bad entry for ${barcode}`)
  patch.set(key, { verdict, brand: String(entry.brand || '').trim() })
}

const removals = new Map()
for (const line of readFileSync(path.join(root, batchDir, 'removed-3.txt'), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue
  const [barcode, name, ...reason] = line.split('|').map(part => part.trim())
  const key = digits(barcode)
  if (key) removals.set(key, { barcode, name, reason: reason.join(' | ') })
}

const usedPatch = new Set()
const usedRemovals = new Set()
const removed = []
const report = { files: [], verdictsSet: 0, brandsSet: 0 }
for (const { file, pretty } of FILES) {
  const full = path.join(root, file)
  const rows = JSON.parse(readFileSync(full, 'utf8'))
  const kept = []
  for (const row of rows) {
    const key = digits(row.gtin)
    const removal = key ? removals.get(key) : null
    if (removal) {
      usedRemovals.add(key)
      removed.push({ gtin: row.gtin, name: row.name || '', nameEn: row.nameEn || '', brand: row.brand || '', reason: removal.reason, source: row.source || '', verifiedAt: row.verifiedAt || '', from: path.basename(file) })
      continue
    }
    const hit = key ? patch.get(key) : null
    if (!hit) { kept.push(row); continue }
    usedPatch.add(key)
    const out = { ...row }
    if (hit.brand) { out.brand = hit.brand; delete out.brandMissing; report.brandsSet++ }
    out.verdict = hit.verdict
    out.verdictBasis = BASIS
    report.verdictsSet++
    kept.push(out)
  }
  report.files.push({ file, before: rows.length, after: kept.length })
  if (!check) writeFileSync(full, (pretty ? JSON.stringify(kept, null, 2) : JSON.stringify(kept)) + '\n')
}

if (!check) {
  writeFileSync(path.join(root, 'open-data-archive/products-removed-2026-12-20-brandless.json'), JSON.stringify({
    what: 'The brandless rows removed from the catalogue on 20 Dec 2026, with the reason each one was removed.',
    batch: `${batchDir}/removed-3.txt`,
    removedAt: '2026-12-20',
    counts: { removed: removed.length },
    rows: removed,
  }, null, 1) + '\n')
  writeFileSync(path.join(root, 'open-data-archive/egypt-products-open-food-facts.json'), readFileSync(path.join(root, 'src/data/productsOpenFoodFacts.json')))
}

console.log(JSON.stringify({
  patchEntries: patch.size,
  patchApplied: usedPatch.size,
  patchUnmatched: [...patch.keys()].filter(key => !usedPatch.has(key)).length,
  verdictsSet: report.verdictsSet,
  brandsSet: report.brandsSet,
  removalsListed: removals.size,
  removalsMatched: usedRemovals.size,
  removalsUnmatched: [...removals.keys()].filter(key => !usedRemovals.has(key)).length,
  rowsRemoved: removed.length,
  files: report.files,
}, null, 1))
