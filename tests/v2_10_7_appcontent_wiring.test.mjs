import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeAppContent, mergeVariantOverrides, upsertContentItem } from '../src/utils/appContent.js'
import { VARIANTS } from '../src/data/variants.js'

const good = { kind: 'variants', serviceId: 'id-card', variantId: 'renew', patch: { note: 'ملاحظة جديدة' }, sourceUrl: 'https://digital.gov.eg/', sourceDate: '2026-11-22' }

test('normalizeAppContent never throws and drops invalid items', () => {
  assert.deepEqual(normalizeAppContent(null), { schemaVersion: 1, items: [] })
  assert.deepEqual(normalizeAppContent({ schemaVersion: 1, items: [{ kind: 'variants' }] }), { schemaVersion: 1, items: [] })
  assert.equal(normalizeAppContent({ schemaVersion: 1, items: [good] }).items.length, 1)
})

test('normalize is idempotent (the config hook re-normalizes its cached copy)', () => {
  const once = normalizeAppContent({ schemaVersion: 1, items: [good] })
  assert.deepEqual(normalizeAppContent(once), once)
  assert.equal(once.items.length, 1)
})

test('merge applies a valid override, keeps base untouched, ignores unknown ids', () => {
  const { items } = normalizeAppContent({ schemaVersion: 1, items: [good, { ...good, serviceId: 'nope' }, { ...good, variantId: 'nope' }] })
  const before = JSON.stringify(VARIANTS)
  const merged = mergeVariantOverrides(VARIANTS, items)
  assert.equal(JSON.stringify(VARIANTS), before)
  const hit = merged['id-card'].find(v => v.id === 'renew')
  assert.equal(hit.note, 'ملاحظة جديدة')
  assert.equal(hit.contentSource.url, 'https://digital.gov.eg/')
  assert.equal(merged['id-card'].find(v => v.id === 'first').contentSource, undefined)
  assert.equal(merged.nope, undefined)
  assert.equal(mergeVariantOverrides(VARIANTS, []), VARIANTS)
})

test('upsert replaces by key and rejects items without source or date', () => {
  const a = upsertContentItem([], good)
  const b = upsertContentItem(a.items, { ...good, patch: { note: 'تاني' } })
  assert.equal(b.items.length, 1)
  assert.equal(b.items[0].patch.note, 'تاني')
  assert.equal(upsertContentItem([], { ...good, sourceUrl: 'http://x.eg' }), null)
  assert.equal(upsertContentItem([], { ...good, sourceDate: '' }), null)
  assert.equal(upsertContentItem([], { ...good, patch: {} }), null)
})

test('wiring: app reads settings/appContent, admin tab exists, app content writes are server-protected', () => {
  assert.match(readFileSync('src/App.jsx', 'utf8'), /usePublishedConfig\('appContent',normalizeAppContent\)/)
  assert.match(readFileSync('src/Admin.jsx', 'utf8'), /tab==='appContent'/)
  const rules = readFileSync('firestore.rules', 'utf8')
  const allowLine = rules.split('\n').find(line => line.includes('allow write: if id in ['))
  assert.ok(allowLine && !allowLine.includes("'appContent'") && allowLine.includes("can('settings')"))
  // 18 Dec 2026: same reason as brandOverlay — the rule now carries a pricing clause between
  // `can('settings')` and the public id list. The question stays: the public ids are readable.
  // The settings read clause names its public documents first and asks can('settings') last.
  assert.match(rules, /\(id in \[[^\]]*\].*can\('settings'\)/)
  // 20 Dec 2026: the versions rule also lists navigation now, so the optional-tail regex stopped matching. The
  // question is whether a staff reader may read the version history of the published documents.
  const versionsLine = (rules.match(/match \/settings\/\{id\}\/versions\/\{version\} \{ allow read: if id in \[([^\]]*)\]/) || [])[1] || ''
  const readable = versionsLine.split(',').map(id => id.trim().replace(/^'|'$/g, '')).filter(Boolean)
  for (const id of ['profileAssets', 'brandReference', 'prayerCard', 'navigation']) assert.ok(readable.includes(id), id + ' version history must be readable by staff')
})

