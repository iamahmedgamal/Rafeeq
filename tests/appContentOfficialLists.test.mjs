import test from 'node:test'
import assert from 'node:assert/strict'
import { validateEditableAppContent } from '../server/_appContentPublication.js'
import { validateAppContentPublication, normalizeAppContent, mergeEmergencyOverrides, mergeSchoolPortalOverrides, mergeAbroadServiceOverrides, mergeMetroSubscriptionOverrides, emergencyRowId, schoolPortalRowId, abroadServiceRowId, metroSubscriptionRowId } from '../src/utils/appContent.js'
import { EMERGENCY } from '../src/data/services.js'
import { SCHOOL_PORTALS } from '../src/data/schools.js'
import { ABROAD_SERVICES } from '../src/data/abroad.js'
import { METRO_SUBSCRIPTIONS } from '../src/data/transit.js'

const doc = items => ({ schemaVersion: 1, items })
const src = { sourceUrl: 'https://www.moi.gov.eg/source', sourceDate: '2026-11-20' }
const em = (patch = { note: 'Updated note' }, extra = {}) => ({ kind: 'emergencyNumbers', itemId: emergencyRowId(EMERGENCY[0][1]), patch, ...src, ...extra })
const portal = (patch = { name: 'Portal name' }, extra = {}) => ({ kind: 'schoolPortal', itemId: schoolPortalRowId(SCHOOL_PORTALS[0].url), patch, ...src, ...extra })
const abroad = (patch = { name: 'Service name' }, extra = {}) => ({ kind: 'abroadService', itemId: abroadServiceRowId(ABROAD_SERVICES[0].url), patch, ...src, ...extra })
const g0 = METRO_SUBSCRIPTIONS[0], r0 = g0.items[0]
const metro = (patch = { price: '320 ج' }, extra = {}) => ({ kind: 'metroSubscription', itemId: metroSubscriptionRowId(g0.group, r0.label), patch, ...src, ...extra })

test('derived ids are unique across built-in official lists', () => {
  const ids = [EMERGENCY.map(r => emergencyRowId(r[1])), SCHOOL_PORTALS.map(r => schoolPortalRowId(r.url)), ABROAD_SERVICES.map(r => abroadServiceRowId(r.url)), METRO_SUBSCRIPTIONS.flatMap(g => g.items.map(r => metroSubscriptionRowId(g.group, r.label)))]
  for (const list of ids) assert.equal(new Set(list).size, list.length)
  for (const id of ids.flat()) assert.match(id, /^[A-Za-z0-9_-]{1,64}$/)
})

test('valid official-list items publish unchanged', () => {
  for (const item of [em(), portal(), abroad(), metro()]) assert.deepEqual(validateEditableAppContent(doc([item])), doc([item]))
})

test('publication rejects unknown ids, hidden fields and duplicate targets', () => {
  assert.equal(validateEditableAppContent(doc([em({ note: 'x' }, { itemId: 'em-999' })])), null)
  assert.equal(validateEditableAppContent(doc([portal({ name: 'x' }, { itemId: 'sp-00000000' })])), null)
  assert.equal(validateEditableAppContent(doc([em({ number: '999' })])), null)
  assert.equal(validateEditableAppContent(doc([em({ note: 'x', extra: 'y' })])), null)
  assert.equal(validateEditableAppContent(doc([em(), em()])), null)
  assert.equal(validateEditableAppContent(doc([{ ...em(), hidden: 1 }])), null)
})

test('emergency numbers: official source only and the number cannot change', () => {
  assert.equal(validateEditableAppContent(doc([em({ note: 'x' }, { sourceUrl: 'https://example.com/a' })])), null)
  assert.equal(validateEditableAppContent(doc([em({ note: 'x' }, { sourceUrl: 'http://www.moi.gov.eg/a' })])), null)
  assert.equal(validateEditableAppContent(doc([em({ note: 'x' }, { sourceUrl: 'https://u:p@www.moi.gov.eg/a' })])), null)
  assert.equal(validateEditableAppContent(doc([em({ note: 'اتصل على 999 بدل الرقم' })])), null)
  assert.equal(validateEditableAppContent(doc([em({ note: 'اتصل على ١٢٣٤٥' })])), null)
  assert.ok(validateEditableAppContent(doc([em({ note: 'الرقم ' + EMERGENCY[0][1] + ' مجانًا' })])))
  assert.equal(validateEditableAppContent(doc([em({ note: 'x' }, { sourceDate: '2999-01-01' })])), null)
})

