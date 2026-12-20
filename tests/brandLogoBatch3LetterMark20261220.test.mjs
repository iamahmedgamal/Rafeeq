import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { BRAND_LOGOS } from '../src/data/brandLogos.js'
import { BRAND_LOGOS_BATCH3 } from '../src/data/brandLogosBatch3.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
import { brandInitials } from '../src/utils/brandInitials.js'

// 20 Dec 2026: Ahmed rejected the 168 product photos outright — «جهينة تبقى لوجو جهينة، مش واحد ماسك علبة عصير». The
// rule that replaced them: the brand logo is the mark, a product photo is not a substitute, and a brand with no
// verified logo gets a letter square. These tests pin the three things that rule needs: the artwork that is claimed
// is the artwork on disk, the registry has one entry per brand, and no product photo survived.

const root = new URL('../', import.meta.url)
const manifest = fs.readFileSync(new URL('docs/data/brand-logos-2026-12-20.tsv', root), 'utf8').trim().split('\n')
const [header, ...lines] = manifest
const columns = header.split('\t')
const rows = lines.map(line => {
  const cells = line.split('\t')
  return { brand: cells[columns.indexOf('brand')], file: cells[columns.indexOf('file')], sha256: cells[columns.indexOf('sha256')] }
})

// The delivered count is not pinned to a number: the batch grows as logos are found, and a fixed number would fail on
// every addition without measuring anything. What is pinned is the relation - every delivered file is either in the
// registry or dropped by measurement, and none is silently lost.
const measuredRows = fs.readFileSync(new URL('docs/data/brand-logos-2026-12-20.measured.tsv', root), 'utf8').trim().split('\n').slice(1)
const droppedByMeasurement = measuredRows.filter(line => line.split('\t')[5] === 'drop').length

test('every logo the manifest claims is on disk, hashed as the manifest says', () => {
  assert.equal(rows.length, Object.keys(BRAND_LOGOS_BATCH3).length + droppedByMeasurement)
  const problems = []
  for (const row of rows) {
    const file = new URL(`public/brand-logos/${row.file}`, root)
    if (!fs.existsSync(file)) { problems.push(`${row.brand}: ${row.file} missing`); continue }
    const digest = createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    if (digest !== row.sha256) problems.push(`${row.brand}: ${row.file} hashes ${digest.slice(0, 12)}`)
  }
  assert.deepEqual(problems, [])
})

test('the registry carries the batch, one entry per brand, each pointing at a file on disk', () => {
  // A delivered file below the 120px floor the manifest claims (one was a 1x1 transparent pixel) is dropped by
  // measurement, and that brand falls back to its letter square.
  assert.ok(droppedByMeasurement > 0, 'the measurement drops something, or it is not measuring')
  for (const [key, entry] of Object.entries(BRAND_LOGOS_BATCH3)) {
    assert.equal(key, canonicalBrandKey(entry.title), `${key} is not the canonical key of ${entry.title}`)
    assert.match(entry.src, /^\/brand-logos\/[A-Za-z0-9._-]+\.(png|jpe?g|webp|svg)$/)
    assert.ok(fs.existsSync(new URL(`public${entry.src}`, root)), `${entry.src} is not on disk`)
    assert.ok(entry.source, `${entry.title} carries no source`)
    assert.ok(['light', 'dark'].includes(entry.plate), `${entry.title} has no measured plate`)
  }
  // Every brand in the registry carries artwork one way or another: a single file, or the two-colour pair. A batch
  // entry only lands where the registry had none, so a brand that was a page reference (pageOnly, no file) now shows
  // the verified logo instead of nothing.
  for (const [key, entry] of Object.entries(BRAND_LOGOS)) {
    // A pageOnly entry is a record that the brand's page was read, not a claim of artwork: it keeps no file and the
    // app draws the letter square for it. Every other entry has to carry a file that exists.
    if (entry.pageOnly) continue
    assert.ok(entry.src || (entry.srcLight && entry.srcDark), `${key} has no artwork`)
    const file = entry.src || entry.srcLight
    assert.ok(fs.existsSync(new URL(`public${file}`, root)), `${key}: ${file} is not on disk`)
  }
  assert.ok(Object.keys(BRAND_LOGOS).length >= 227, 'the registry lost entries')
  // A brand the registry only had a page for now points at the verified file.
  assert.match(BRAND_LOGOS.redbull.src, /^\/brand-logos\//)
})

test('no product photo survives, and no product row points at one', () => {
  assert.equal(fs.existsSync(new URL('public/data/product-images', root)), false, 'public/data/product-images is still there')
  const products = JSON.parse(fs.readFileSync(new URL('public/data/products.json', root), 'utf8')).items
  const photos = products.filter(row => String(row.image || row.imageUrl || row.logo || '').includes('product-images'))
  assert.deepEqual(photos.map(row => row.gtin), [])
})

test('a brand with no logo gets two letters, not a stand-in image', () => {
  assert.equal(brandInitials('جهينة'), 'جه')
  assert.equal(brandInitials('Coca Cola'), 'CC')
  assert.equal(brandInitials('X'), 'X')
  assert.equal(brandInitials(''), '؟')
  const mark = fs.readFileSync(new URL('src/components/BrandMark.jsx', root), 'utf8')
  assert.match(mark, /brandInitials\(brand\)/, 'BrandMark does not draw the letter square')
  assert.match(mark, /data-testid="brand-letter-mark"/)
  assert.doesNotMatch(mark, /product-images/, 'BrandMark still knows about product photos')
})
