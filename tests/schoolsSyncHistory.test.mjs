import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { diffSchoolItems, historySnapshot, HISTORY_ITEMS_MAX_CHARS } from '../api/sync-schools.js'

const school = (id, name = id) => ({ id, name, area: 'القاهرة' })

test('a sync reports what it added, removed and changed', () => {
  const before = [school('a'), school('b'), school('c', 'قديم')]
  const after = [school('a'), school('c', 'جديد'), school('d')]
  assert.deepEqual(diffSchoolItems(before, after), { added: 1, removed: 1, changed: 1 })
})

test('an unchanged list is not reported as a change', () => {
  const rows = [school('a'), school('b')]
  assert.deepEqual(diffSchoolItems(rows, rows.map(row => ({ ...row }))), { added: 0, removed: 0, changed: 0 })
})

test('the first sync of an empty catalog counts every school as new', () => {
  assert.deepEqual(diffSchoolItems([], [school('a'), school('b')]), { added: 2, removed: 0, changed: 0 })
})

test('the snapshot keeps the list when it fits, and says so when it cannot', () => {
  const small = historySnapshot([school('a'), school('b')])
  assert.equal(small.revertible, true)
  assert.equal(small.items.length, 2)
  const huge = historySnapshot([school('a'), school('b')], 20)
  assert.equal(huge.revertible, false, 'a snapshot that does not fit must not promise a restore')
  assert.deepEqual(huge.items, [])
  assert.ok(HISTORY_ITEMS_MAX_CHARS > 100000, 'the real limit is a document-sized list, not a handful of rows')
})

const route = fs.readFileSync(new URL('../api/sync-schools.js', import.meta.url), 'utf8')
const panel = fs.readFileSync(new URL('../src/admin/AdminSchools.jsx', import.meta.url), 'utf8')

// 2026-12-09: the catalog moved from one whole-list document to one document per school (Main's decision: the
// list could not fit a single document - 821 rows serialise to 1,223,761 characters against a 1,048,576-byte limit).
// This is a text correction, not a loosened guard: the rule it protects is unchanged - the history entry must be
// written before any catalog write, and a failed history write must stop the sync with nothing written.
test('the previous list is saved before the catalog is replaced', () => {
  const history = route.indexOf("addDocument(base, fsHeaders, HISTORY_COLLECTION")
  const writes = route.indexOf('commitSchoolWrites(base, fsHeaders, plan.writes)')
  assert.ok(history > 0 && writes > 0, 'both the history entry and the catalog write must be in the route')
  assert.ok(history < writes, 'a history entry written after the catalog write would hold the new list, not the old one')
  assert.ok(route.includes('تعذر حفظ سجل المزامنة، فالمزامنة ما اتنفذتش.'), 'a failed history write must stop the sync')
})

test('the sync writes a review record with the counts it changed', () => {
  assert.ok(/action: 'schools_catalog_sync'/.test(route))
  assert.ok(/action: 'schools_catalog_restore'/.test(route))
})

test('a restore refuses a catalog that moved on, and snapshots itself', () => {
  assert.ok(route.includes('القائمة اتزامنت من بعد النسخة دي'), 'a restore must not overwrite a newer sync')
  assert.ok(route.includes('action: \'restore\''), 'a restore is its own history entry, so it can be undone too')
})

test('the screen offers the history and the way back', () => {
  assert.ok(panel.includes('تاريخ مزامنة دليل المدارس'))
  assert.ok(/action:'history'/.test(panel) && /action:'restore'/.test(panel))
  assert.ok(/entry\.revertible\s*&&\s*<Button/.test(panel), 'an entry that cannot be restored must not offer the button')
})