test('portal and abroad links: https, no credentials, allowed host only', () => {
  assert.ok(validateEditableAppContent(doc([portal({ url: 'https://emis.gov.eg/new' })])))
  assert.equal(validateEditableAppContent(doc([portal({ url: 'http://emis.gov.eg/new' })])), null)
  assert.equal(validateEditableAppContent(doc([portal({ url: 'https://evil.example.com/' })])), null)
  assert.equal(validateEditableAppContent(doc([portal({ url: 'https://u:p@emis.gov.eg/' })])), null)
  assert.equal(validateEditableAppContent(doc([portal({ url: 'https://1.2.3.4/' })])), null)
  assert.equal(validateEditableAppContent(doc([portal({ url: 'https://emis.gov.eg:8443/' })])), null)
  assert.ok(validateEditableAppContent(doc([abroad({ url: 'https://dubai.egyptconsulates.org/x' })])))
  assert.equal(validateEditableAppContent(doc([abroad({ url: 'https://egyptconsulates.org.evil.com/' })])), null)
})

test('metro subscription: numeric price string, official or operator source only', () => {
  assert.ok(validateEditableAppContent(doc([metro({ price: '310 – 400 ج', note: 'Per guide' })])))
  for (const price of ['مجاناً بالكامل', '10 dollars', '-5 ج', '1e5 ج', '999999 ج']) assert.equal(validateEditableAppContent(doc([metro({ price })])), null)
  assert.equal(validateEditableAppContent(doc([metro({ price: '320 ج' }, { sourceUrl: 'https://example.com/a' })])), null)
  assert.ok(validateEditableAppContent(doc([metro({ price: '320 ج' }, { sourceUrl: 'https://files2.mobilitycairo.com/doc.pdf' })])))
})

test('merge helpers return new rows, keep built-ins intact and protect keys', () => {
  const before = structuredClone({ EMERGENCY, SCHOOL_PORTALS, ABROAD_SERVICES, METRO_SUBSCRIPTIONS })
  const items = normalizeAppContent(doc([em({ name: 'New name', note: 'New note' }), portal({ url: 'https://emis.gov.eg/new' }), abroad(), metro({ price: '320 ج', note: 'n' })])).items
  const e = mergeEmergencyOverrides(EMERGENCY, items)
  assert.equal(e[0][0], 'New name'); assert.equal(e[0][1], EMERGENCY[0][1]); assert.equal(e[0][3].date, '2026-11-20'); assert.equal(e[1], EMERGENCY[1])
  assert.equal(mergeSchoolPortalOverrides(SCHOOL_PORTALS, items)[0].url, 'https://emis.gov.eg/new')
  assert.equal(mergeAbroadServiceOverrides(ABROAD_SERVICES, items)[0].name, 'Service name')
  assert.equal(mergeMetroSubscriptionOverrides(METRO_SUBSCRIPTIONS, items)[0].items[0].price, '320 ج')
  assert.equal(mergeMetroSubscriptionOverrides(METRO_SUBSCRIPTIONS, items)[0].items[1], METRO_SUBSCRIPTIONS[0].items[1])
  assert.deepEqual({ EMERGENCY, SCHOOL_PORTALS, ABROAD_SERVICES, METRO_SUBSCRIPTIONS }, before)
  assert.equal(mergeEmergencyOverrides(EMERGENCY, []), EMERGENCY)
})

test('read side skips invalid overrides, so built-in text shows', () => {
  const bad = normalizeAppContent(doc([em({ note: 'x' }, { sourceUrl: 'https://example.com/a' }), metro({ price: 'free' })])).items
  assert.equal(bad.length, 0)
  assert.equal(validateAppContentPublication(doc([em()])).items.length, 1)
})
