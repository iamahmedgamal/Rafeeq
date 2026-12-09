import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { officeContentHash, planOfficeSeed, stableStringify } from '../server/_officesCatalog.js'

const office = (id, extra = {}) => ({ id, cat: 'civil', group: 'الجيزة', name: `مكتب ${id}`, hidden: false, ...extra })

test('field order is not content, so the same office hashes the same either way', () => {
  const a = { id: 'x', name: 'مكتب', group: 'الجيزة' }
  const b = { group: 'الجيزة', name: 'مكتب', id: 'x' }
  assert.equal(stableStringify(a), stableStringify(b))
  assert.equal(officeContentHash(a), officeContentHash(b))
})

test('the stored hash never feeds the hash it was computed from', () => {
  const row = office('x')
  const hash = officeContentHash(row)
  assert.equal(officeContentHash({ ...row, contentHash: hash }), hash)
})

test('an empty collection plans one create per office', () => {
  const plan = planOfficeSeed({ existingHashes: new Map(), rows: [office('a'), office('b')] })
  assert.equal(plan.writes.length, 2)
  assert.ok(plan.writes.every(row => row.action === 'create'))
})

test('running the same seed twice writes nothing the second time', () => {
  const rows = [office('a'), office('b'), office('c')]
  const first = planOfficeSeed({ existingHashes: new Map(), rows })
  const hashes = new Map(first.writes.map(row => [row.id, row.hash]))
  const second = planOfficeSeed({ existingHashes: hashes, rows })
  assert.equal(second.writes.length, 0)
  assert.equal(second.unchanged, 3)
  assert.equal(second.total, 3)
})

test('a changed field updates that office and leaves the rest alone', () => {
  const before = planOfficeSeed({ existingHashes: new Map(), rows: [office('a'), office('b')] })
  const hashes = new Map(before.writes.map(row => [row.id, row.hash]))
  const plan = planOfficeSeed({ existingHashes: hashes, rows: [office('a'), office('b', { phone: '123' })] })
  assert.equal(plan.writes.length, 1)
  assert.equal(plan.writes[0].id, 'b')
  assert.equal(plan.writes[0].action, 'update')
})

test('an office the bundle stopped listing is reported and never deleted', () => {
  const existing = new Map([['gone', 'deadbeefdeadbeef'], ['a', officeContentHash(office('a'))]])
  const plan = planOfficeSeed({ existingHashes: existing, rows: [office('a')] })
  assert.deepEqual(plan.stale, ['gone'])
  assert.equal(plan.writes.length, 0)
})

test('the plan never produces a delete', () => {
  const plan = planOfficeSeed({ existingHashes: new Map([['gone', 'x']]), rows: [office('a')] })
  assert.deepEqual([...new Set(plan.writes.map(row => row.action))], ['create'])
})

test('a row whose id cannot be a document id is skipped instead of failing the write', () => {
  const plan = planOfficeSeed({ existingHashes: new Map(), rows: [{ id: 'bad/id' }, { id: '' }, { name: 'no id' }, office('ok')] })
  assert.deepEqual(plan.writes.map(row => row.id), ['ok'])
})

// Text checks, labelled as such: these protect contracts that live in a request body and in the rules file.
test('the sync route has no delete path and writes its history entry first', () => {
  const src = fs.readFileSync(new URL('../server/_officesCatalog.js', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /method:\s*'DELETE'/)
  assert.doesNotMatch(src, /deleteDocument|\.delete\(/)
  const history = src.indexOf("addDocument(base, headers, HISTORY_COLLECTION")
  const writes = src.indexOf('commitWrites(base, headers, plan.writes)')
  assert.ok(history > 0 && writes > 0 && history < writes, 'a history entry after the write would hold the new rows')
})

test('the rules let the app read the offices directory without signing in', () => {  const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const line = rules.split('\n').find(row => row.includes('match /officesDirectory/'))
  assert.ok(line, 'the collection needs a rule block')
  assert.match(line, /allow read: if true/)
  assert.match(line, /allow write: if can\('catalog'\)/)
})

// The API has a hard budget of 12 serverless functions on the Hobby plan. The offices sync is an action on the
// shared account function for that reason, and this keeps it that way instead of quietly adding a 13th file.
test('the sync runs as an action on the shared account function, not as its own function file', () => {
  const account = fs.readFileSync(new URL('../api/account.js', import.meta.url), 'utf8')
  assert.match(account, /req\.body\.action\.startsWith\('offices_catalog_'\)\) return handleOfficeCatalog\(req, res\)/)
  const files = fs.readdirSync(new URL('../api/', import.meta.url)).filter(name => name.endsWith('.js'))
  assert.ok(files.length <= 12, `api/ has ${files.length} function files, the Hobby plan allows 12`)
  assert.ok(!files.includes('sync-offices.js'), 'the offices sync is not its own function file')
})
