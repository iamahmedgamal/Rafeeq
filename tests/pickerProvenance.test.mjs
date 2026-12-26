import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { gizaBusRows } from '../src/utils/gizaLines.js'
import {
  UNDATED_PAGE_KEY,
  UNDATED_PAGE_GROUP_NOTE,
  UNDATED_PAGE_GENERIC_NOTE,
  UNDATED_PAGE_ROW_MARKER,
  CTA_DOCUMENT_KEY,
  CTA_DOCUMENT_NOTE,
  CTA_DOCUMENT_ROW_MARKER,
  CTA_DOCUMENT_GROUP_NOTE,
  busProvenanceKey,
  busProvenanceNote,
  isCtaDocumentRow,
  busProvenanceRowText,
  groupBusRuns,
} from '../src/utils/provenance.js'

const allBuses = [...PUBLIC_BUSES, ...gizaBusRows()].filter((b) => !b.hidden)

test('a run never mixes provenances, so no dated card sits under an undated note', () => {
  const runs = groupBusRuns(allBuses)
  for (const run of runs) {
    const keys = new Set(run.rows.map(busProvenanceKey))
    assert.equal(keys.size, 1, `run ${run.key} mixes keys: ${[...keys].join(', ')}`)
    assert.equal(keys.has(run.key), true)
  }
  // The runs are the whole list, in order, with nothing dropped or duplicated.
  assert.equal(runs.reduce((n, r) => n + r.rows.length, 0), allBuses.length)
})

test('every card under a group note carries that note\'s own marker', () => {
  const runs = groupBusRuns(allBuses).filter((r) => r.groupNote)
  assert.equal(runs.length > 0, true, 'no run carries a group note')
  for (const run of runs) {
    assert.ok([UNDATED_PAGE_KEY, CTA_DOCUMENT_KEY].includes(run.key), `run ${run.key} carries a group note`)
    assert.equal(run.rows.length > 1, true)
    if (run.key === CTA_DOCUMENT_KEY) {
      // The transport authority's document is not a neighbourhood page: its run says so, and no card
      // under it may borrow the Giza sentence.
      assert.equal(run.groupNote, CTA_DOCUMENT_GROUP_NOTE)
      for (const row of run.rows) {
        assert.equal(isCtaDocumentRow(row), true, `${row.id} is under the document note without being a CTA row`)
        assert.equal(busProvenanceNote(row), CTA_DOCUMENT_NOTE)
        assert.equal(busProvenanceRowText(row, true), CTA_DOCUMENT_ROW_MARKER)
      }
      continue
    }
    // A run that is entirely Giza pages may name them; a run that also holds a Cairo page may not.
    assert.equal(
      run.groupNote,
      run.rows.every((row) => String(row.type || '').includes('خطوط محافظة الجيزة ('))
        ? UNDATED_PAGE_GROUP_NOTE
        : UNDATED_PAGE_GENERIC_NOTE,
    )
    for (const row of run.rows) {
      assert.equal(row.sourceDateUnrecorded, true, `${row.id} is under an undated note without the flag`)
      assert.equal(row.sourceDocumentDate ?? null, null, `${row.id} carries a document date under an undated note`)
      assert.equal(row.currentOperationConfirmed, false, `${row.id} claims current operation under an undated note`)
      assert.equal(busProvenanceRowText(row, true), UNDATED_PAGE_ROW_MARKER)
    }
  }
})

test('every undated card either sits under a group note or carries the full sentence itself', () => {
  const undated = allBuses.filter((row) => row.sourceDateUnrecorded === true)
  // 128 undated Giza neighbourhood rows, the 4 CTA rows whose own document prints no date, and the 66 further
  // CTA rows that cite the same undated bus document with a page number: 198 rows say the date was not recorded.
  assert.equal(undated.length, 198)
  const covered = new Set(
    groupBusRuns(allBuses)
      .filter((r) => r.groupNote)
      .flatMap((r) => r.rows.map((row) => row.id)),
  )
  for (const row of undated) {
    const cta = isCtaDocumentRow(row)
    const marker = cta ? CTA_DOCUMENT_ROW_MARKER : UNDATED_PAGE_ROW_MARKER
    if (covered.has(row.id)) {
      assert.equal(busProvenanceRowText(row, true), marker)
    } else {
      assert.notEqual(busProvenanceRowText(row, false), marker)
      assert.match(busProvenanceRowText(row, false), cta ? /وثيقة هيئة النقل العام/ : /من غير تاريخ نشر/)
    }
  }
  // No card without the flag is ever covered by the undated note.
  for (const id of covered) {
    const row = allBuses.find((b) => b.id === id)
    assert.equal(row.sourceDateUnrecorded, true, `${id} is covered by an undated note without the flag`)
  }
})

