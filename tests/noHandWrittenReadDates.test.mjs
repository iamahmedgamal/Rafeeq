import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'

// The sources list is the one place a page and the day it was read are stated
// (one row per page, newest reading wins). A read date written inside a note
// duplicates it and goes stale the moment the page is read again.
const HAND_WRITTEN = /(?:مقروءة|قراءة)\s+[٠-٩\d]/

// The six vehicle services below are another lane's rows: their notes still carry a hand-written
// read date. They are listed here rather than edited from this patch, and the list shrinks as that
// lane moves its dates into the sources list.
const OTHER_LANE = new Set([
  'car-license-renewal', 'vehicle-inspection-renew', 'vehicle-ownership-transfer',
  'vehicle-license-lost', 'vehicle-first-license', 'vehicle-data-certificate',
])

test('no service note carries a hand-written read date', () => {
  const offenders = BUILTIN
    .filter(s => !OTHER_LANE.has(s.id) && HAND_WRITTEN.test(String(s.note || '')))
    .map(s => s.id)
  assert.deepEqual(offenders, [], 'notes with a hand-written read date: ' + offenders.join(', '))
})

test('a case note carries no hand-written read date when the case has pages of its own', () => {
  const offenders = []
  for (const [sid, list] of Object.entries(VARIANTS)) {
    list.forEach((v, i) => {
      const ownPages = Array.isArray(v.sources) && v.sources.length > 0
      if (ownPages && HAND_WRITTEN.test(String(v.note || ''))) offenders.push(`${sid}/${i}`)
    })
  }
  assert.deepEqual(offenders, [], 'case notes that still date their own pages: ' + offenders.join(', '))
})
