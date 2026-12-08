// Two cards that print the same name and the same stand are the same choice to a person standing in the street, so the
// card prints the town for exactly those rows and leaves every other card alone.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { MICROBUS_HUBS } from '../src/data/transit.js'
import { hubLabelCollisions, hubLabelKey } from '../src/utils/transitHubs.js'

const src = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

test('the bundled table has exactly one name-and-stand clash, and it is the two Sharqia stands', () => {
  const clash = hubLabelCollisions(MICROBUS_HUBS)
  assert.equal(clash.size, 1)
  const rows = MICROBUS_HUBS.filter(hub => clash.has(hubLabelKey(hub)))
  assert.deepEqual(rows.map(r => r.id).sort(), ['mb_hihya', 'mb_minya_elqamh'])
  assert.deepEqual(rows.map(r => r.centre).sort(), ['مركز منيا القمح', 'مركز ههيا'])
})

test('a row whose name and stand are its own is not marked', () => {
  const clash = hubLabelCollisions([{ hub: 'موقف أ', place: 'أمام المحكمة' }, { hub: 'موقف ب', place: 'خلف المجلس' }])
  assert.equal(clash.size, 0)
  assert.equal(hubLabelCollisions(null).size, 0)
})

test('the card prints the town only for the rows in the clash', () => {
  assert.match(src, /const hubLabelClash=hubLabelCollisions\(allHubs\)/)
  assert.match(src, /hubLabelClash\.has\(hubLabelKey\(h\)\)&&h\.centre/)
})
