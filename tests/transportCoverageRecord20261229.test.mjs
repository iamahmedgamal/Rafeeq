// A short day is short in writing.
//
// 29 Dec 2026: 2026-12-30 was written with 458 rows over 48 origins while 42 origins never answered, and the index said
// nothing about it - the day looked like a day, and only the gate's refusal line knew the difference. Every day now
// carries the count it was read to and the names it is missing (main: «الغياب مايبقاش صامت»), and the gap is repaired
// in stages instead of asking forty-two origins back to back.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { coverageFor } from '../scripts/transport-fetch.mjs'

const index = () => ({
  meta: { busesBaseline: { origins: ['التجمع الخامس', 'الجيزة', 'ستودا'] } },
  buses: { sets: { '2026-12-30': { total: 458, origins: [{ origin: 'الجيزة' }] } } },
})

test('coverage names the rows, the origins read and the origins missing', () => {
  const got = coverageFor(index(), '2026-12-30')
  assert.equal(got.rows, 458)
  assert.equal(got.originsRead, 1)
  assert.equal(got.originsExpected, 3)
  assert.deepEqual(got.originsMissing, ['التجمع الخامس', 'ستودا'])
})

test('a day the index does not carry is missing every origin, not zero', () => {
  const got = coverageFor(index(), '2026-12-29')
  assert.equal(got.rows, 0)
  assert.equal(got.originsRead, 0)
  assert.equal(got.originsMissing.length, 3)
})

test('the writer records coverage for every day it carries', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(src, /index\.meta\.coverage\[day\] = coverageFor\(index, day\)/)
})

test('the gap is repaired ten origins at a time with a pause between pairs', () => {
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const step = yml.slice(yml.indexOf('name: Read the origins the day is missing'), yml.indexOf('name: Merge the train set'))
  assert.match(step, /head -n "\$\{GAP_MAX_ORIGINS:-10\}"/, 'ten origins a run, the rest stay on the list')
  assert.match(step, /--pace "\$\{GAP_PACE_MS:-4000\}"/, 'four seconds between pairs, not four hundred milliseconds')
  assert.match(step, /GOBUS_BREAKER=off/)
})
