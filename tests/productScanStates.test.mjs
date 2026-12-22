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
  assert.match(dir, /\{exact&&<p className="text-xs font-medium[^>]*>\{tr\('باركود ','Barcode '\)\}<bdi>\{displayBarcode\(exact\)\}<\/bdi><\/p>\}/)
  // The brand caveat is the same line as the not-added note now: one sentence, and no second caveat under it.
  assert.ok(!dir.includes("{exact&&brandHit&&<p className=\"text-xs font-semibold text-slate-600 dark:text-slate-300\">{tr('ده سجل على مستوى العلامة"))
})

test('a brand-level verdict keeps its source, on the sources page instead of the card', () => {
  // 10 Dec 2026 (Ahmed, item 13): the card and the sheet stopped printing the brand source link; the source is still
  // read for its name and is listed with its day on the sources page. The test holds both ends, so a source that is
  // dropped instead of moved still fails.
  assert.ok(!dir.includes('href={brandHit.source}'), 'the scan card prints no brand source link any more')
  assert.match(sheet, /const brandHost = \(\(\) => \{ try \{ return new URL\(brandSource\)\.hostname/, 'the source is still read for its name')
  assert.ok(!sheet.includes('href={brandSource}'), 'and the sheet prints no link of its own')
  const sourcesPage = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
  assert.match(sourcesPage, /data-testid="sources-brand-list"/, 'the sources page lists brands')
  assert.match(sourcesPage, /<bdi dir="ltr">\{hostOf\(r\.url\)\}<\/bdi>/, 'with the source name and not the word «المصدر»')
  // The day follows the screen language now, so the assertion asks that the row's own read date is printed rather
  // than one exact spelling of the call (22 Dec 2026).
  assert.match(sourcesPage, /r\.read \? arDate\(r\.read(?:, lang)?\)/, 'and the day it was read')
})

test('a product with no verdict carries no boycott sentence at all', () => {
  // Re-pinned 19 Dec 2026 on the owner's decision: a card with no verdict prints nothing about boycotting — no badge
  // and no hedging sentence. «ده مش معناه إنه مش مقاطعة» read as an apology drawn on an empty space, and the one place
  // that explains what a missing verdict means is the «عن البيانات» panel, which still says it.
  assert.doesNotMatch(dir, /ده مش معناه إنه مش مقاطعة/)
  assert.match(dir, /واللي من غير حكم مش حكم بالمقاطعة ولا بعدمها/)
  assert.ok(!dir.includes("brandHit?tr('ده سجل على مستوى العلامة"))
})

test('the three states stay apart: brand-only keeps the not-added line, no-record does not', () => {
  assert.match(dir, /\{exact&&brandHit&&<p[^>]*>\{tr\(tx\('products-not-added'\)/)
  assert.ok(!dir.includes("{exact&&!brandHit&&<p className=\"text-xs font-semibold text-slate-600 dark:text-slate-300\">{tr(tx('products-not-added')"))
})

test('the sheet that opens over a scan drops the reason and alternatives blocks', () => {
  assert.match(sheet, /sharing, scan = false, onReport = reportBarcodeMiss \}\)/)
  assert.match(sheet, /\{!scan && classification !== 'unknown' && \(row\.campaign \|\| row\.reason\)/)
  assert.match(sheet, /\{!scan && classification !== 'unknown' && !!alternativesFor\(row\)\.items\.length/)
  assert.match(sheet, /\{scan && barcodeText &&/)
  assert.ok(!sheet.includes('const facts = ['))
})

test('the chip names the brand as its subject, and an unruled brand gets no verdict chip', () => {
  assert.match(dir, /const brandRuled = !!brandHit && brandHitVerdict\.tone !== 'unknown' && !brandHitVerdict\.needsReview/)
  assert.match(dir, /'العلامة '\+brandHitVerdict\.ar/)
  assert.match(dir, /brandRuled\?BRAND_STATUS_TONES\[brandHitVerdict\.tone\]:label\.unknown\[2\]/)
})

test('the source name is printed from the source host, never as the word «المصدر»', () => {
  // 10 Dec 2026 (Ahmed, item 13): the name is printed by the sheet and the sources page now; both derive it from the
  // source host rather than printing a bare word.
  assert.ok(sheet.includes("new URL(brandSource).hostname.replace(/^www\\./, '')"), 'the source name comes from the source host')
  const sourcesPage = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
  assert.match(sourcesPage, /<bdi dir="ltr">\{hostOf\(r\.url\)\}<\/bdi>/, 'the sources page prints the host, not the word «المصدر»')
})

test('each prefix and its count is one unbreakable box', () => {
  assert.match(dir, /<span key=\{prefix\} className="inline-block whitespace-nowrap" dir="ltr">/)
})

test('the card heading is words, and the number prints once, in the barcode line', () => {
  assert.match(dir, /\{exact\?\(brandHit\?brandHit\.brand:tr\('منتج غير معروف','Unknown product'\)\)/)
  assert.ok(!dir.includes("{exact?(brandHit?brandHit.brand:displayBarcode(exact))"))
})

test('a wrapped prefix list never starts a line with the separator', () => {
  // The separator rides inside the item's box, with a non-breaking space after it so it never touches the next number.
  assert.ok(dir.includes("، "), 'the separator carries a space, so it never touches the next number')
})