test('admin content editors enable the verified server route while preserving readiness and direct-write denial', () => {
  const src = readFileSync('src/admin/AdminAppContent.jsx', 'utf8')
  assert.match(src, /PUBLISH_ENABLED = true/)
  assert.match(src, /disabled=\{busy \|\| !ready \|\| !PUBLISH_ENABLED\}/)
  assert.doesNotMatch(src, /setDoc|addDoc|await audit\(/)
  assert.match(src, /appContentApi/)
  const site = readFileSync('src/admin/AdminSiteContent.jsx', 'utf8')
  assert.match(site, /PUBLISH_ENABLED = true/)
  assert.match(site, /disabled=\{busy \|\| !ready \|\| !PUBLISH_ENABLED\}/)
  assert.doesNotMatch(site, /setDoc|addDoc|await audit\(/)
  assert.match(site, /siteContentApi/)
})

test('metro viewer uses the user-supplied high-resolution map (2676x4000 PNG, unmodified)', () => {
  const buf = readFileSync('public/cairo-metro-map-hires.png')
  assert.equal(buf.readUInt32BE(16), 2676)
  assert.equal(buf.readUInt32BE(20), 4000)
  assert.match(readFileSync('src/components/Transit.jsx', 'utf8'), /src="\/cairo-metro-map-hires\.png"/)
})

test('ENR 24 Nov time conflicts become dated notes and never change the recorded times', async () => {
  const { enrSampleNote, enrSampleFor } = await import('../src/utils/enrSample.js')
  const { ENR_TIME_CONFLICTS_1124 } = await import('../src/data/enrTimeConflicts.js')
  assert.equal(Object.keys(ENR_TIME_CONFLICTS_1124).length, 17)
  assert.match(enrSampleNote({ no: '986', dep: '02:00 م', arr: '07:15 م', line: 'x', stops: [] }), /زي الدليل/)
  const train = { no: '915', dep: '03:35 م', line: 'القاهرة ← الإسكندرية', stops: ['القاهرة (رمسيس)', 'الإسكندرية'] }
  const note = enrSampleNote(train)
  // The conflict note names its days in words like every other screen, not 24/11/2026. Ahmed, 9 Dec.
  assert.match(note, /24 نوفمبر 2026/)
  assert.match(note, /22 نوفمبر 2026/)
  assert.match(note, /15:10/)
  assert.match(note, /يوم واحد/)
  assert.equal(train.dep, '03:35 م')
  assert.equal(enrSampleNote({ no: '915', dep: '09:00 ص' }), '')
  assert.equal(enrSampleFor(train, [train]), null)
})

test('embassyNote overrides are validated, keyed by city id, and never touch address, phone or hours', async () => {
  const { normalizeAppContent, embassyNoteFor, embassyCityId, upsertContentItem } = await import('../src/utils/appContent.js')
  const { EMBASSIES } = await import('../src/data/abroad.js')
  assert.equal(embassyCityId('Abu Dhabi'), 'abu-dhabi')
  assert.equal(new Set(EMBASSIES.map(e => embassyCityId(e.cityEn))).size, EMBASSIES.length)
  const good = { kind: 'embassyNote', cityId: 'abu-dhabi', patch: { note: 'ملاحظة مؤرخة' }, sourceUrl: 'https://example.gov/x', sourceDate: '2026-11-22' }
  const doc = normalizeAppContent({ schemaVersion: 1, items: [good, { ...good, cityId: 'dubai', patch: { phone: '123' } }, { ...good, cityId: 'cairo', sourceUrl: 'http://x.test' }] })
  assert.equal(doc.items.length, 1)
  assert.equal(embassyNoteFor(doc.items, 'Abu Dhabi').patch.note, 'ملاحظة مؤرخة')
  assert.equal(embassyNoteFor(doc.items, 'Dubai'), null)
  assert.equal(upsertContentItem([], { ...good, patch: { address: 'x' } }), null)
})

test('visaNote overrides need a country and type that exist, a source and a date, and only carry a note', async () => {
  const { normalizeAppContent, visaNoteFor, upsertContentItem } = await import('../src/utils/appContent.js')
  const { VISA_GUIDES } = await import('../src/data/visaGuides.js')
  const g = VISA_GUIDES[0]
  const item = { kind: 'visaNote', countryId: g.id, typeId: g.types[0].id, patch: { note: 'ملاحظة' }, sourceUrl: 'https://example.gov/v', sourceDate: '2026-11-22' }
  const doc = normalizeAppContent({ schemaVersion: 1, items: [item, { ...item, typeId: g.types[1].id, patch: { costs: 'x' } }] })
  assert.equal(doc.items.length, 1)
  assert.equal(visaNoteFor(doc.items, g.id, g.types[0].id).patch.note, 'ملاحظة')
  assert.equal(visaNoteFor(doc.items, g.id, g.types[1].id), null)
  assert.equal(upsertContentItem([], { ...item, sourceDate: 'yesterday' }), null)
})
