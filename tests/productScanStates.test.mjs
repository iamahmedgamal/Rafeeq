// The scan result printed the whole record twice: 25 text blocks on the page and 9 more in the sheet
// that opens over it, and the same standalone uncertainty sentence for anything unknown.
// Three states now: a real verdict, a brand-level record, and no record at all.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const dir = readFileSync(new URL('../src/components/ProductsDirectory.jsx', import.meta.url), 'utf8')
const sheet = readFileSync(new URL('../src/components/ProductSheet.jsx', import.meta.url), 'utf8')

test('the scan card prints the barcode line and the state, and drops the alternatives', () => {
  assert.match(dir, /\(repeatedName\|\|scanView\)&&barcodeDigits&&/)
  assert.match(dir, /\{!scanView&&classification!=='unknown'&&!!alternativesFor\(row\)\.items\.length&&/)
})

// exact is always the padded GTIN-14 (codeFromScan pads to 14), so the line prints displayBarcode(exact).
test('a brand-level record prints its own barcode line above the brand caveat', () => {
  assert.match(dir, /\{exact&&brandHit&&<p className="text-xs font-medium[^>]*>\{tr\('باركود ','Barcode '\)\}<bdi>\{displayBarcode\(exact\)\}<\/bdi><\/p>\}/)
  assert.match(dir, /\{exact&&brandHit&&<p[^>]*>\{tr\('ده سجل على مستوى العلامة، مش منتج بعينه\.'/)
})

test('a brand-level verdict carries its own source link, in the shape a real verdict uses', () => {
  assert.match(dir, /\{exact&&brandHit&&isValidHttpsUrl\(brandHit\.source\)&&<div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs"><a className=\{link\} href=\{brandHit\.source\}/)
})

test('the uncertainty sentence belongs to the state with no verdict, not to every unknown', () => {
  assert.match(dir, /\{exact&&!brandHit&&<p[^>]*>\{tr\('ده مش معناه إنه مش مقاطعة\.'/)
  assert.ok(!dir.includes("brandHit?tr('ده سجل على مستوى العلامة"))
})

test('the three states stay apart: brand-only keeps the not-added line, no-record does not', () => {
  assert.match(dir, /\{exact&&brandHit&&<p[^>]*>\{tr\(tx\('products-not-added'\)/)
  assert.ok(!dir.includes("{exact&&!brandHit&&<p className=\"text-xs font-semibold text-slate-600 dark:text-slate-300\">{tr(tx('products-not-added')"))
})

test('the sheet that opens over a scan drops the reason and alternatives blocks', () => {
  assert.match(sheet, /sharing, scan = false \}\)/)
  assert.match(sheet, /\{!scan && classification !== 'unknown' && \(row\.campaign \|\| row\.reason\)/)
  assert.match(sheet, /\{!scan && classification !== 'unknown' && !!alternativesFor\(row\)\.items\.length/)
  assert.match(sheet, /\{scan && barcodeText &&/)
  assert.ok(!sheet.includes('const facts = ['))
})
