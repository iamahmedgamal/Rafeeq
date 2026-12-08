import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

// Two lists printed a true count and rendered fewer rows with nothing to press. A number on screen has to be
// reachable: either every row is rendered, or a control opens the rest.
test('the trip expense log renders every trip it counts', () => {
  const src = read('src/components/Transit.jsx')
  assert.ok(!src.includes('tripLogs.slice(0,8)'), 'no cap between the count and the rows')
  assert.ok(src.includes('سجل مصاريف مشاويري ({arabicCount(tripLogs.length,TRIP_COUNT)})'), 'the header still states the count, in Arabic grammar')
  assert.ok(src.includes('{tripLogs.map(lg=>('), 'and the list renders all of them')
})

test('the offices list offers a control instead of stopping at 60', () => {
  const src = read('src/components/OfficesDirectory.jsx')
  assert.ok(!src.includes('{shown.slice(0,60).map('), 'the list is no longer hard-capped')
  assert.ok(src.includes('{(showAll?shown:shown.slice(0,60)).map('), 'the first page is still bounded')
  assert.ok(src.includes('عرض باقي النتائج'), 'and the rest is one press away')
})
