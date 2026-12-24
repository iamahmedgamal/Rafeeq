import test from 'node:test'
import assert from 'node:assert/strict'
import { BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'
import { BRAND_TIER_IDS, normalizeBrandTierDocument, brandTierVocabulary } from '../src/utils/brandTierDocument.js'

test('no document means the code words, for every tier', () => {
  const v = brandTierVocabulary(null)
  assert.equal(Object.keys(v).length, BRAND_TIER_IDS.length)
  for (const id of BRAND_TIER_IDS) assert.equal(v[id].ar, BOYCOTT_TIERS[id].ar)
})

test('a document rewords a tier and leaves the rest on the code words', () => {
  const doc = { tiers: { 'owner-ruling': { ar: 'مقاطعة', en: 'Boycotted' } } }
  const v = brandTierVocabulary(doc)
  assert.equal(v['owner-ruling'].ar, 'مقاطعة')
  assert.equal(v['not-ruled'].ar, BOYCOTT_TIERS['not-ruled'].ar)
})

test('a document may not reclassify a tier', () => {
  assert.equal(normalizeBrandTierDocument({ tiers: { 'owner-ruling': { ar: 'x', en: 'y', kind: 'clear' } } }), null)
  assert.equal(normalizeBrandTierDocument({ tiers: { 'owner-ruling': { ar: 'x', en: 'y', tone: 'clear' } } }), null)
})

test('an unknown tier, an empty label or markup refuses the whole document', () => {
  assert.equal(normalizeBrandTierDocument({ tiers: { 'made-up': { ar: 'x', en: 'y' } } }), null)
  assert.equal(normalizeBrandTierDocument({ tiers: { 'owner-ruling': { ar: '   ', en: 'y' } } }), null)
  assert.equal(normalizeBrandTierDocument({ tiers: { 'owner-ruling': { ar: '<b>x</b>', en: 'y' } } }), null)
  assert.equal(normalizeBrandTierDocument({ tiers: {} }), null)
})

test('the list form is accepted and the code kind and tone always win', () => {
  const doc = { tiers: [{ id: 'owner-ruling', ar: 'أ', en: 'A' }] }
  const v = brandTierVocabulary(doc)
  assert.equal(v['owner-ruling'].kind, BOYCOTT_TIERS['owner-ruling'].kind)
  assert.equal(v['owner-ruling'].tone, BOYCOTT_TIERS['owner-ruling'].tone)
})

test('the tier document is readable by the app, writable only by the API, and the server refuses a reclassification', async () => {
  const fs = await import('node:fs')
  const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  // The settings read clause names its public documents first and asks can('settings') last, so the line is found by
  // what it contains, not by the order of the two clauses.
  const readLine = rules.split('\n').find(line => line.includes('allow read:') && line.includes("can('settings')") && line.includes("id == 'pricing'"))
  assert.match(readLine, /'brandTiers'/, 'without this the app cannot read the document and the words never move')
  const writeLine = rules.split('\n').find(line => line.includes('allow write: if id in ['))
  assert.doesNotMatch(writeLine, /'brandTiers'/, 'a direct client write would skip the server refusal')
  const versionsLine = rules.split('\n').find(line => line.includes('match /settings/{id}/versions/{version}'))
  assert.match(versionsLine, /'brandTiers'/, 'the editor reads the version history through this line')

  const { validatePublication, publicationProblem } = await import('../server/_publishedSettings.js')
  const ok = { tiers: { 'owner-ruling': { ar: 'مقاطعة', en: 'Boycotted' } } }
  // publicationProblem is only asked after a refusal, to name the line that was wrong: a valid document never reaches it.
  assert.ok(validatePublication('brandTiers', ok), 'a reword is publishable')
  const relabel = { tiers: { 'owner-ruling': { ar: 'x', en: 'y', kind: 'clear' } } }
  assert.equal(validatePublication('brandTiers', relabel), null, 'a document that reclassifies is refused')
  assert.match(publicationProblem('brandTiers', relabel).error, /بيحاول يغيّر التصنيف/)
  assert.match(publicationProblem('brandTiers', { tiers: { 'no-such-tier': { ar: 'x', en: 'y' } } }).error, /مش موجود في التطبيق/)
})

test('the screens that show the reference read the wording document', async () => {
  const fs = await import('node:fs')
  const hook = fs.readFileSync(new URL('../src/utils/useBrandReference.js', import.meta.url), 'utf8')
  assert.match(hook, /usePublishedConfig\('brandTiers', normalizeBrandTierDocument\)/)
  assert.match(hook, /setBrandTierDocument\(tiers\)/)
})

test('the editor is the same shape as the navigation one: preview, then publish through the API', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/admin/AdminBrandTiers.jsx', import.meta.url), 'utf8')
  assert.match(src, /getDocFromServer\(doc\(db, 'settings', 'brandTiers'\)\)/, 'it reads the published document, not a cached copy')
  assert.match(src, /kind: 'brandTiers'/, 'it publishes through the same server path')
  assert.match(src, /baseVersion: version/, 'a publish carries the version it was reviewed against')
  assert.match(src, /setReview\(\{ value: normalized, baseVersion: version \}\)/, 'the preview shows the document that will be published')
  assert.match(src, /disabled=\{busy \|\| state !== 'ready'\}/, 'publishing is closed while the document could not be read')
  const screen = fs.readFileSync(new URL('../src/admin/AdminBrandReference.jsx', import.meta.url), 'utf8')
  assert.match(screen, /<AdminBrandTiers lang=\{lang\} \/>/, 'the brand reference screen carries it')
})

test('the tier document is a one-shot read on a five-minute window, not a live listener', async () => {
  const fs = await import('node:fs')
  const src = fs.readFileSync(new URL('../src/utils/publishedConfig.js', import.meta.url), 'utf8')
  const oneShot = (src.match(/export const ONE_SHOT_KINDS = Object\.freeze\(\[([^\]]*)\]\)/) || [])[1] || ''
  assert.match(oneShot, /'brandTiers'/, 'a live listener costs a read every time the screen opens and keeps no offline copy')
  const shortTtl = (src.match(/export const SHORT_TTL_KINDS = Object\.freeze\(\[([^\]]*)\]\)/) || [])[1] || ''
  assert.match(shortTtl, /'brandTiers'/, 'a reworded tier should land in minutes, like the tab bar')
})
