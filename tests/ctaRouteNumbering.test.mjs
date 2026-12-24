// A rider reads a line number and believes it is the authority's own number. Our published rows cite the route
// document, so every number they show has to be one that document prints; and no row may take a printed fare from
// the tariff document, which lists a different set of lines (measured 24 December 2026: 0 of our 68 numbers).
import test from 'node:test'
import assert from 'node:assert/strict'
import { CAIRO_CTA_ROUTES } from '../src/data/cairoCtaRoutes.js'
import { CTA_PRINTED_ROUTES } from '../src/data/ctaPrintedRoutes.js'
import { CAIRO_BUS_TARIFF_LINES } from '../src/data/cairoBusTariffLines.js'
import { ctaNumberingProblems, tariffCoverage } from '../src/utils/ctaRouteNumbering.js'

test('every published line number is a number the route document prints', () => {
  assert.deepEqual(ctaNumberingProblems(CAIRO_CTA_ROUTES, CTA_PRINTED_ROUTES), [])
})

test('a number the route document does not print is reported, not shown', () => {
  const printed = [{ no: '59' }, { no: '910' }]
  const routes = [{ id: 'cta_59', no: 'هيئة النقل العام 59' }, { id: 'cta_77', no: 'هيئة النقل العام 77' }, { id: 'cta_x' }]
  const problems = ctaNumberingProblems(routes, printed)
  assert.deepEqual(problems, [
    { id: 'cta_77', kind: 'number-not-printed', number: 77 },
    { id: 'cta_x', kind: 'no-number' },
  ])
})

test('the tariff document covers none of the published lines, so no printed fare can be attached to them', () => {
  const coverage = tariffCoverage(CAIRO_CTA_ROUTES, CAIRO_BUS_TARIFF_LINES)
  assert.equal(coverage.published, CAIRO_CTA_ROUTES.length)
  assert.deepEqual(coverage.numbers, [], 'if this changes, a printed fare is now available for these lines: add it deliberately, with the document named on the row')
  assert.equal(coverage.inTariff, 0)
})
