// The dashboard says out loud how much of the bundled microbus table has no priced source, so a placeholder cannot pass
// for a finished row.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { MICROBUS_HUBS } from '../src/data/transit.js'
import { unfilledFareRows } from '../src/utils/microbusFareRows.js'

const src = fs.readFileSync(new URL('../src/admin/AdminTransitRecords.jsx', import.meta.url), 'utf8')

test('the transit records screen counts the bundled hub rows that carry no priced source', () => {
  assert.match(src, /import \{unfilledFareRows\} from '\.\.\/utils\/microbusFareRows'/, 'the count comes from the fare rule, not from a number typed on the screen')
  assert.match(src, /unfilledFareRows\(MICROBUS_HUBS\)/, 'the count is computed from the bundled table itself')
  assert.match(src, /من غير سعر موثّق بصفحة ويوم/, 'the screen says what is missing, not just how many')
  assert.match(src, /collectionName==='transitData'/, 'it is shown on the transit records screen only')
})

test('the number it prints is the table\'s own number', () => {
  assert.deepEqual(unfilledFareRows(MICROBUS_HUBS), { unfilled: 65, total: 77 })
})
