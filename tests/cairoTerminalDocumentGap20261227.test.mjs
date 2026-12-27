// The twelve Cairo terminals with no printed form: two are candidates, ten the document simply does not name.
//
// main, 27 Dec 2026: «رقّي الاتنين للـcandidate رسميًا بالشكل المطبوع كدليل… والعشرة الباقيين يتسجلوا «الوثيقة مش بتذكرهم»
// — مش «ناقص شغل». ده الفرق بين بند مفتوح وبند مقفول بالحقيقة.»
//
// Measured before this change: 239 printed routes, 516 printed stop names, and not one of the twelve terminal names is
// among the route ends. Containment (a printed name that contains the terminal's, or the other way round) is the only
// relation any of them has, and this project's own rule is that containment is not identity - so containment is a
// candidate and never coverage.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CAIRO_TERMINAL_COVERAGE, cairoTerminalsByStatus } from '../src/data/cairoTerminalCoverage.js'
import { CTA_PRINTED_ROUTES, CTA_PRINTED_STOP_INDEX } from '../src/data/ctaPrintedRoutes.js'

const byId = id => CAIRO_TERMINAL_COVERAGE.find(e => e.id === id)

test('57357 is a candidate against the printed «مستشفى 57357», and the printed row really ends there', () => {
  const entry = byId('cta_term_09')
  assert.equal(entry.status, 'candidate')
  assert.equal(entry.candidates.length, 1)
  const [candidate] = entry.candidates
  assert.equal(candidate.printed, 'مستشفى 57357')
  assert.ok(CTA_PRINTED_STOP_INDEX[candidate.printed], 'the candidate name is not printed in the document')
  const ends = CTA_PRINTED_ROUTES.filter(r => {
    const seg = r.segments || []
    return seg[0] === candidate.printed || seg[seg.length - 1] === candidate.printed
  })
  assert.equal(ends.length, candidate.asRouteEnd, 'the candidate claims a different number of ends than the document has')
  assert.deepEqual([...new Set(ends.map(r => r.page))].sort((a, b) => a - b), candidate.pages)
})

test('مدينة الرحاب is a candidate against the printed stop «الرحاب» and ends no row', () => {
  const entry = byId('cta_term_67')
  assert.equal(entry.status, 'candidate')
  assert.equal(entry.candidates[0].printed, 'الرحاب')
  assert.ok(CTA_PRINTED_STOP_INDEX['الرحاب'])
  assert.equal(entry.candidates[0].asRouteEnd, 0, 'the document prints the name as a stop, never as an end')
})

test('the ten the document does not name say so, and none of them pretends to be a candidate', () => {
  const named = ['cta_term_29', 'cta_term_30', 'cta_term_35', 'cta_term_50', 'cta_term_51', 'cta_term_52', 'cta_term_53', 'cta_term_54', 'cta_term_55', 'cta_term_56']
  for (const id of named) {
    const entry = byId(id)
    assert.equal(entry.status, 'unmatched', id + ' changed status without a printed form to stand on')
    assert.equal(entry.documentedAs, 'الوثيقة مش بتذكرهم', id + ' does not record what the document says')
    assert.equal(entry.candidates, undefined, id + ' carries a candidate it cannot back')
  }
  assert.equal(cairoTerminalsByStatus('unmatched').length, 10)
  assert.equal(cairoTerminalsByStatus('candidate').length, 4)
})
