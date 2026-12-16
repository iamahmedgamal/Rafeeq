// The train filter has to name the two families Ahmed asked for by name («روسي» and «تحيا مصر») as chips of
// their own. The booking portal files both under its own type «Third Good Air» with class GA 2, so a chip can
// only be honest if it matches the train numbers our sourced rows name, and only if every one of those numbers
// came with a source. This test holds both halves of that.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TRAIN_CLASSES, TRAINS, RUSSIAN_TRAIN_NUMBERS, TAHYA_MISR_TRAIN_NUMBERS } from '../src/data/transit.js'
import { readFileSync } from 'node:fs'

const chips = TRAIN_CLASSES.map(c => c.id)

test('the train filter offers «روسي» and «تحيا مصر» as chips of their own', () => {
  assert.ok(chips.includes('روسي'), 'a «روسي» chip')
  assert.ok(chips.includes('تحيا مصر'), 'a «تحيا مصر» chip')
})

test('every chip the screen shows still has a label a person reads', () => {
  for (const c of TRAIN_CLASSES) assert.ok(String(c.label || '').trim(), `chip ${c.id} has a label`)
})

test('the numbers behind each chip are rows our data sourced', () => {
  const russian = TRAINS.filter(r => String(r.type || '').includes('روسي'))
  const tahya = TRAINS.filter(r => String(r.type || '').includes('تحيا مصر'))
  assert.ok(russian.length > 0, 'the data names at least one Russian train')
  assert.ok(tahya.length > 0, 'the data names at least one Tahya Misr train')
  // A row either points at the page its numbers came from, or says in words that the page had no numbers for it.
  // Train 4603 «تحيا مصر» is the second kind: the booking site does not offer Suez, and the row says so.
  for (const r of [...russian, ...tahya]) {
    const sourced = String(r.source || '').startsWith('https://')
    const declared = r.unconfirmed === true && String(r.checkNote || '').trim().length > 20
    assert.ok(sourced || declared, `train ${r.no} carries its source or says why it has no numbers`)
  }
  assert.deepEqual(RUSSIAN_TRAIN_NUMBERS, russian.map(r => String(r.no).match(/\d{1,5}/)[0]))
  assert.deepEqual(TAHYA_MISR_TRAIN_NUMBERS, tahya.map(r => String(r.no).match(/\d{1,5}/)[0]))
})

test('the chip matches on the train number, not on a class word the portal does not print', () => {
  const source = readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')
  assert.ok(source.includes("'روسي':row=>RUSSIAN_TRAIN_NUMBERS.includes(String(row.no))"), 'روسي matches the number')
  assert.ok(source.includes("'تحيا مصر':row=>TAHYA_MISR_TRAIN_NUMBERS.includes(String(row.no))"), 'تحيا مصر matches the number')
})
