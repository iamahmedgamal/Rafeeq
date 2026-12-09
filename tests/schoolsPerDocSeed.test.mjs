import test from 'node:test'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { buildSeedRows, planSchoolSeed, schoolContentHash, stableStringify, countQueryBody, readCountResponse } from '../api/sync-schools.js'
import { schoolBulkPayload } from '../src/utils/schoolSourceRead.js'
import { schoolCatalogCountText } from '../src/admin/schoolCatalogText.js'

const school = (id, extra = {}) => ({ id, name: `مدرسة ${id}`, area: 'القاهرة', ...extra })

// A meta-only document is what the catalog looks like after it moved to one document per school. Reading it must be
// a success that names the server's total, not a failure that takes the whole directory down.
test('a count-only catalog document is a successful read, not a broken payload', () => {
  const snapshot = { exists: () => true, data: () => ({ schemaVersion: 2, mode: 'per-school', count: 954, syncedAt: '2026-12-09T02:00:00.000Z' }) }
  const payload = schoolBulkPayload(snapshot)
  assert.deepEqual(payload.items, [])
  assert.equal(payload.count, 954)
  assert.equal(payload.syncedAt, '2026-12-09T02:00:00.000Z')
})

test('the legacy whole-list document still reads as the list it carries', () => {
  const rows = [school('a'), school('b')]
  const snapshot = { exists: () => true, data: () => ({ items: rows, syncedAt: '2026-12-01T00:00:00.000Z' }) }
  const payload = schoolBulkPayload(snapshot)
  assert.equal(payload.items.length, 2)
  assert.equal(payload.count, 2)
})

test('a malformed list is still refused', () => {
  const snapshot = { exists: () => true, data: () => ({ items: ['not-a-row'] }) }
  assert.throws(() => schoolBulkPayload(snapshot), /invalid-school-source/)
})

test('field order is not content, so the same school hashes the same either way', () => {
  const a = { id: 'x', name: 'مدرسة', area: 'الجيزة' }
  const b = { area: 'الجيزة', name: 'مدرسة', id: 'x' }
  assert.equal(stableStringify(a), stableStringify(b))
  assert.equal(schoolContentHash(a), schoolContentHash(b))
})

test('the stored hash never feeds the hash it was computed from', () => {
  const row = school('x')
  const hash = schoolContentHash(row)
  assert.equal(schoolContentHash({ ...row, contentHash: hash }), hash)
})

test('an empty catalog plans one create per school', () => {
  const rows = [school('a'), school('b'), school('c')]
  const plan = planSchoolSeed({ existingHashes: new Map(), rows })
  assert.equal(plan.writes.length, 3)
  assert.equal(plan.unchanged, 0)
  assert.ok(plan.writes.every(row => row.action === 'create'))
  assert.equal(plan.stale.length, 0)
})

test('running the same seed twice writes nothing the second time', () => {
  const rows = [school('a'), school('b'), school('c')]
  const first = planSchoolSeed({ existingHashes: new Map(), rows })
  const hashes = new Map(first.writes.map(row => [row.id, row.hash]))
  const second = planSchoolSeed({ existingHashes: hashes, rows })
  assert.equal(second.writes.length, 0)
  assert.equal(second.unchanged, 3)
  assert.equal(second.total, 3)
})

test('a changed field updates that school and leaves the rest alone', () => {
  const rows = [school('a'), school('b', { fees: 'جديد' })]
  const first = planSchoolSeed({ existingHashes: new Map(), rows: [school('a'), school('b')] })
  const hashes = new Map(first.writes.map(row => [row.id, row.hash]))
  const plan = planSchoolSeed({ existingHashes: hashes, rows })
  assert.equal(plan.writes.length, 1)
  assert.equal(plan.writes[0].id, 'b')
  assert.equal(plan.writes[0].action, 'update')
  assert.equal(plan.unchanged, 1)
})

test('a school the source stopped listing is reported and never deleted', () => {
  const existing = new Map([['gone', 'deadbeefdeadbeef'], ['a', schoolContentHash(school('a'))]])
  const plan = planSchoolSeed({ existingHashes: existing, rows: [school('a')] })
  assert.deepEqual(plan.stale, ['gone'])
  assert.equal(plan.writes.length, 0)
  assert.equal(plan.unchanged, 1)
})

test('the plan never produces a delete', () => {
  const existing = new Map([['gone', 'x']])
  const plan = planSchoolSeed({ existingHashes: existing, rows: [school('a')] })
  const actions = new Set(plan.writes.map(row => row.action))
  assert.deepEqual([...actions].sort(), ['create'])
})

