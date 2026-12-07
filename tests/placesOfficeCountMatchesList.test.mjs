import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { getGovernorate } from '../src/utils/placeStatus.js'
import * as discovery from '../src/utils/placeDiscovery.js'
const { officesToggleLabel } = discovery

const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

// The offices list prints one count above the rows. بطاقة الرقم القومي carries 42 offices, 11 of them in Cairo,
// so with the Cairo chip on the list holds 11 rows while the count kept saying 42. The data says the count was
// not wrong and the other 31 are not unreachable: every one of the 42 falls under a chip. What was wrong is that
// the count stated the unfiltered total while the view held a filtered list. The count now follows the view.

test('the count states the rows the view holds, and the total it was narrowed from', () => {
  assert.equal(officesToggleLabel(11, 42), 'كل المكاتب (11 من 42)')
  assert.equal(officesToggleLabel(42, 42), 'كل المكاتب (42)')
  assert.equal(officesToggleLabel(0, 42), 'كل المكاتب (0 من 42)')
})

test('the count and the rows are built from the same list', () => {
  const src = read('src/components/Places.jsx')
  assert.ok(src.includes('officesToggleLabel(filteredList.length,list.length)'), 'the count follows the rendered rows')
  assert.ok(!src.includes('كل المكاتب (${list.length})'), 'the count no longer prints the unfiltered total as if it were the list')
})

test('id-card: the 42 offices all sit under a governorate chip, so none of them is out of reach', () => {
  const list = PLACES_BY_SERVICE['id-card'] || []
  assert.equal(list.length, 42)
  assert.equal(list.filter(p => getGovernorate(p.name) === 'القاهرة').length, 11, 'the Cairo chip is the 11 the review counted')
  const groups = new Map()
  for (const p of list) {
    const g = getGovernorate(p.name)
    groups.set(g, (groups.get(g) || 0) + 1)
  }
  assert.deepEqual([...groups.values()].reduce((a, b) => a + b, 0), 42, 'every office belongs to one of the chips')
  assert.ok([...groups.values()].every(n => n > 0), 'and no chip is empty')
})
