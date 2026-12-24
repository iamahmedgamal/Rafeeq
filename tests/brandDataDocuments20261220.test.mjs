import test from 'node:test'
import assert from 'node:assert/strict'
import { brandDataHash, canonicalJson, normalizeBrandAliasesDocument, normalizeBrandLogosDocument, normalizeBrandDataVersion, brandDataWanted } from '../src/utils/brandDataDocuments.js'
import { BRAND_ALIASES } from '../src/data/brandAliases.js'

test('the hash is the same for the same data, whatever the key order', () => {
  assert.equal(brandDataHash({ a: 1, b: [1, 2] }), brandDataHash({ b: [1, 2], a: 1 }))
  assert.notEqual(brandDataHash({ a: 1 }), brandDataHash({ a: 2 }))
  assert.match(brandDataHash({ a: 1 }), /^[0-9a-f]{16}$/)
  assert.equal(canonicalJson({ b: 1, a: 2 }), '{"a":2,"b":1}')
})

test('the alias document is the shape the app already has, row by row', () => {
  const rows = Object.keys(BRAND_ALIASES).slice(0, 5).map(brand => ({ brand, aliases: BRAND_ALIASES[brand] }))
  const doc = normalizeBrandAliasesDocument({ rows })
  assert.equal(doc.rows.length, 5)
  assert.equal(doc.rows[0].brand, rows[0].brand)
  assert.deepEqual(doc.rows[0].aliases, rows[0].aliases)
})

test('a doubtful alias document is refused whole', () => {
  assert.equal(normalizeBrandAliasesDocument(null), null)
  assert.equal(normalizeBrandAliasesDocument({ rows: [] }), null)
  assert.equal(normalizeBrandAliasesDocument({ rows: [{ brand: 'a', aliases: [] }] }), null)
  assert.equal(normalizeBrandAliasesDocument({ rows: [{ brand: 'a', aliases: ['<b>x</b>'] }] }), null)
  assert.equal(normalizeBrandAliasesDocument({ rows: [{ brand: 'a', aliases: ['x'] }, { brand: 'a', aliases: ['y'] }] }), null)
})

test('the logo document carries every field the screens read, and refuses an empty row', () => {
  const row = { brand: 'pepsi', src: '/brands/pepsi.png', source: 'https://pepsi.com/brand', provenance: 'first-party', plate: 'dark', title: 'Pepsi' }
  const doc = normalizeBrandLogosDocument({ rows: [row] })
  assert.equal(doc.rows.length, 1)
  for (const field of ['src', 'source', 'provenance', 'plate', 'title']) assert.equal(doc.rows[0][field], row[field], field + ' travels')
  assert.equal(normalizeBrandLogosDocument({ rows: [{ brand: 'pepsi' }] }), null, 'a row with no file, no source and no page is empty')
  assert.equal(normalizeBrandLogosDocument({ rows: [{ brand: 'pepsi', source: 'not a url' }] }), null)
})

test('every field the screens read off a logo exists in the document shape', async () => {
  const fs = await import('node:fs')
  const { BRAND_LOGO_FIELDS } = await import('../src/utils/brandDataDocuments.js')
  const read = file => fs.readFileSync(new URL(file, import.meta.url), 'utf8')
  const sources = [read('../src/components/BrandMark.jsx'), read('../src/components/BrandReference.jsx')]
  // Known gap, written down so the next person does not read this as complete coverage: it catches `logo.field` and
  // `logo?.field`, and it does not catch a destructure (`const { src } = logo`). Nothing destructures a logo today, so the
  // gap is not live - but a screen that starts to would slip past this test, and the way to close it is to add the pattern
  // here at the same time as the destructure.
  const fields = new Set()
  for (const src of sources) for (const m of src.matchAll(/logo\??\.([a-zA-Z][a-zA-Z0-9]*)/g)) fields.add(m[1])
  assert.ok(fields.size >= 6, 'the screens read the logo fields through these files')
  for (const field of fields) assert.ok(BRAND_LOGO_FIELDS.includes(field), field + ' is read by a screen but is not in the document shape')
})

test('the version document names both hashes, and a body is wanted only when its hash is there', () => {
  const version = { aliases: '0123456789abcdef', logos: 'fedcba9876543210', version: 'v1', publishedAt: '2026-12-20T20:00:00Z' }
  assert.equal(brandDataWanted(version, 'brandAliases'), '0123456789abcdef')
  assert.equal(brandDataWanted(version, 'brandLogos'), 'fedcba9876543210')
  assert.equal(brandDataWanted(version, 'brandTiers'), null)
  assert.equal(brandDataWanted({ aliases: 'not-a-hash' }, 'brandAliases'), null)
})

test('the two bodies and their version are readable by the app and writable only by the API', async () => {
  const fs = await import('node:fs')
  const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  // The settings read clause names its public documents first and asks can('settings') last, so the line is found by
  // what it contains, not by the order of the two clauses.
  const readLine = rules.split('\n').find(line => line.includes('allow read:') && line.includes("can('settings')") && line.includes("id == 'pricing'"))
  const writeLine = rules.split('\n').find(line => line.includes('allow write: if id in ['))
  const versionsLine = rules.split('\n').find(line => line.includes('match /settings/{id}/versions/{version}'))
  for (const id of ['brandAliases', 'brandLogos', 'brandDataVersion']) {
    assert.match(readLine, new RegExp(`'${id}'`), id + ' must be readable by the app')
    assert.doesNotMatch(writeLine, new RegExp(`'${id}'`), id + ' must not be writable by a client (the write rule is an allowlist)')
    assert.match(versionsLine, new RegExp(`'${id}'`), id + ' version history must be readable by staff')
  }
})

