import assert from 'node:assert/strict'
import test from 'node:test'
import { OFFICES_DIRECTORY } from '../src/data/officesDirectory.js'
import { officeContentHash, planOfficeSeed } from '../server/_officesCatalog.js'
import {
  officeCorrectionPatch,
  officeCorrectionProblem,
  officeRowVisible,
  visibleOfficeCount,
} from '../src/utils/officeCorrections.js'

// 20 Dec 2026: the offices directory is 4444 documents with one write path - the catalog sync, which adds and updates
// and never removes. A wrong office stayed wrong, and a wrong row could not be taken out at all. The edit path is the
// office document itself: an edit sets the fields and records its source, a delete marks the document and keeps it,
// because a hard delete is re-created by the next sync. These tests pin the three things that make that safe: a
// correction carries its own evidence, a deleted row is not in the directory, and the sync leaves both alone.

const sample = OFFICES_DIRECTORY[0]
const draft = (over = {}) => ({
  targetId: sample.id,
  original: sample,
  fields: { ...sample, name: 'اسم مصحح' },
  source: 'https://www.alexandria.gov.eg/services/Daleel/Ambulance.aspx',
  sourceDocumentDate: '2026-12-18',
  ...over,
})

test('a correction with no source or no date is refused', () => {
  assert.ok(officeCorrectionProblem(draft({ source: '' })).source, 'a missing source is named')
  assert.ok(officeCorrectionProblem(draft({ source: 'وزارة الصحة' })).source, 'a name is not a page link')
  assert.ok(officeCorrectionProblem(draft({ sourceDocumentDate: '' })).sourceDocumentDate, 'a missing date is named')
  assert.ok(officeCorrectionProblem(draft({ sourceDocumentDate: '2026-13-45' })).sourceDocumentDate, 'a malformed date is refused')
  assert.ok(
    officeCorrectionProblem(draft({ sourceDocumentDate: '2099-01-01' })).sourceDocumentDate,
    'a date in the future is not a date a source was read',
  )
  assert.deepEqual(officeCorrectionProblem(draft()), {}, 'a complete correction has no problem')
})

test('an edit with no changed field is refused, and a delete has to say why', () => {
  const unchanged = draft({ fields: { ...sample }, original: sample })
  assert.ok(officeCorrectionProblem(unchanged).fields, 'nothing changed is not a correction')
  const deletion = draft({ deleted: true, reason: '' })
  assert.ok(officeCorrectionProblem(deletion).reason, 'a delete without a reason is refused')
  assert.deepEqual(officeCorrectionProblem({ ...deletion, reason: 'المكتب اتقفل' }), {})
})

test('the patch sets the fields and keeps where they came from', () => {
  const patch = officeCorrectionPatch(draft(), { by: 'editor@rafeeq', at: '2026-12-20T10:00:00.000Z' })
  assert.equal(patch.name, 'اسم مصحح')
  assert.equal(patch.deleted, false)
  assert.deepEqual(patch.correction.fields, ['name'])
  assert.equal(patch.correction.source, draft().source)
  assert.equal(patch.correction.sourceDocumentDate, '2026-12-18')
  assert.equal(patch.correction.by, 'editor@rafeeq')
  // A field that was not part of the correction is not written: an edit cannot silently carry the whole row along.
  assert.equal('phone' in patch, false)
  assert.equal('address' in patch, false, 'an untouched field is not written')
})

test('a deleted office is not in the directory, and the count follows', () => {
  const deleted = new Set([sample.id])
  assert.equal(officeRowVisible({ ...sample, deleted: true }), false)
  assert.equal(officeRowVisible(sample), true)
  assert.equal(visibleOfficeCount(OFFICES_DIRECTORY, new Set()), OFFICES_DIRECTORY.length)
  assert.equal(visibleOfficeCount(OFFICES_DIRECTORY, deleted), OFFICES_DIRECTORY.length - 1)
})

test('the sync leaves a corrected or deleted office alone', () => {
  const rows = OFFICES_DIRECTORY.slice(0, 3)
  const pinnedId = rows[1].id
  // The cloud holds a different text for the pinned row: without the pin the sync would write the bundled text back.
  const existingHashes = new Map(rows.map(row => [row.id, officeContentHash(row)]))
  existingHashes.set(pinnedId, 'a-hash-from-the-corrected-document')

  const unpinned = planOfficeSeed({ existingHashes, rows })
  assert.equal(unpinned.writes.length, 1, 'without the pin the corrected row would be overwritten')
  assert.equal(unpinned.writes[0].id, pinnedId)

  const pinned = planOfficeSeed({ existingHashes, rows, pinnedIds: new Set([pinnedId]) })
  assert.equal(pinned.writes.length, 0, 'a pinned row is not written')
  assert.equal(pinned.pinned, 1, 'the sync reports it instead of hiding it')
  assert.equal(pinned.stale.includes(pinnedId), false, 'a pinned row is never reported as stale')
  assert.equal(pinned.total, rows.length)
})
