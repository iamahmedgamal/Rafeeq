import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { SERVICE_REQUEST_CASES, NO_DOCS_SENTENCE } from '../src/data/serviceRequestCases.js'
import { REMOVED_SERVICES } from '../src/data/servicesRemoved.js'
import { BUILTIN } from '../src/data/services.js'
import { validBundledRequestCases, mergeBundledRequestCases } from '../src/utils/serviceRequestCases.js'

// These cases used to be hand-made variants, and that put them in the same list as the audited triage cases
// and switched off the researched cards for any service they touched. They live here instead: bundled data
// that the app adds to what a service already shows.

test('every bundled case is complete, sourced and dated', () => {
  for (const [serviceId, rows] of Object.entries(SERVICE_REQUEST_CASES)) {
    assert.ok(BUILTIN.some(row => row.id === serviceId), 'cases hang off a service the catalogue does not have: ' + serviceId)
    assert.ok(validBundledRequestCases(rows), 'invalid case list for ' + serviceId)
    for (const row of rows) {
      assert.match(row.sourceUrl, /^https:\/\/digital\.gov\.eg\//, row.id)
      assert.equal(row.sourceDate, '2026-12-01', row.id)
      // A page that published no papers says so in the note; it never becomes a documents line.
      assert.ok(row.docs.length || row.note.includes(NO_DOCS_SENTENCE), row.id + ' has neither papers nor the reason it has none')
      assert.ok(row.steps.length, row.id + ' has no steps line')
      assert.ok(row.note.trim(), row.id + ' has no note')
    }
  }
})

test('the cases are exactly the pages this batch recorded as merged, in both directions', () => {
  // The rows that carry the page text are the ones this batch folded in; the earlier lane recorded its own
  // merges without it, and those pages did not become cases.
  const merged = REMOVED_SERVICES.filter(row => row.mergedInto && Array.isArray(row.said) && row.said.length)
  const cases = Object.entries(SERVICE_REQUEST_CASES).flatMap(([serviceId, rows]) => rows.map(row => [row.id, serviceId]))
  assert.equal(cases.length, merged.length, 'a merged page and a bundled case must be the same set')
  const parentOf = new Map(merged.map(row => [row.id, row.mergedInto]))
  for (const [id, serviceId] of cases) {
    assert.equal(parentOf.get(id), serviceId, 'case ' + id + ' does not sit under the service its page merged into')
  }
  for (const row of merged) assert.ok(cases.some(([id]) => id === row.id), 'merged page with no case: ' + row.id)
})

test('a page that published no papers says so in the note, never as a checkable paper', () => {
  const all = Object.values(SERVICE_REQUEST_CASES).flat()
  const noPapers = all.filter(row => !row.docs.length)
  assert.ok(noPapers.length > 0, 'no case without papers left to check')
  for (const row of noPapers) assert.ok(row.note.split('\n').includes(NO_DOCS_SENTENCE), row.id + ' lost the observation about its page')
  for (const row of all) for (const line of row.docs) {
    assert.ok(!line.includes(NO_DOCS_SENTENCE), row.id + ' turned the observation into a paper a reader can tick')
    assert.ok(!['غير محدد', 'غير متوفر', 'لا يوجد', 'لا يوجد.'].includes(line.trim()), row.id + ' carries a bare placeholder: ' + line)
  }
})

test('bundled cases are added to the cards a service already shows, never instead of them', () => {
  const researched = { id: 'r1', name: 'توكيل عام في القضايا', docs: ['ورقة'], steps: ['خطوة'], fees: [{ label: 'رسم', price: 'غير مؤكد', state: 'unconfirmed' }] }
  const out = mergeBundledRequestCases({ notary: [researched] }, SERVICE_REQUEST_CASES)
  assert.equal(out.notary[0].id, 'r1', 'the researched card was replaced by a case')
  assert.equal(out.notary.length, 1 + SERVICE_REQUEST_CASES.notary.length)
  for (const row of out.notary.slice(1)) {
    assert.equal(row.customVariant, true)
    assert.equal(row.fees[0].state, 'unconfirmed', row.id + ' claims a fee the page never published')
    assert.equal(row.fees[0].price, 'غير مؤكد')
    assert.ok(row.contentSource.url.startsWith('https://digital.gov.eg/'), row.id + ' lost its source')
    assert.equal(row.documentKeys.length, row.docs.length)
  }
  assert.equal(mergeBundledRequestCases({}, { 'not-a-service': SERVICE_REQUEST_CASES.notary })['not-a-service'], undefined)
})

test('a case list that lost its source or its papers is refused rather than shown', () => {
  const row = SERVICE_REQUEST_CASES.notary[0]
  assert.equal(validBundledRequestCases([{ ...row, sourceUrl: 'http://digital.gov.eg/x' }]), false)
  assert.equal(validBundledRequestCases([{ ...row, docs: 'x' }]), false)
  assert.equal(validBundledRequestCases([{ ...row, docs: [] }]), true, 'a page that published no papers may carry none')
  assert.equal(validBundledRequestCases([{ ...row, steps: [] }]), false)
  assert.equal(validBundledRequestCases([{ ...row, sourceDate: '2026-13-01' }]), false)
  assert.equal(validBundledRequestCases([{ ...row, extra: 'no' }]), false)
  assert.equal(validBundledRequestCases([row, row]), false)
})

test('a long conditions note is clamped in the view, not printed whole', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(app.includes('function ClampText'), 'the clamp component is gone')
  assert.ok(app.includes('اقرا الباقي'), 'no way to open the rest of a long note')
  assert.ok(app.includes('<ClampText text={visibleNote(cur)}/>'), 'the conditions block prints the whole note again')
  assert.ok(app.includes('<ClampText text={line}/>'), 'a note line prints whole in the source panel')
})
