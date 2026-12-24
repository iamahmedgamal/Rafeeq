import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE } from '../src/data/boycottBrandReference.js'
import { brandOverlayDiff, brandOverlayRow, mergeBrandReference, normalizeBrandOverlay, parseBrandRows, safeBrandOverlayRows } from '../src/utils/brandOverlay.js'
import { findBrandReference, getBrandReferenceRows, setBrandOverlay } from '../src/utils/brandPresentation.js'
import { validatePublication } from '../server/_publishedSettings.js'

const good = { brand: 'Zzyzx Test Brand', company: 'Zzyzx Egypt', tier: 'israeli-registered-subsidiary', source: 'https://example.com/a', checkedAt: '2026-12-02', note: 'Israeli subsidiary on the company site.' }
const clear = { ...good, brand: 'Qqwx Test Clear', tier: 'egypt-local-verified', note: 'Two named-owner sources, no foreign owner found on either page.' }

test('row validator accepts a complete row and rejects unsafe or incomplete ones', () => {
  assert.deepEqual(brandOverlayRow(good), { ...good, source: 'https://example.com/a' })
  for (const bad of [
    { ...good, source: 'http://example.com' }, { ...good, source: 'https://user:pw@example.com' }, { ...good, tier: 'made-up' },
    { ...good, checkedAt: '2026-13-40' }, { ...good, checkedAt: '2999-01-01' }, { ...good, brand: '' }, { ...good, extra: 1 },
    { ...good, note: '<script>' }, { ...good, company: 'x'.repeat(200) }, null, [], 'x'
  ]) assert.equal(brandOverlayRow(bad), null)
})
test('a "not boycotted" verdict needs a written basis', () => {
  assert.ok(brandOverlayRow(clear))
  assert.equal(brandOverlayRow({ ...clear, note: '' }), null)
  assert.equal(brandOverlayRow({ ...clear, note: undefined }), null)
  assert.equal(brandOverlayRow({ ...clear, note: 'short' }), null)
  assert.equal(brandOverlayRow({ ...clear, tier: 'not-boycotted-verified', note: 'x' }), null)
})
test('document validator: schema, duplicates, size, null means empty', () => {
  assert.deepEqual(normalizeBrandOverlay(null), { schemaVersion: 1, rows: [] })
  assert.deepEqual(normalizeBrandOverlay({ schemaVersion: 1, rows: [good, clear], version: 'abc', publishedAt: 'x' }).rows.length, 2)
  assert.equal(normalizeBrandOverlay({ schemaVersion: 2, rows: [] }), null)
  assert.equal(normalizeBrandOverlay({ schemaVersion: 1, rows: [good, { ...good, brand: 'zzyzx test brand' }] }), null)
  assert.equal(normalizeBrandOverlay({ schemaVersion: 1, rows: [good], other: 1 }), null)
  assert.equal(normalizeBrandOverlay({ schemaVersion: 1, rows: Array.from({ length: 401 }, (_, i) => ({ ...good, brand: 'Brand ' + i + ' zz' })) }), null)
  assert.deepEqual(safeBrandOverlayRows({ schemaVersion: 1, rows: [{ ...good, source: 'javascript:1' }] }), [])
  assert.deepEqual(safeBrandOverlayRows('garbage'), [])
})
test('merge: replaces the same brand, keeps everything else, never deletes', () => {
  const target = BOYCOTT_BRAND_REFERENCE[0]
  const replacement = { ...good, brand: target.brand }
  const merged = mergeBrandReference(BOYCOTT_BRAND_REFERENCE, [replacement, brandOverlayRow(clear)])
  assert.equal(merged.length, BOYCOTT_BRAND_REFERENCE.length + 1)
  assert.ok(merged.some(row => row.brand === target.brand && row.company === 'Zzyzx Egypt'))
  assert.equal(merged.filter(row => row.brand === target.brand).length, 1)
  assert.equal(mergeBrandReference(BOYCOTT_BRAND_REFERENCE, []), BOYCOTT_BRAND_REFERENCE)
})
test('presentation index: overlay applies, empty overlay restores the bundled list exactly', () => {
  assert.equal(findBrandReference(good.brand), null)
  assert.equal(setBrandOverlay([brandOverlayRow(good), brandOverlayRow(clear)]), true)
  assert.equal(findBrandReference(good.brand).company, 'Zzyzx Egypt')
  assert.equal(findBrandReference(clear.brand).tier, 'egypt-local-verified')
  const target = BOYCOTT_BRAND_REFERENCE.find(row => row.tier === 'egypt-local-verified')
  const before = findBrandReference(target.brand)
  setBrandOverlay([{ ...brandOverlayRow(good), brand: target.brand }])
  assert.equal(findBrandReference(target.brand).company, 'Zzyzx Egypt')
  setBrandOverlay([])
  assert.equal(findBrandReference(good.brand), null)
  assert.equal(findBrandReference(target.brand), before)
  assert.equal(getBrandReferenceRows(), BOYCOTT_BRAND_REFERENCE)
})
test('dashboard paste parser and diff', () => {
  assert.ok(parseBrandRows('nope').errors.length)
  assert.ok(parseBrandRows('[]').errors.length)
  const ok = parseBrandRows(JSON.stringify({ rows: [good, clear] }))
  assert.equal(ok.errors.length, 0)
  const bad = parseBrandRows(JSON.stringify([good, { ...clear, note: '' }, { ...good }]))
  assert.equal(bad.errors.length, 2)
  const diff = brandOverlayDiff(BOYCOTT_BRAND_REFERENCE, [], [brandOverlayRow(good), { ...brandOverlayRow(good), brand: BOYCOTT_BRAND_REFERENCE[0].brand }])
  assert.deepEqual(diff.map(row => row.status), ['new', 'replace'])
  const same = brandOverlayDiff(BOYCOTT_BRAND_REFERENCE, [], [BOYCOTT_BRAND_REFERENCE[0]])
  assert.equal(same[0].status, 'same')
})
test('server publication path knows the kind, and rules keep it staff-write-only', () => {
  assert.equal(validatePublication('brandReference', { schemaVersion: 1, rows: [good] }).rows.length, 1)
  assert.equal(validatePublication('brandReference', { schemaVersion: 1, rows: [{ ...good, source: 'http://x.com' }] }), null)
  const src = fs.readFileSync(new URL('../server/_publishedSettings.js', import.meta.url), 'utf8')
  // 20 Dec 2026: navigation joined the same list, so the literal adjacency `'profileAssets','brandReference']`
  // stopped matching while the thing the test asks about is still true. The question is unchanged and it is about
  // membership, not about who sits next to whom: the server accepts a publication of this kind.
  const kinds = (src.match(/if\(!\(\[([^\]]*)\]\.includes\(kind\)/) || [])[1] || ''
    .split(',').map(id => id.trim().replace(/^'|'$/g, '')).filter(Boolean)
  assert.ok(kinds.length, 'the server list of publishable kinds is there')
  assert.ok(kinds.includes('brandReference'), 'brandReference is a kind the server accepts')
  const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  // 18 Dec 2026: the settings read rule gained a pricing clause before the public id list
  // (`|| (id == 'pricing' && signedIn()) ||`), so the old adjacency regex stopped matching while the
  // thing it asks about is still true. The question is unchanged: a public visitor may read brandReference.
  // The settings read clause names the public documents first and asks can('settings') last.
  assert.match(rules, /\(id in \[[^\]]*'brandReference'[^\]]*\].*can\('settings'\)/)
  // 24 Dec 2026: the write rule is an allowlist now, so "staff-write-only" means brandReference is absent from it.
  const allowLine = rules.split('\n').find(line => line.includes('allow write: if id in ['))
  assert.ok(allowLine && !allowLine.includes("'brandReference'") && allowLine.includes("can('settings')"))
  assert.match(rules, /settings\/\{id\}\/versions\/\{version\} \{ allow read: if id in \[[^\]]*'brandReference'/)
})
test('app screens read the merged list, not the raw bundle; the one-shot config cache includes the kind', () => {
  for (const file of ['../src/components/BrandReference.jsx', '../src/components/ProductsDirectory.jsx']) {
    const src = fs.readFileSync(new URL(file, import.meta.url), 'utf8')
    assert.match(src, /useBrandReference\(\)/)
    assert.doesNotMatch(src, /import \{ BOYCOTT_BRAND_REFERENCE \}/)
  }
  const published = fs.readFileSync(new URL('../src/utils/publishedConfig.js', import.meta.url), 'utf8')
  assert.match(published, /ONE_SHOT_KINDS = Object\.freeze\(\[[^\]]*'brandReference'/)
  // Templates and profile assets are published content like the rest: a listener on each cost a read per attach
  // for a document that changes when the owner publishes, so they ride the same one-shot window.
  assert.match(published, /ONE_SHOT_KINDS = Object\.freeze\(\[[^\]]*'cardTemplates'/)
  assert.match(published, /ONE_SHOT_KINDS = Object\.freeze\(\[[^\]]*'profileAssets'/)
})
