#!/usr/bin/env node
// The product catalogue the app reads, generated in one place.
//
// Until 20 December 2026 there were two catalogues and two rules. The site merged four files with `String(gtin)` as the
// identity; the app merged three different files with `BarcodeLogic.canonical` (`clean` then `padStart(14,'0')`). Same
// product, two answers: 5,698 rows on the site and 6,564 in the app, and a verdict stored on 375 seed rows that
// disagreed with the verdict the site actually shows on 5,323 of them. That is the defect this file removes: one
// generator, one identity, one verdict, written into the file the app reads (Ahmed, 20 Dec 2026).
//
// Identity is the barcode, zero-padded to 14 - the rule the app already used and the one that is right, because a
// barcode is the product. Inputs are the site's four sources plus the app's two Open Food Facts files, which carry
// 1,094 rows the site's copies do not; the union is the catalogue, so nothing a source has is dropped.
//
// The verdict is computed here, never read from the stored `classification` field: a brand with a row in the brand
// reference is `listed` (the row says it is boycotted) or `reviewed` (the row says it was checked and is clear), and a
// brand with no row is `unlisted` - not `reviewed`, because "we looked and it is fine" is a claim nobody made.
//
// Usage: node scripts/generate-app-products.mjs [--out public/data/products.json] [--check]
//   --check  compare against the file on disk and exit 1 on any difference, without writing
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'
import { BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'
import { findBrandReference, brandCardPresentation } from '../src/utils/brandPresentation.js'
import PRODUCT_BRAND_EXTRACTIONS from '../src/data/productBrandExtractions.json' with { type: 'json' }

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const arg = (name, fallback = '') => {
  const at = process.argv.indexOf(`--${name}`)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : fallback
}
const OUT = arg('out', 'public/data/products.json')
const CHECK = process.argv.includes('--check')
const APP_DATA = process.env.RAFEEQ_APP_DATA || '/tmp/Rafeeq-native/app/src/main/assets/data'
// Names the app already carries with a published source, keyed by gtin. The two repositories must show the same
// product the same way: on 21 Dec 2026 the site said «منتج بدون اسم» for four products the app had named, because the
// names lived only in the app's own catalogue. This overlay is that answer, and it never overwrites a name with nothing.
// Brand corrections the catalog agent verified against a published page, keyed by gtin: the row carried the wrong
// brand (دانجو is دانون, Beyti bee is بيتي, ريتاج is الريتاج), and a wrong brand is a wrong verdict. The correction is
// applied before the brand reference is looked up, so the verdict follows the right brand instead of the wrong one.
const BRAND_FIXES = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'src/data/productBrandFixes.json'), 'utf8')) } catch { return {} }
})()
const NAME_OVERLAY = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'src/data/productNameSources.json'), 'utf8')) } catch { return {} }
})()

// The product photos that used to sit under public/data/product-images are gone: Ahmed rejected them on 20 Dec 2026
// («جهينة تبقى لوجو جهينة، مش واحد ماسك علبة عصير»). The mark beside a product is the brand's logo from
// src/data/brandLogos.js, and a brand with no verified logo gets a letter square - never a substitute photo.
const ownImages = new Map()
const imageCounts = { own: 0, off: 0, none: 0 }

const sha = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'))

// A barcode is the same barcode in Arabic-Indic digits, with spaces, or without its padding.
const clean = value =>
  String(value || '')
    .replace(/[^0-9\u0660-\u0669\u06f0-\u06f9]/g, '')
    .replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x660))
    .replace(/[\u06f0-\u06f9]/g, c => String(c.charCodeAt(0) - 0x6f0))
const slug = value =>
  String(value || '')
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'unnamed'

// Every input, named, so the manifest can carry its hash. The app's seed is the site's seed (same 375 barcodes), so it
// is read once.
const inputs = []
const webFiles = ['productsOffEgypt.json', 'productsOffEgypt622.json', 'productsOpenFoodFacts.json']
const appFiles = ['productsOffEgypt.json', 'productsOffEgypt622.json']
const sources = [{ label: 'src/data/productsSeed.js', rows: EGYPT_PRODUCTS_SEED, hash: sha(path.join(root, 'src/data/productsSeed.js')) }]
for (const name of webFiles) {
  const file = path.join(root, 'src/data', name)
  sources.push({ label: `src/data/${name}`, rows: readJson(file), hash: sha(file) })
}
// A source that is not there is not a smaller catalogue, it is a catalogue nobody can vouch for: 14273 raw rows became
// 7866 when two app sources were missing and the generator skipped them without a word (23 Dec 2026). Missing inputs
// are collected here and stop the run below, where stopping is safe - an import must stay silent.
const missingSources = []
for (const name of appFiles) {
  const file = path.join(APP_DATA, name)
  if (!fs.existsSync(file)) { missingSources.push({ label: `app assets ${name}`, file }); continue }
  sources.push({ label: `app assets ${name}`, rows: readJson(file), hash: sha(file) })
}