test('the server publishes a body and its version in one commit, with the hash computed there', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../server/_publishedSettings.js', import.meta.url), 'utf8')
  assert.match(src, /const hash=brandDataHash\(\{rows:normalized\.rows\}\)/, 'the hash is computed from the document being published')
  const commit = src.slice(src.indexOf("const result=await fetch(base+':commit'"))
  assert.match(commit.slice(0, 600), /\.\.\.\(brandDataWrite\?\[brandDataWrite\]:\[\]\)/, 'the version write rides the same commit as the body')
  assert.match(src, /updateTime:versionDocument\.updateTime/, 'a concurrent publish fails instead of overwriting the version silently')
})

test('a bad row is named, not refused with a shrug', async () => {
  const { publicationProblem, validatePublication } = await import('../server/_publishedSettings.js')
  const ok = { rows: [{ brand: 'pepsi', aliases: ['بيبسي'] }] }
  assert.ok(validatePublication('brandAliases', ok))
  assert.match(publicationProblem('brandAliases', { rows: [{ brand: 'pepsi', aliases: [] }] }).error, /الصف 1 \(pepsi\) من غير مرادفات/)
  assert.match(publicationProblem('brandLogos', { rows: [{ brand: 'pepsi' }] }).error, /من غير ملف ولا مصدر/)
})

test('the device checks a body against the version before it replaces the shipped files', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/utils/useBrandData.js', import.meta.url), 'utf8')
  assert.match(src, /if \(stored && stored\.hash === wanted/, 'a body already on the device costs no request')
  assert.match(src, /brandDataHash\(\{ rows: normalized\.rows \}\) !== wanted/, 'the body is hashed on the device, not trusted')
  assert.match(src, /settle\(rows\) \|\| read\(\)\.then\(again => settle\(again\)\)/, 'a mismatch is asked for exactly once more')
  assert.match(src, /record\('mismatch'\)/, 'and then the app says so and falls back')
  assert.match(src, /applyShipped\(kind\)/, 'the shipped files are what it falls back to')
  const hook = fs.readFileSync(new URL('../src/utils/useBrandReference.js', import.meta.url), 'utf8')
  assert.match(hook, /useBrandData\('brandAliases'\)/)
  assert.match(hook, /useBrandData\('brandLogos'\)/)
  const cfg = fs.readFileSync(new URL('../src/utils/publishedConfig.js', import.meta.url), 'utf8')
  const oneShot = (cfg.match(/export const ONE_SHOT_KINDS = Object\.freeze\(\[([^\]]*)\]\)/) || [])[1] || ''
  assert.match(oneShot, /'brandDataVersion'/, 'the small version document is read on the one-shot path')
})

test('the shipped alias index and logo map can be replaced and come back', async () => {
  const { canonicalBrandKey, setBrandAliasEntries } = await import('../src/data/brandAliases.js')
  const { brandLogoFor, setBrandLogoRows } = await import('../src/data/brandLogos.js')
  const before = canonicalBrandKey('بيبسي')
  setBrandAliasEntries({ 'testbrand': ['اسم تجريبي'] })
  assert.equal(canonicalBrandKey('اسم تجريبي'), canonicalBrandKey('testbrand'))
  setBrandAliasEntries(null)
  assert.equal(canonicalBrandKey('بيبسي'), before, 'the shipped table comes back when the document is gone')
  setBrandLogoRows([{ brand: 'testbrand', src: '/brands/test.png', source: 'https://example.com/brand' }])
  assert.equal(brandLogoFor('testbrand').src, '/brands/test.png')
  assert.equal(brandLogoFor('testbrand').source, 'https://example.com/brand', 'the source travels with the file')
  setBrandLogoRows(null)
  assert.equal(brandLogoFor('testbrand'), undefined, 'no entry means the letter square, never a guess')
})

test('the editor finds one row and publishes the whole document with it changed', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/admin/AdminBrandData.jsx', import.meta.url), 'utf8')
  assert.match(src, /rows\.filter\(hit\)\.slice\(0, 20\)/, 'the screen shows the matches, never the whole list')
  assert.match(src, /setRows\(normalized \? normalized\.rows : built\(kind\)\)/, 'with no document it starts from the shipped files, which is what the app is using')
  assert.match(src, /kind, baseVersion: review\.baseVersion, value: review\.value/, 'it publishes through the same server path with the version it reviewed')
  assert.match(src, /brandDataHash\(\{ rows: normalized\.rows \}\)/, 'the preview shows the fingerprint that will be published')
  const screen = fs.readFileSync(new URL('../src/admin/AdminBrandReference.jsx', import.meta.url), 'utf8')
  assert.match(screen, /<AdminBrandData kind="brandAliases"/)
  assert.match(screen, /<AdminBrandData kind="brandLogos"/)
})