test('the curated guide and the source share one collection without duplicating an id', () => {
  const rows = buildSeedRows({ builtin: [school('b1'), school('shared')], source: [school('s1'), school('shared', { fees: 'من المصدر' })] })
  assert.equal(rows.length, 3)
  assert.equal(rows.find(row => row.id === 'shared').fees, undefined)
})

test('a row whose id cannot be a document id is skipped instead of failing the write', () => {
  const rows = buildSeedRows({ builtin: [{ id: 'bad/id', name: 'x' }, { id: '', name: 'y' }, { name: 'no id' }], source: [school('ok')] })
  assert.deepEqual(rows.map(row => row.id), ['ok'])
})

test('the server total and the loaded page are two separate facts', () => {
  const withTotal = schoolCatalogCountText({ state: 'ready', loaded: 100, more: true, total: 954 })
  assert.match(withTotal, /954 مدرسة على الخادم/)
  assert.match(withTotal, /100 محمّلة/)
  const withoutTotal = schoolCatalogCountText({ state: 'ready', loaded: 100, more: true })
  assert.match(withoutTotal, /100 مدرسة سحابية محمّلة/)
  assert.doesNotMatch(withoutTotal, /على الخادم/)
})

test('an unread count is named, never printed as a zero', () => {
  assert.equal(schoolCatalogCountText({ state: 'idle', loaded: 0, more: false }), 'لسه ما اتقرأش عدد المدارس السحابية')
  assert.match(schoolCatalogCountText({ state: 'error', loaded: 0, more: false }), /فشلت/)
})

// A text check, not a behavioural one: the compatibility contract is one field in a request body, and the cheapest
// way to keep a future cleanup from dropping it is to assert that it is there.
test('the count document keeps an empty items list for builds published before the move', () => {
  const src = fs.readFileSync(new URL('../api/sync-schools.js', import.meta.url), 'utf8')
  assert.match(src, /items: toFsValue\(\[\]\)/)
})

// The writer has to follow the reader. A restore that wrote the old list back into the meta document answered 200
// with a count while every school document stayed untouched, and the meta count then described a list nothing read.
// Text check, labelled as such: it pins the restore branch to the same per-document path a sync uses.
test('a restore writes one document per school and never the whole list into the meta document', () => {
  const src = fs.readFileSync(new URL('../api/sync-schools.js', import.meta.url), 'utf8')
  const start = src.indexOf("if (action === 'restore')")
  const end = src.indexOf('const items = await fetchWpListings', start)
  assert.ok(start > 0 && end > start, 'the restore branch is found and closed before the sync path')
  const block = src.slice(start, end)
  assert.match(block, /planSchoolSeed\(\{ existingHashes: existing, rows: restoredItems \}\)/)
  assert.match(block, /commitSchoolWrites\(base, fsHeaders, plan\.writes\)/)
  assert.doesNotMatch(block, /replaceDocument\(base, fsHeaders, CATALOG_DOC_PATH/)
  assert.doesNotMatch(block, /items: restoredItems/)
  assert.match(block, /extraNotDeleted/, 'a school the snapshot does not list is reported, not deleted')
  assert.doesNotMatch(block, /method:\s*'DELETE'|deleteDocument/)
})

// The document count never arrived: the aggregation was nested inside the query and its result field was read under a
// name the API does not use, so every call answered 400 and the screen said the count had not been read. These pin
// the request shape the API accepts and the alias the answer comes back under.
test('the count query is shaped the way the API accepts, and an answer without it reads as unread', () => {
  const body = countQueryBody('schoolsCatalog')
  assert.deepEqual(Object.keys(body.structuredAggregationQuery).sort(), ['aggregations', 'structuredQuery'])
  assert.equal(body.structuredAggregationQuery.structuredQuery.aggregations, undefined, 'aggregations is not nested in the query')
  assert.equal(body.structuredAggregationQuery.aggregations[0].alias, 'total')
  assert.equal(readCountResponse([{ result: { aggregateFields: { total: { integerValue: '955' } } } }]), 955)
  assert.equal(readCountResponse([{ result: { aggregateFields: { field_1: { integerValue: '955' } } } }]), null)
  assert.equal(readCountResponse([{ error: { code: 400 } }]), null)
  assert.equal(readCountResponse([]), null)
})

// The offices sync carries its own copy of the same query, so it gets the same guard.
test('the offices count uses the same accepted shape', () => {
  const src = fs.readFileSync(new URL('../server/_officesCatalog.js', import.meta.url), 'utf8')
  assert.match(src, /structuredQuery: \{ from: \[\{ collectionId \}\] \}, aggregations: \[\{ count: \{\}, alias: 'total' \}\]/)
  assert.doesNotMatch(src, /structuredQuery: \{[^}]*aggregations:/)
  assert.match(src, /aggregateFields\?\.total/)
})
