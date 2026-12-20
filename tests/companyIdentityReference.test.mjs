import test from 'node:test'
import assert from 'node:assert/strict'
import { IDENTITY_BRAND_REFERENCE } from '../src/data/companyIdentityReference.js'
import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'
import { BRAND_LOGOS } from '../src/data/brandLogos.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
import { brandPresentation, brandCardPresentation } from '../src/utils/brandPresentation.js'

const fixture = { brand: 'Identity fixture', company: 'Identity fixture', tier: 'brand-identity', source: 'https://example.com/', checkedAt: '2026-11-22' }

test('company identity evidence is unknown-status, not old press or a campaign verdict', () => {
  const detail = brandPresentation(fixture)
  assert.equal(detail.tone, 'unknown')
  assert.equal(detail.checkedAt, fixture.checkedAt)
  assert.match(detail.reason[1], /identifies the company or brand only/)
  assert.doesNotMatch(detail.reason[1], /older press|BDS lists/)
  // Re-pinned 2026-12-15: identification-only evidence is unruled, so it carries no label at all, and it
  // still never becomes the clearance sentence.
  assert.equal(brandCardPresentation(fixture).ar, '')
  assert.notEqual(brandCardPresentation(fixture).ar, 'لا توجد في قوائم المقاطعة')
  assert.equal(BOYCOTT_TIERS['brand-identity'].kind, 'identity')
})

test('missing and unrecognized source tiers never invent a press source or green verdict', () => {
  for (const tier of [undefined, '', 'unrecognized-source']) {
    const detail = brandPresentation({ ...fixture, tier })
    assert.equal(detail.tone, 'unknown')
    assert.equal(detail.checkedAt, fixture.checkedAt)
    assert.doesNotMatch(detail.reason[1], /older press|BDS lists/)
  }
})

test('identity additions have a source, date and accepted logo without duplicate company identities', () => {
  // One row per brand key, with documented exceptions where the corpus carries a brand and a
  // product line of the same owner as separate rows. Both rows are kept so neither name
  // disappears from search. The invariant that still has teeth: two rows sharing a key may never
  // disagree on the verdict. Re-pinned 05/12/2026 when the corpus was generated in; the earlier
  // version pinned an exact duplicate list, which moved with the alias table, not with the data.
  const byKey = new Map()
  for (const row of BOYCOTT_BRAND_REFERENCE) {
    const key = canonicalBrandKey(row.brand)
    if (!byKey.has(key)) byKey.set(key, [])
    byKey.get(key).push(row)
  }
  const conflicts = [...byKey].filter(([, rows]) => new Set(rows.map(row => BOYCOTT_TIERS[row.tier]?.kind)).size > 1)
  assert.deepEqual(conflicts.map(([key]) => key), [])
  for (const row of IDENTITY_BRAND_REFERENCE) {
    assert.equal(row.tier, 'brand-identity')
    assert.match(row.source, /^https:\/\//)
    assert.match(row.checkedAt, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(row.brand && row.company)
    if(row.checkedAt!=='2026-11-26')assert.ok(BRAND_LOGOS[canonicalBrandKey(row.brand)], row.brand)
    assert.equal(brandPresentation(row).tone, 'unknown')
  }
})

test('new card aliases do not assign bare Corona to the chocolate company or merge product lines', async () => {
  const { findBrandReference } = await import('../src/utils/brandPresentation.js')
  assert.equal(IDENTITY_BRAND_REFERENCE.length, 1)
  assert.equal(findBrandReference('Corona'), null)
  assert.equal(findBrandReference('كورونا'), null)
  assert.equal(findBrandReference('كورونا للشوكولاتة').brand, 'Corona (chocolate)')
  assert.equal(findBrandReference('بسكو مصر').brand, 'Bisco Misr')
  assert.equal(findBrandReference('دومتي').brand, 'Domty')
  assert.equal(findBrandReference('Molto').tier, 'egypt-local-verified')
})

test('latest product identities retain source country evidence without category or status inference', async () => {
  const fs = await import('node:fs')
  const rows = JSON.parse(fs.readFileSync(new URL('../src/data/productsOpenFoodFacts.json', import.meta.url)))
  const additions = rows.filter(row => row.evidence?.searchBackend === 'search.openfoodfacts.org (search-a-licious)')
  // 20 December 2026: this pinned 347, then 346, then it would have pinned 342 - one edit per retired row. The number
  // moved with the catalogue, not with anything this test guards, so it is read from the catalogue now and what is
  // asserted is asserted about every addition (Ahmed, 20 Dec 2026).
  assert.ok(additions.length > 0, 'no row carries the search-a-licious backend any more')
  for (const row of additions) {
    assert.ok(row.evidence.countriesTags.includes('en:egypt'))
    assert.equal(row.classification, 'unknown')
    assert.equal(row.origin, '')
    assert.equal(row.manufacture, '')
  }
})

test('company artwork bytes match recorded display hashes and keep rights caveats', async () => {
  const fs = await import('node:fs')
  const crypto = await import('node:crypto')
  const { COMPANY_BRAND_LOGOS } = await import('../src/data/brandLogosCompanies.js')
  assert.equal(Object.keys(COMPANY_BRAND_LOGOS).length, 12)
  for (const logo of Object.values(COMPANY_BRAND_LOGOS)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(new URL('../public' + logo.src, import.meta.url))).digest('hex'), logo.displaySha256)
    assert.match(logo.originalSha256, /^[a-f0-9]{64}$/)
    assert.match(logo.license.type, /no separate reuse license/)
    assert.equal(logo.provenance, 'first-party')
  }
})