test('the group note names Giza only for a run that is entirely Giza pages', () => {
  const undated = allBuses.filter((row) => row.sourceDateUnrecorded === true)
  const gizaOnly = undated.filter((row) => String(row.type || '').includes('خطوط محافظة الجيزة ('))
  assert.equal(gizaOnly.length, 128)
  // The other 70 undated rows are CTA rows from the undated bus document, and no run that holds one
  // of them may name a governorate it does not belong to.
  assert.equal(undated.length - gizaOnly.length, 70)
  for (const run of groupBusRuns(allBuses).filter((r) => r.groupNote && r.key === UNDATED_PAGE_KEY)) {
    const allGiza = run.rows.every((row) => String(row.type || '').includes('خطوط محافظة الجيزة ('))
    assert.equal(run.groupNote, allGiza ? UNDATED_PAGE_GROUP_NOTE : UNDATED_PAGE_GENERIC_NOTE)
  }
  // A CTA row is a document, not a neighbourhood page: a run of them says whose document it is.
  const other = { id: 'x1', no: '9', type: 'خط هيئة النقل العام', sourceDateUnrecorded: true, currentOperationConfirmed: false }
  const runs = groupBusRuns([other, { ...other, id: 'x2' }])
  assert.equal(runs[0].key, CTA_DOCUMENT_KEY)
  assert.equal(runs[0].groupNote, CTA_DOCUMENT_GROUP_NOTE)
})

test('a mixed run puts the full sentence back on the card', () => {
  const undated = { id: 'u1', no: '1', sourceDateUnrecorded: true, sourceDocumentDate: null, currentOperationConfirmed: false }
  const dated = { id: 'd1', no: '2', sourceDocumentDate: '2026-03-10', currentOperationConfirmed: false }
  const runs = groupBusRuns([undated, dated, undated])
  assert.equal(runs.length, 3)
  assert.deepEqual(runs.map((r) => r.key), [UNDATED_PAGE_KEY, 'document', UNDATED_PAGE_KEY])
  assert.deepEqual(runs.map((r) => !!r.groupNote), [false, false, false])
  assert.equal(busProvenanceRowText(undated, false), 'مسار من صفحة حي رسمية من غير تاريخ نشر، مش تأكيد تشغيل حالي.')
  assert.equal(busProvenanceRowText(dated, false), 'مسار في وثيقة مؤرخة، مش تأكيد تشغيل حالي.')
  // Two in a row do get the shared note.
  const pair = groupBusRuns([undated, { ...undated, id: 'u2' }])
  assert.equal(pair.length, 1)
  assert.equal(pair[0].groupNote, UNDATED_PAGE_GENERIC_NOTE)
  assert.equal(busProvenanceRowText(undated, true), UNDATED_PAGE_ROW_MARKER)
  const gizaPair = groupBusRuns([
    { ...undated, type: 'خطوط محافظة الجيزة (حي الهرم)' },
    { ...undated, id: 'u3', type: 'خطوط محافظة الجيزة (حي الهرم)' },
  ])
  assert.equal(gizaPair[0].groupNote, UNDATED_PAGE_GROUP_NOTE)
})

test('a card with nothing to say still says nothing', () => {
  const quiet = { id: 'q1', no: '3', sourceDocumentDate: '2026-03-10', currentOperationConfirmed: true }
  assert.equal(busProvenanceKey(quiet), 'none')
  assert.equal(busProvenanceRowText(quiet, false), '')
  assert.equal(busProvenanceRowText(quiet, true), '')
  const run = groupBusRuns([quiet, quiet])
  assert.equal(run[0].groupNote, '')
})
