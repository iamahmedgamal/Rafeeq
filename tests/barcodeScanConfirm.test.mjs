// Ahmed, build 416: «امسح الباركود... انا ما لحقتش والله ما لحق يقرا» and «انا مش عايز اكتب... ليه ما فيش ابلاغ عنه على طول».
// Two rules now: a scan is held on screen and confirmed before anything is looked up, and an unknown
// barcode is reported by itself - the number alone - with the card printing what that send returned.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { nextScanHold, SCAN_STEADY_READS } from '../src/utils/scanHold.js'
import { reportBarcodeMiss, readSentMisses } from '../src/utils/barcodeMiss.js'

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
  assert.match(dir, /const acceptScan=code=>\{[\s\S]{0,200}setSearch\(String\(code\)\)/)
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
