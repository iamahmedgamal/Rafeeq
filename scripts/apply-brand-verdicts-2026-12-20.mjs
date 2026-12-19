// Applies the 20 Dec 2026 brand/verdict batch to the product catalogue.
//
// Inputs (committed under docs/data/products-final-2026-12-20/, exactly as the boycott agent handed them over):
//   brand-patch.json  1795 entries: barcode -> brand
//   verdicts.tsv      1795 rows: barcode, name, brand, verdict (clear | boycott), basis
//   removed.txt       975 rows: barcode | name | reason
//   out-of-scope.txt   91 rows: barcode | name | reason (medicine, out of the boycott's scope)
//
// What it does, and nothing else:
//   - sets `brand` on the row that carries the barcode, and clears `brandMissing` when the row had it;
//   - sets `verdict` and `verdictBasis` from the batch. The catalogue's own vocabulary is `yes` (boycotted) and
//     `no` (cleared): src/utils/products.js currentProductClassification() reads exactly those two strings and
//     nothing else, and the seed's 375 rows already speak it. So boycott -> yes and clear -> no; a literal
//     'boycott' would fall through that reader and show as unknown;
//   - removes the 975 + 91 rows from the catalogue, and writes every one of them with its reason into
//     open-data-archive/products-removed-2026-12-20.json, so no row disappears without a trace;
//   - keeps each file's own formatting: the two GS1 extracts are compact JSON, the Open Food Facts extract is
//     pretty-printed with two spaces. The share-alike copy of that last one is rewritten byte for byte.
//
// Barcodes match on the digits, not on the string: the batch writes 13-digit codes and the catalogue stores the
// same number zero-padded to 14. Measured on this batch: 1795 of 1795 brands match only after the leading zeros
// are stripped, and 1065 of 1066 removals.
//
// Usage: node scripts/apply-brand-verdicts-2026-12-20.mjs [--check]
//   --check  report the counts and write nothing.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const batch = path.join(root, 'docs/data/products-final-2026-12-20')
const check = process.argv.includes('--check')

const FILES = [
  { file: 'src/data/productsOffEgypt.json', pretty: false },
  { file: 'src/data/productsOffEgypt622.json', pretty: false },
  { file: 'src/data/productsOpenFoodFacts.json', pretty: true },
]

// The barcode as digits: leading zeros are padding, never identity.
const digits = value => String(value ?? '').replace(/\D/g, '').replace(/^0+/, '')
// The catalogue's verdict vocabulary, from src/utils/products.js currentProductClassification().
const VERDICT = { boycott: 'yes', clear: 'no' }

const readLines = file => readFileSync(path.join(batch, file), 'utf8')
  .split('\n')
  .map(line => line.trim())
  .filter(line => line && !line.startsWith('#'))
  .map(line => {
    const [barcode, name, ...rest] = line.split('|').map(part => part.trim())
    return { barcode: digits(barcode), name, reason: rest.join(' | ') }
  })

const patch = JSON.parse(readFileSync(path.join(batch, 'brand-patch.json'), 'utf8'))
const brands = new Map()
for (const [barcode, brand] of Object.entries(patch)) {
  const key = digits(barcode)
  if (!key || !brand) continue
  brands.set(key, String(brand).trim())
}

const verdicts = new Map()
for (const line of readFileSync(path.join(batch, 'verdicts.tsv'), 'utf8').split('\n').slice(1)) {
  if (!line.trim()) continue
  const [barcode, name, brand, verdict, ...basis] = line.split('\t')
  const key = digits(barcode)
  if (!key) continue
  const mapped = VERDICT[String(verdict || '').trim().toLowerCase()]
  if (!mapped) throw new Error(`unknown verdict «${verdict}» for ${barcode}`)
  verdicts.set(key, { verdict: mapped, basis: basis.join(' ').trim(), name: (name || '').trim(), brand: (brand || '').trim() })
}

const removals = new Map()
for (const row of readLines('removed.txt')) if (row.barcode) removals.set(row.barcode, { ...row, list: 'removed' })
for (const row of readLines('out-of-scope.txt')) if (row.barcode) removals.set(row.barcode, { ...row, list: 'out-of-scope' })