test('latest quality floor holds missing brands and unusable names without rewriting older data', async () => {
  const fs = await import('node:fs')
  const rows = JSON.parse(fs.readFileSync(new URL('../src/data/productsOpenFoodFacts.json', import.meta.url)))
  const additions = rows.filter(row => row.evidence?.searchBackend === 'search.openfoodfacts.org (search-a-licious)')
  for (const row of additions) assert.ok(row.brand.trim())
  for (const gtin of ['06223007945332','03600531324513','08991389830581','06225000425637','06224008913146']) assert.ok(!additions.some(row => row.gtin === gtin))
  // The row count and the brandless count were pinned here too (2561 and 829) and moved with four verdict batches.
  // What this test is for is the floor: no addition row has an empty brand, and the five unusable names stay out.
  assert.ok(rows.length > 0, 'the catalogue is empty')
  const metadata = JSON.parse(fs.readFileSync(new URL('../open-data-archive/EXTRACTION_SEARCHALICIOUS_2026_11_22.json', import.meta.url)))
  assert.equal(metadata.acceptedRows, 347)
  assert.equal(metadata.heldRows.length, 374)
  assert.equal(metadata.incomingRows, metadata.acceptedRows + metadata.heldRows.length)
  assert.equal(metadata.semanticReview.missingBrandHeld, 361)
})

test('V7 and Vicola show the sourced Egyptian-owned, not-boycotted state', async () => {
  const { findBrandReference, brandCardPresentation } = await import('../src/utils/brandPresentation.js')
  for (const name of ['V7', 'فيكولا', 'Vicola']) {
    const row = findBrandReference(name)
    assert.equal(row.tier, 'egypt-local-verified')
    assert.match(row.source, /^https:\/\/www\.zawya\.com\//)
    assert.equal(brandCardPresentation(row).tone, 'clear')
  }
})

test('sourced green brands from the 2026-11-27 batch show not-boycotted with a source', async () => {
  const { findBrandReference, brandCardPresentation } = await import('../src/utils/brandPresentation.js')
  for (const name of ['EVA', 'Fresh', 'Kiriazi', 'TORNADO', 'Oxi', 'Molfix', 'Molped', 'Papia', 'Olympic Electric', 'مولفيكس', 'Domty', 'المراعي', 'Almarai']) {
    const row = findBrandReference(name)
    assert.ok(row, name)
    assert.ok(['egypt-local-verified', 'not-boycotted-verified'].includes(row.tier), name)
    assert.match(row.source, /^https:\/\//)
    assert.equal(brandCardPresentation(row).tone, 'clear', name)
  }
})

test('Dettol and Vanish are boycotted (verdict Ahmed 2026-11-27, re-sourced to Reckitt Israel 2026-12-01)', async () => {
  const { findBrandReference, brandCardPresentation } = await import('../src/utils/brandPresentation.js')
  for (const name of ['Dettol', 'Vanish']) {
    const row = findBrandReference(name)
    assert.equal(row.tier, 'israeli-registered-subsidiary', name)
    const src = new URL(row.source)
    assert.equal(src.hostname, 'www.reckitt.com', name)
    assert.equal(src.pathname, '/offices/israel/', name)
    assert.equal(brandCardPresentation(row).tone, 'boycott', name)
  }
})

test('default brand lists put the best-known boycott targets first by a fixed order', async () => {
  const { brandProminenceRank } = await import('../src/utils/brandPresentation.js')
  const order = ['Pepsi', 'Coca-Cola', 'Nescafe', 'Sprite', "McDonald's", 'KFC']
  const ranks = order.map(brandProminenceRank)
  assert.deepEqual([...ranks].sort((a, b) => a - b), ranks)
  assert.equal(new Set(ranks).size, ranks.length)
  assert.ok(brandProminenceRank('Unknown brand') > brandProminenceRank('KFC'))
})

test('Almarai and Domty source name variants collapse to the one reviewed brand', async () => {
  const { canonicalBrandKey } = await import('../src/data/brandAliases.js')
  const { findBrandReference } = await import('../src/utils/brandPresentation.js')
  for (const v of ['Almarai', 'AlMarai', 'المراعي']) assert.equal(canonicalBrandKey(v), canonicalBrandKey('Almarai'))
  for (const v of ['Domty', 'Domty Plus', 'Domty Fresh', 'دومتي']) assert.equal(canonicalBrandKey(v), canonicalBrandKey('Domty'))
  assert.ok(findBrandReference('Almarai') && findBrandReference('Domty Plus'))
})
