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

test('the chips filter that one list, above it', () => {
  const t = read('Transit.jsx')
  const chips = t.indexOf('setTrainPeriod')
  const list = t.indexOf('<EnrDatedSamples')
  assert.ok(chips > -1 && list > -1 && chips < list, 'the chips come before the list they filter')
  assert.match(t, /<EnrDatedSamples period=\{trainPeriod\} klass=\{trainClass\} focusStation=\{trainFocusQ\}\/>/, 'the list receives both chips and the station the search handed it')
})

test('the recorded list applies the chips to its own rows', () => {
  const s = read('EnrDatedSamples.jsx')
  assert.match(s, /trainDeparturePeriod\(row\.dep\.slice\(11,16\)\)/)
  assert.match(s, /const CLASS_FILTERS=\{/)
  assert.match(s, /const classOk=CLASS_FILTERS\[klass\]\|\|\(\(\)=>true\)/)
})