const report = { files: [], brandsApplied: 0, verdictsApplied: 0, removed: [], kept: 0 }
const usedBrands = new Set()
const usedVerdicts = new Set()
const usedRemovals = new Set()

for (const { file, pretty } of FILES) {
  const full = path.join(root, file)
  const rows = JSON.parse(readFileSync(full, 'utf8'))
  const before = rows.length
  const kept = []
  for (const row of rows) {
    const key = digits(row.gtin)
    const removal = key ? removals.get(key) : null
    if (removal) {
      usedRemovals.add(key)
      report.removed.push({
        gtin: row.gtin,
        name: row.name || '',
        nameEn: row.nameEn || '',
        brand: row.brand || '',
        list: removal.list,
        reason: removal.reason,
        source: row.source || '',
        verifiedAt: row.verifiedAt || '',
        from: path.basename(file),
      })
      continue
    }
    const next = { ...row }
    const brand = key ? brands.get(key) : null
    if (brand) {
      usedBrands.add(key)
      next.brand = brand
      delete next.brandMissing
    }
    const ruling = key ? verdicts.get(key) : null
    if (ruling) {
      usedVerdicts.add(key)
      next.verdict = ruling.verdict
      // `classification` stays `unknown` on purpose. src/utils/products.js normalizeProduct() drops any row whose
      // classification is not `unknown` unless it also carries a campaign, a reason and an https campaign source -
      // none of which this batch supplies per row - so writing `reviewed` here would delete the row from the
      // catalogue instead of ruling on it. The verdict rides beside it and currentProductClassification() reads it
      // first, so the card shows the ruling while the row stays valid.
      if (ruling.basis) next.verdictBasis = ruling.basis
    }
    kept.push(next)
  }
  report.files.push({ file, before, after: kept.length, removed: before - kept.length })
  report.kept += kept.length
  // Both shapes end with a newline: the two GS1 extracts are one compact line, the Open Food Facts extract is
  // indented by two spaces. Round-tripping an untouched file reproduces its bytes exactly.
  if (!check) writeFileSync(full, (pretty ? JSON.stringify(kept, null, 2) : JSON.stringify(kept)) + '\n')
}

// Every row the batch names has to land somewhere: a row that matched nothing is a barcode the catalogue does not
// carry, and it is named rather than dropped quietly.
report.brandsApplied = usedBrands.size
report.verdictsApplied = usedVerdicts.size
report.removalsMatched = usedRemovals.size
report.brandsUnmatched = [...brands.keys()].filter(key => !usedBrands.has(key))
report.verdictsUnmatched = [...verdicts.keys()].filter(key => !usedVerdicts.has(key))
report.removalsUnmatched = [...removals.keys()].filter(key => !usedRemovals.has(key))

// The archive: one row per removal, with the reason it was given. The catalogue keeps no silent deletion.
const archive = {
  what: 'Product rows removed from the catalogue on 20 Dec 2026, with the reason each one was removed.',
  batch: 'docs/data/products-final-2026-12-20',
  removedAt: '2026-12-20',
  counts: { removed: report.removed.filter(row => row.list === 'removed').length, outOfScope: report.removed.filter(row => row.list === 'out-of-scope').length },
  rows: report.removed,
}
if (!check) writeFileSync(path.join(root, 'open-data-archive/products-removed-2026-12-20.json'), JSON.stringify(archive, null, 1) + '\n')

// The Open Food Facts extract is share-alike, and open-data-archive holds the byte copy the licence needs.
if (!check) {
  writeFileSync(path.join(root, 'open-data-archive/egypt-products-open-food-facts.json'), readFileSync(path.join(root, 'src/data/productsOpenFoodFacts.json')))
}

console.log(JSON.stringify({
  files: report.files,
  kept: report.kept,
  brandsApplied: report.brandsApplied,
  brandsUnmatched: report.brandsUnmatched.length,
  verdictsApplied: report.verdictsApplied,
  verdictsUnmatched: report.verdictsUnmatched.length,
  removals: report.removed.length,
  removalsMatched: report.removalsMatched,
  removalsUnmatched: report.removalsUnmatched.length,
  sampleUnmatched: report.brandsUnmatched.slice(0, 5),
  archived: existsSync(path.join(root, 'open-data-archive/products-removed-2026-12-20.json')),
}, null, 1))
