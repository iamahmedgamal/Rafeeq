import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex } from '../src/utils/globalSearch.js'
import { BRT_STATIONS } from '../src/data/transit.js'

// A mode word was appended to the station name, so a name that already ends in a parenthetical grew a
// second one: «محطة عدلي منصور (تبادلية مترو 3 وLRT) (BRT)». The mode label now leads the row as its own
// segment. Two kinds of trailing parenthetical are the authority's own wording, not a label we append:
// two service names («تحرير توكيل رسمي شامل (بنوك-عام) (عن نفسه)») and one station the source itself writes
// with its mode in brackets («المشير طنطاوي (مونوريل)», src/data/transit.js:704). The test excuses only a
// tail that is the source's own name, so an appended label still fails it.
const records = buildGlobalSearchIndex({})
const MODE_TAIL = /\(\s*(BRT|LRT|مترو|مونوريل|monorail|metro)\s*\)\s*$/i
const sourceNameTails = BRT_STATIONS.filter(n => MODE_TAIL.test(n))

test('a BRT row leads with its mode label', () => {
  const brt = records.filter(r => r.group === 'brt')
  assert.ok(brt.length > 0, 'there are BRT rows in the index')
  assert.deepEqual(brt.filter(r => !r.title.startsWith('BRT · ')).map(r => r.title), [])
})

test('no title ends with a mode word appended in parentheses', () => {
  const offenders = records.filter(r => MODE_TAIL.test(r.title) && !sourceNameTails.some(n => r.title.endsWith(n)))
  assert.deepEqual(offenders.map(r => r.title), [])
})

test('no title carries a mode word appended after another parenthetical', () => {
  assert.deepEqual(records.filter(r => /\)\s*\(\s*(BRT|LRT|مترو|مونوريل)\s*\)/i.test(r.title)).map(r => r.title), [])
})
