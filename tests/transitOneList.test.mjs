import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the trains tab has one list, not a second answer to the same question', () => {
  const t = read('Transit.jsx')
  assert.equal(t.includes('filteredTrains.map('), false, 'the second train list is gone')
  assert.equal(t.includes('aria-label="محطة قيام القطار"'), false, 'the duplicate station select is gone')
  assert.equal(t.includes('aria-label="محطة وصول القطار"'), false, 'the duplicate destination select is gone')
  assert.equal((t.match(/<EnrDatedSamples/g) || []).length, 1, 'the recorded list is the only list on the tab')
})

// The chips used to sit loose above the list. They now live in the tab's one filter sheet, and the list still
// receives them: the sheet narrows the same single list, it did not become a second place that answers.
test('one filter sheet filters that one list', () => {
  const t = read('Transit.jsx')
  const list = t.indexOf('<EnrDatedSamples')
  const sheet = t.indexOf('<TrainsFilters')
  assert.ok(list > -1 && sheet > -1 && sheet > list, 'the one filter sheet sits after the list it narrows')
  const oneList = /<EnrDatedSamples period=\{trainFilters\.period\} klass=\{trainFilters\.klass\} sort=\{trainFilters\.sort\} fromName=\{trainRoute\.from\} toName=\{trainRoute\.to\} remoteRows=\{remoteTransit\}\/>/
  assert.match(t, oneList, 'the list receives the sheet filters, the route the search handed it, and the dashboard rows read for it')
  // The braces are escaped so the pattern proves the literal props, and this line proves it can still fail:
  // the same line with the route's other end in it must not match.
  const wrongList = '<EnrDatedSamples period={trainFilters.period} klass={trainFilters.klass} sort={trainFilters.sort} fromName={trainRoute.to} toName={trainRoute.to} remoteRows={remoteTransit}/>'
  assert.doesNotMatch(wrongList, oneList, 'the pattern tells one end of the route from the other')
  assert.equal(t.includes('setTrainPeriod'), false, 'no loose period chips are left on the tab body')
})

test('the recorded list applies the chips to its own rows', () => {
  const s = read('EnrDatedSamples.jsx')
  assert.match(s, /trainDeparturePeriod\(row\.dep\.slice\(11,16\)\)/)
  assert.match(s, /const CLASS_FILTERS=\{/)
  assert.match(s, /const classOk=CLASS_FILTERS\[klass\]\|\|\(\(\)=>true\)/)
})
