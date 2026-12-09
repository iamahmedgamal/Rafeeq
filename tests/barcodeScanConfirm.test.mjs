// Ahmed, build 416: «امسح الباركود... انا ما لحقتش والله ما لحق يقرا» and «انا مش عايز اكتب... ليه ما فيش ابلاغ عنه على طول».
// Two rules now: a scan is held on screen and confirmed before anything is looked up, and an unknown
// barcode is reported by itself - the number alone - with the card printing what that send returned.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { nextScanHold, scanDelay, SCAN_CONFIRM_MIN_GAP_MS, SCAN_DELAY_NATIVE, SCAN_DELAY_WASM, SCAN_STEADY_READS } from '../src/utils/scanHold.js'
import { reportBarcodeMiss, readSentMisses } from '../src/utils/barcodeMiss.js'
import { displayBarcode, gs1CountryHint } from '../src/utils/products.js'
import * as products from '../src/utils/products.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const store = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) } }

test('one frame is a guess, two matching frames are a scan', () => {
  assert.equal(SCAN_STEADY_READS, 2)
  const first = nextScanHold(null, '04015400439110')
  assert.deepEqual(first, { code: '04015400439110', reads: 1, steady: false })
  assert.deepEqual(nextScanHold(first, '04015400439110'), { code: '04015400439110', reads: 2, steady: true })
})

test('a different code replaces the held one instead of adding to its count', () => {
  const first = nextScanHold(null, '04015400439110')
  assert.deepEqual(nextScanHold(first, '6221031325007'), { code: '6221031325007', reads: 1, steady: false })
})

test('an empty read never becomes a held code and never clears the one already held', () => {
  assert.equal(nextScanHold(null, ''), null)
  assert.equal(nextScanHold(null, null), null)
  const held = nextScanHold(null, '04015400439110')
  assert.deepEqual(nextScanHold(held, ''), held)
})

test('the camera reads until the code is steady and reports every read to the screen', () => {
  const scanner = read('src/utils/productScanner.js')
  assert.match(scanner, /steadyReads = SCAN_STEADY_READS/)
  assert.match(scanner, /hold=nextScanHold\(hold,code,\{required:steadyReads\}\)/)
  assert.match(scanner, /onCandidate\(hold\.code,hold\.reads\)/)
  assert.match(scanner, /if\(hold\.steady\)\{stop\(\);onResult\(hold\.code\);return\}/)
  assert.doesNotMatch(scanner, /if\(code\)\{stop\(\);onResult\(code\);return\}/)
})