// Seed first: it wins every field it already carries, exactly as the site's merge does. A later row only fills blanks.
const byKey = new Map()
const noBarcode = []
let raw = 0
for (const source of sources) {
  raw += source.rows.length
  for (const row of source.rows) {
    // No barcode, no key: a row the app cannot identify is a row two sources cannot be merged on. Counted, not dropped
    // quietly - `noBarcode` in the manifest names every one.
    const digits = clean(row.gtin)
    // A seed row with no barcode is still a product the catalogue has to answer for - Spiro Spathis, Corona, Bisco
    // Misr and eight more. It gets a name key and `identity: 'brand'`, so the screen can say it is a record about the
    // brand rather than a pack anyone scanned (Ahmed, 20 Dec 2026).
    const key = digits ? digits.padStart(14, '0') : 'name:' + slug(row.nameEn || row.name || '')
    if (!digits) noBarcode.push({ name: row.name || '', brand: row.brand || '', source: source.label, key })
    const existing = byKey.get(key)
    if (!existing) { byKey.set(key, { ...row }); continue }
    for (const [field, value] of Object.entries(row)) {
      if (field === 'gtin') continue
      if (existing[field] === undefined || existing[field] === null || existing[field] === '') existing[field] = value
    }
  }
}

const KIND = tier => BOYCOTT_TIERS[tier]?.kind || 'unknown'
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))
const https = value => (/^https:\/\//.test(String(value || '')) ? String(value) : '')
// A verdict that rests on the owner's own recorded decision rather than a published page. Named here, once.
// The basis is fixed by definition (Ahmed, 20 Dec 2026): a row resting on the owner's own recorded ruling is
// `decision`, and every other tier rests on a published https page, so it is `source`. Nothing else counts as a
// decision, and a listed row with no page never enters.
const DECISION_TIERS = new Set(['owner-ruling'])

const items = []
const counts = { listed: 0, reviewed: 0, unlisted: 0 }
const basis = { source: 0, decision: 0 }
let demoted = 0
const dropped = { noVerdict: 0, shortBarcodeNoVerdict: 0, codedName: 0 }
// A name that is a code is not a name. A bare barcode, a mixed digits-and-letters token like `3316993OH`, or an
// address reached the app as a product name and showed under the Arabic one, because the row's name field held the
// number the scanner reads. The native app reached the same rule (ProductLogic.isCodeLike) from the same report, and
// the two sides must agree, so the shape lives here and a test pins the examples both ways: V8, 7up and u5 are names.
export function isCodeLike(value) {
  const text = String(value || '').trim()
  if (!text) return false
  // One rule for both repositories (21 Dec 2026). A name is a code when it carries no Arabic letter AND is one of:
  // all digits; an address with no space in it; or a single token of 5+ characters with 2+ digits and 2+ letters and
  // no lowercase. The lowercase clause is what keeps 750ml a name, and the letter count keeps HYALO4 and B12 names.
  if (/[\u0600-\u06FF]/.test(text)) return false
  if (/^\d+$/.test(text)) return true
  if (/^[^\s@]*@[^\s@]*$/.test(text)) return true
  if (/\s/.test(text)) return false
  if (/[a-z]/.test(text)) return false
  if (text.length < 5) return false
  const digits = (text.match(/\d/g) || []).length
  const letters = (text.match(/[A-Za-z]/g) || []).length
  return digits >= 2 && letters >= 2
}
// An empty name is the honest answer: the app draws «منتج بدون اسم» rather than a barcode in the name's place.
const nameOf = value => {
  if (isCodeLike(value)) { dropped.codedName++; return '' }
  return String(value || '')
}
let repairedBarcodes = 0
// A UPC-A is the same number as an EAN-13 with a leading zero, so a 12-digit code with a valid check digit is repaired
// rather than thrown away: the digits a scanner reads do not change.
const upcValid = code => {
  if (code.length !== 12) return false
  let sum = 0
  for (let i = 0; i < 11; i++) sum += Number(code[i]) * (i % 2 ? 3 : 1)
  return (10 - (sum % 10)) % 10 === Number(code[11])
}
for (const row of byKey.values()) {
  const fix = BRAND_FIXES[clean(row.gtin).replace(/^0+/, '')]
  // 23 Dec 2026: a row with no brand carries one read out of its own name, reviewed row by row before it was written
  // (src/data/productBrandExtractions.json). It only fills an empty field - a brand the row already carries always wins -
  // and the row says so, because a verdict inherited from a brand is not a verdict from the row's own source page.
  const extracted = !row.brand && PRODUCT_BRAND_EXTRACTIONS[clean(row.gtin).replace(/^0+/, '')]
  const brand = String((fix && fix.brand) || extracted || row.brand || '')
  const reference = findBrandReference(brand)
  let classification = 'unlisted'
  if (reference) {
    const tone = brandCardPresentation(reference).tone
    const kind = KIND(reference.tier)
    if (tone === 'boycott' || kind === 'boycott' || kind === 'primary' || kind === 'press') classification = 'listed'
    else if (tone === 'clear' || kind === 'clear') classification = 'reviewed'
    else if (kind === 'identity') classification = 'unlisted'
    else dropped.noVerdict++
  }
  let barcode = clean(row.gtin).replace(/^0+/, '')
  if (upcValid(barcode)) { barcode = '0' + barcode; repairedBarcodes++ }
  const overlay = NAME_OVERLAY[barcode] || {}
  const item = {
    gtin: barcode || 'name:' + slug(row.nameEn || row.name || ''),
    identity: barcode ? 'barcode' : 'brand',
    name: nameOf(overlay.name || row.name),
    nameEn: nameOf(overlay.nameEn || overlay.name || row.nameEn || row.name),
    brand,
    classification,
  }
  if (fix && fix.source) item.brandFixSource = String(fix.source)
  const nameSource = overlay.nameSource || row.nameSource
  if (nameSource) item.nameSource = String(nameSource)
  if (row.parent) item.parent = String(row.parent)
  // A verdict is a claim either way, so both directions carry the page it stands on: a «مقاطعة» with no source and a
  // «مش مقاطعة» with no source are the same defect. Until 21 Dec 2026 only the listed rows carried one, so 78 products
  // showed a verdict with nothing behind it.
  if (classification !== 'unlisted') {
    const anySource = https(reference?.source)
    if (anySource) { item.source = anySource; item.verdictBasis = DECISION_TIERS.has(reference?.tier) ? 'decision' : 'source'; basis[item.verdictBasis]++ }
  }
  if (classification === 'listed') {
    // Every listed row carries the page it stands on, whatever its basis: a red «مقاطعة» with an empty sources sheet is
    // a verdict with nothing behind it, which is the thing this whole file exists to stop. A row whose brand has no
    // https page cannot be listed - it falls back to unlisted rather than shipping a claim with no source
    // (Ahmed, 20 Dec 2026).
    const source = https(reference?.source)
    if (!source) {
      classification = 'unlisted'
      demoted++
      delete item.verdictBasis
    } else {
      item.verdictBasis = DECISION_TIERS.has(reference?.tier) ? 'decision' : 'source'
      item.source = source
      basis[item.verdictBasis]++
    }
  }
  // A reviewed row carries no basis and no source: the spec asks for both on a listed row only, and a clearing row
  // that is not in any list needs no page to say so. Keeping the page here only made rows longer.
  const day = isDate(reference?.checkedAt) ? reference.checkedAt : isDate(row.verifiedAt) ? row.verifiedAt : ''
  if (day) item.verifiedAt = day
  // The state lives in the file: the screen reads `verdict`, and a reviewed row that does not carry «no» is a screen
  // that promises «not on the list» and can never show it (Ahmed, 20 Dec 2026).
  if (classification === 'listed') item.verdict = 'yes'
  else if (classification === 'reviewed') item.verdict = 'no'
  // Where a verdict came from a brand read out of the row's own name, the row says so instead of claiming a source page
  // of its own: the same verdict, a different thing to check when it is wrong.
  if (extracted) {
    item.brandExtractedFrom = 'name'
    if (item.verdictBasis) { basis[item.verdictBasis]--; item.verdictBasis = 'brand-inherited'; basis['brand-inherited'] = (basis['brand-inherited'] || 0) + 1 }
  }
  // A photo, in the order that was asked for: ours when we accepted one, otherwise the Open Food Facts photo the row
  // already carries, otherwise nothing at all. Ours never replaces an OFF photo the row already has.
  const key14 = barcode ? barcode.padStart(14, '0') : ''
  const ownImage = key14 ? ownImages.get(key14) : null
  const offImage = typeof row.imageUrl === 'string' && /^https:\/\//.test(row.imageUrl) ? row.imageUrl : null
  if (ownImage) { item.image = ownImage; imageCounts.own++ }
  else if (offImage) { item.image = offImage; imageCounts.off++ }
  else imageCounts.none++
  if (row.category) item.category = String(row.category)
  if (Array.isArray(row.alternatives) && row.alternatives.length) item.alternatives = row.alternatives
  // A code shorter than 13 digits is not a barcode a scanner reads. A short row that carries no verdict counts in the
  // catalogue and helps nobody, so it goes; a short row that carries a verdict stays, because deleting a verdict to
  // tidy a number is the wrong trade (Ahmed, 20 Dec 2026).
  if (item.identity === 'barcode' && String(item.gtin).length < 13 && classification === 'unlisted') { dropped.shortBarcodeNoVerdict++; continue }
  counts[classification]++
  items.push(item)
}

items.sort((a, b) => (a.gtin < b.gtin ? -1 : a.gtin > b.gtin ? 1 : 0))
const brandRecords = items.filter(item => item.identity === 'brand').length
const body = JSON.stringify({ items })
const rowBytes = items.map(item => Buffer.byteLength(JSON.stringify(item)))
const manifest = {
  file: OUT,
  generatedFrom: sources.map(s => ({ source: s.label, rows: s.rows.length, sha256: s.hash })),
  rawRows: raw,
  uniqueBarcodes: byKey.size,
  rows: items.length,
  counts,
  verdictBasis: basis,
  noVerdictDropped: dropped.noVerdict,
  shortBarcodeNoVerdictDropped: dropped.shortBarcodeNoVerdict,
  barcodesRepaired: repairedBarcodes,
  brandRecords,
  demotedWithoutSource: demoted,
  noBarcode: noBarcode.length,
  noBarcodeRows: noBarcode,
  bytes: Buffer.byteLength(body),
  largestRowBytes: Math.max(...rowBytes),
  sha256: createHash('sha256').update(body).digest('hex'),
}
const manifestPath = OUT.replace(/\.json$/, '.manifest.json')

// Raised 20 December 2026 from 6000 / 400: the row cap was an estimate, and the long rows are long because a
// published source URL carries percent-encoded Arabic. A verdict without its source is the defect we are fixing, so
// the reader moves, not the source (Ahmed, 20 Dec 2026).
const LIMITS = { rows: 7500, bytes: 2 * 1024 * 1024, rowBytes: 1200 }
const over = []
if (items.length > LIMITS.rows) over.push(`rows ${items.length} > ${LIMITS.rows}`)
if (manifest.bytes > LIMITS.bytes) over.push(`bytes ${manifest.bytes} > ${LIMITS.bytes}`)
if (manifest.largestRowBytes > LIMITS.rowBytes) over.push(`largest row ${manifest.largestRowBytes} > ${LIMITS.rowBytes}`)

// Nothing below runs when this file is imported: tests/productNameIsNotACode20261221.test.mjs imports isCodeLike, and
// the import itself used to rewrite public/data/products.json and its manifest from whatever sources that clone had.
// That is how a commit carried 7866 raw rows instead of 14273 (23 Dec 2026). The generation above still computes in
// memory; the writing, and the --check exit, are the script's own and happen only when it is run.
const isMain = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  if (missingSources.length) {
    for (const source of missingSources) {
      console.error(`missing source: ${source.label}`)
      console.error(`  expected at: ${source.file}`)
    }
    console.error(`The catalogue is not generated from a partial set of sources. Set RAFEEQ_APP_DATA to the app's assets/data directory (currently ${APP_DATA}).`)
    process.exit(2)
  }
  if (CHECK) {
    const current = fs.existsSync(path.join(root, OUT)) ? fs.readFileSync(path.join(root, OUT), 'utf8') : ''
    const same = current === body
    console.log(`${same ? 'app products ok' : 'APP PRODUCTS STALE'}: ${items.length} rows · ${manifest.bytes} bytes · ${manifest.sha256.slice(0, 12)}`)
    for (const line of over) console.log('  over the app limit: ' + line)
    process.exit(same && !over.length ? 0 : 1)
  }

  fs.mkdirSync(path.dirname(path.join(root, OUT)), { recursive: true })
  fs.writeFileSync(path.join(root, OUT), body)
  fs.writeFileSync(path.join(root, manifestPath), JSON.stringify(manifest, null, 2) + '\n')

  console.log(`wrote ${OUT}`)
  console.log(`  rows            : ${items.length} (from ${raw} raw rows, ${byKey.size} distinct barcodes)`)
  console.log(`  listed/reviewed : ${counts.listed} / ${counts.reviewed} / unlisted ${counts.unlisted}`)
  console.log(`  verdict basis   : source ${basis.source} · decision ${basis.decision}`)
  console.log(`  bytes           : ${manifest.bytes} · largest row ${manifest.largestRowBytes}`)
  console.log(`  brand records   : ${brandRecords} rows keyed by name, identity 'brand'`)
  console.log(`  images          : ours ${imageCounts.own} · open food facts ${imageCounts.off} · none ${imageCounts.none} (${ownImages.size} files on disk)`)
  console.log(`  demoted         : ${demoted} listed rows had no https page and became unlisted`)
  console.log(`  sha256          : ${manifest.sha256}`)
  for (const line of over) console.log(`  OVER THE APP LIMIT: ${line}`)
  for (const s of manifest.generatedFrom) console.log(`  from ${s.source}: ${s.rows} rows, sha256 ${s.sha256}`)
}
