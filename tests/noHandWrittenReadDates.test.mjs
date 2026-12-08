import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'

// The sources list is the one place a page and the day it was read are stated
// (one row per page, newest reading wins). A read date written inside a note
// duplicates it and goes stale the moment the page is read again.
const HAND_WRITTEN = /(?:مقروءة|قراءة)\s+[٠-٩\d]/

// This list is empty: the six vehicle services that were on it moved their reading into checkedAt and
// their page-and-day evidence into fieldProvenance, so the rule now holds for the whole catalogue. The
// set stays, empty, so a row cannot be added back to it quietly instead of fixing the note.
const OTHER_LANE = new Set([])

test('no service note carries a hand-written read date', () => {
  const offenders = BUILTIN
    .filter(s => !OTHER_LANE.has(s.id) && HAND_WRITTEN.test(String(s.note || '')))
    .map(s => s.id)
  assert.deepEqual(offenders, [], 'notes with a hand-written read date: ' + offenders.join(', '))
})

test('no case note carries a hand-written read date, and the case that stated one keeps the day on the record', () => {
  // The same rule as the service notes, and it now covers every case, not only the ones with pages of their own.
  // A case note prints inside the sources block on the service screen, so a date written there is the app telling
  // the person when the page was read - and it goes stale the moment the page is read again.
  const offenders = []
  for (const [sid, list] of Object.entries(VARIANTS)) {
    list.forEach((v, i) => {
      if (HAND_WRITTEN.test(String(v.note || ''))) offenders.push(`${sid}/${i}`)
    })
  }
  assert.deepEqual(offenders, [], 'case notes that still write their own read date: ' + offenders.join(', '))
  const workOnline = (VARIANTS['criminal-record'] || []).find(v => v.id === 'work-online')
  assert.ok(workOnline, 'the online case is still in the catalogue')
  // The day lives on the case as readAt, not checkedAt. checkedAt is the field the sources block dates the case's
  // papers from, so using it here would print 26 Nov beside the Interior Ministry page on the strength of a reading
  // of the digital.gov.eg page. readAt states the reading and moves no date the person sees.
  assert.equal(workOnline.readAt, '2026-11-26', 'the day that note used to carry now lives on the case record')
  assert.equal(workOnline.checkedAt, undefined, 'and it is not the field the screen dates the papers from')
  assert.ok(!/26 نوفمبر 2026/.test(String(workOnline.note)), 'and the note no longer repeats it')
})