test('the scan screen holds the digits it read and looks nothing up until the person confirms', () => {
  const dir = read('src/components/ProductsDirectory.jsx')
  assert.match(dir, /\{scanHold&&<div/)
  assert.match(dir, /onClick=\{\(\)=>acceptScan\(scanHold\.code\)\}/)
  assert.match(dir, /setScanHold\(current=>nextScanHold\(current,code\)\)/)
  assert.match(dir, /const acceptScan=code=>\{[\s\S]{0,200}setSearch\(displayBarcode\(code\)\)/)
  // the camera path no longer pushes the code into the search on its own
  assert.doesNotMatch(dir, /const finish=\(message,code=''\)=>/)
  assert.doesNotMatch(dir, /code=>finish\(code\?'':tx\('products-code-unknown'\),code\)/)
})

test('an unknown barcode is reported by itself, and the card prints what that send returned', () => {
  const dir = read('src/components/ProductsDirectory.jsx')
  // the send happens on lookup: the number alone, no form and no button to press
  assert.match(dir, /if\(local\|\|!validMissCode\(exact\)\)return[\s\S]{0,160}reportBarcodeMiss\(exact\)/)
  assert.match(dir, /products-report-sent/)
  assert.match(dir, /products-report-already/)
  assert.match(dir, /products-report-signin/)
  // the one action left on a sent card is the opt-in notification, then the optional details form
  assert.match(dir, /className=\{btnMain\} disabled=\{watchState==='sending'\} onClick=\{watchUnknown\}/)
  assert.match(dir, /products-add-data/)
  // no report button, and no unconditional "it was sent" line
  assert.doesNotMatch(dir, /tx\('products-report'\)/)
  assert.doesNotMatch(dir, /اتبعت رقم الباركود بس للمراجعة/)
})

test('an account is offered where the report cannot go without one', () => {
  const dir = read('src/components/ProductsDirectory.jsx')
  assert.match(dir, /onClick=\{signInForReport\}/)
  assert.match(dir, /await import\('\.\.\/utils\/googleAuth'\)/)
  assert.match(dir, /products-report-signin-cta/)
})

test('the two scan buttons share one row at equal width instead of stacking ragged at 320', () => {
  const dir = read('src/components/ProductsDirectory.jsx')
  assert.match(dir, /<div className="grid grid-cols-2 gap-2">\s*<button className="rf-tap flex min-h-11 w-full items-center justify-center rounded-xl bg-brand/)
  assert.match(dir, /rf-tap min-h-11 w-full rounded-xl border border-line px-2 py-2 text-center text-xs font-bold leading-tight text-brand/)
})

test('an anonymous session is asked to sign in instead of being told the barcode went', async () => {
  const storage = store()
  assert.equal(await reportBarcodeMiss('6221007007050', { storage, getUser: async () => ({ isAnonymous: true }) }), 'signin')
  assert.equal(await reportBarcodeMiss('6221007007050', { storage, getUser: async () => null }), 'signin')
  assert.deepEqual(readSentMisses(storage), [])
})

test('the number on screen is the number on the pack, not the padded GTIN-14', () => {
  assert.equal(displayBarcode('04015400439110'), '4015400439110')
  assert.equal(displayBarcode('06221031325007'), '6221031325007')
  assert.equal(displayBarcode('6221031325007'), '6221031325007')
  assert.equal(displayBarcode('4015400439110'), '4015400439110')
  assert.equal(displayBarcode('0401540043911'), '0401540043911')
  assert.equal(displayBarcode(''), '')
  assert.equal(displayBarcode(null), '')
  const dir = read('src/components/ProductsDirectory.jsx')
  assert.match(dir, /\{displayBarcode\(scanHold\.code\)\}/)
  // The heading is words now, and the pack's number prints once, in the barcode line below it.
  assert.match(dir, /\{exact\?\(brandHit\?brandHit\.brand:tr\('منتج غير معروف','Unknown product'\)\)/)
  assert.match(dir, /<bdi>\{displayBarcode\(exact\)\}<\/bdi>/)
  assert.match(dir, /const barcodeDigits=displayBarcode\(row\.gtin\)/)
})

test('the country line reads the company prefix and only shows when there is no record', () => {
  assert.equal(gs1CountryHint('04015400439110').en, 'Germany')
  assert.equal(gs1CountryHint('04015400439110').ar, 'ألمانيا')
  assert.equal(gs1CountryHint('4015400439110').code, '40')
  assert.equal(gs1CountryHint('6221031325007').code, '622')
  assert.equal(gs1CountryHint(''), null)
  assert.equal(gs1CountryHint('123'), null)
  const dir = read('src/components/ProductsDirectory.jsx')
  assert.match(dir, /const gs1Hint = useMemo\(\(\) => exact \? gs1CountryHint\(exact\) : null, \[exact\]\)/)
  assert.match(dir, /\{exact&&!brandHit&&gs1Hint&&<p[^>]*>\{en\?'Barcode registered in '\+gs1Hint\.en:'الباركود ده مسجّل في '\+gs1Hint\.ar\}<\/p>\}/)
  // a record that already says something keeps the card's own line, and the hint never states a verdict
  for (const hint of ['ألمانيا','فرنسا','هولندا','المملكة المتحدة','سويسرا']) assert.doesNotMatch(hint, /مقاطعة|حلال|حرام/)
})

test('the pack number is only what is shown: lookups and the report still take the GTIN-14', () => {
  const { codeFromScan } = products
  assert.equal(codeFromScan(displayBarcode('04015400439110')), '04015400439110')
  assert.equal(codeFromScan(displayBarcode('6221031325007')), '06221031325007')
  assert.equal(displayBarcode(codeFromScan('04015400439110')), '4015400439110')
})

test('the second read waits for a frame that came after the first one', () => {
  assert.equal(scanDelay({ native: true }), SCAN_DELAY_NATIVE)
  assert.equal(scanDelay({ native: false }), SCAN_DELAY_WASM)
  // A camera frame lasts 33ms at 30fps. Anything shorter than that re-reads the frame that is already
  // on the sensor, which is one look counted twice, not a second look.
  assert.ok(SCAN_CONFIRM_MIN_GAP_MS > 33)
  // The chasing shortcut is gone for good: a caller that still passes it gets the ordinary pause, so a second
  // read can never come back at 0ms and count one camera frame as two looks.
  assert.equal(scanDelay({ native: true, chasing: true }), SCAN_DELAY_NATIVE)
  assert.equal(scanDelay({ chasing: true }), SCAN_DELAY_WASM)
})

test('a failed scan keeps the screen in the scan, with two ways back in', () => {
  const src = read('src/components/ProductsDirectory.jsx')
  assert.match(src, /scanMessage&&!camera&&!scanHold/, 'the retry buttons are not tied to a failed scan')
  assert.match(src, /tx\('products-scan-again'\)/, 'no scan-again button on the retry row')
  assert.match(src, /tx\('products-scan-from-image'\)/, 'no photo option on the retry row')
  assert.match(src, /keepCamera:true/, 'the no-barcode timeout closes the camera instead of staying in the scan')
})

test('the live directory reports an unknown barcode by itself, not only the bundled one', () => {
  const src = read('src/components/ProductsDirectory.jsx')
  const start = src.indexOf('else if (exact) offReady')
  const remote = src.slice(start, src.indexOf('return () => { current = false }', start))
  assert.ok(start > 0 && remote.length > 100, 'the live lookup branch is not where this test expects it')
  assert.match(remote, /reportBarcodeMiss\(exact\)/, 'the live path never reports the miss')
  assert.match(remote, /found===null&&validMissCode\(exact\)/, 'the live path reports without checking that no record was found')
})

test('a card with no ruling offers the report before anything was sent', () => {
  const src = read('src/components/ProductsDirectory.jsx')
  assert.match(src, /reportState===''&&<button[^>]*onClick=\{reportUnknown\}/, 'the card has no one-tap report')
})

// These review dates used to print as numbers while the rest of the app prints days in words. The assertions
// pinned the numbers; they now pin the words (9 Dec, Ahmed). What they check has not changed: the date is read from
// the right field and carries its label.
test('the brand card says when its source was read', () => {
  const src = read('src/components/ProductsDirectory.jsx')
  assert.match(src, /brandReviewedAt/, 'the card never shows when the brand row was last reviewed')
  assert.match(src, /arDate\(brandHit\?\.checkedAt/, 'the review date is not read from the brand row')
  assert.match(src, /Last reviewed|آخر مراجعة/, 'no label for the review date')
})

test('the product sheet says when its source was read, the same way the brand card does', () => {
  const src = read('src/components/ProductSheet.jsx')
  assert.match(src, /arDate\(row\.verifiedAt\)/, 'the sheet does not print the day the record was verified')
  assert.match(src, /Last reviewed |آخر مراجعة /, 'no label for the review date on the sheet')
})

test('the scanned product card says when its source was read', () => {
  const src = read('src/components/ProductsDirectory.jsx')
  const at = src.lastIndexOf('{scanView&&<div className="flex flex-wrap items-center')
  assert.ok(at > 0, 'the scanned card block is not where this test expects it')
  const block = src.slice(at, at + 1400)
  assert.match(block, /آخر مراجعة /, 'the scanned card prints a source with no review date')
  assert.match(block, /arDate\(row\.verifiedAt\)/, 'the review date is not read from the record')
})

test('the classification history labels its date in the same Egyptian order as the cards', () => {
  const src = read('src/components/PublicProductHistory.jsx')
  assert.match(src, /arDate\(productHistoryDate\(row\.at\)\)/, 'the history date is not shown in words')
  assert.match(src, /'التاريخ '|'Date '/, 'the history date carries no label')
})
