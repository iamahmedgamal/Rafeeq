import test from 'node:test'
import assert from 'node:assert/strict'
import { completeDhikr, dhikrRemaining, isSetComplete, resetDhikr, setProgress, stepDhikr } from '../src/utils/dhikrProgress.js'

const subhan = { id: 'm_subhan', count: 100 }
const sayyid = { id: 'm_sayyid', count: 1 }
const set = [subhan, sayyid]

test('a dhikr nobody touched still has its full count left', () => {
  assert.equal(dhikrRemaining({}, subhan), 100)
  assert.equal(dhikrRemaining(undefined, sayyid), 1)
  assert.equal(dhikrRemaining({ m_subhan: 40 }, subhan), 40)
})

test('one tap takes exactly one off and never goes below zero', () => {
  let counts = {}
  counts = stepDhikr(counts, subhan)
  assert.equal(dhikrRemaining(counts, subhan), 99)
  counts = stepDhikr(counts, subhan, 9)
  assert.equal(dhikrRemaining(counts, subhan), 90)
  counts = stepDhikr(counts, sayyid)
  assert.equal(counts.m_sayyid, 0, 'the stored count lands on zero, not below it')
  counts = stepDhikr(counts, sayyid)
  assert.equal(counts.m_sayyid, 0, 'the stored count never goes negative: it is saved and shown as it is')
  counts = stepDhikr(counts, subhan, 0)
  assert.equal(dhikrRemaining(counts, subhan), 89, 'a step of zero still counts as the one tap that called it')
})

test('«تم» finishes the dhikr in one press', () => {
  const counts = completeDhikr({}, subhan)
  assert.equal(dhikrRemaining(counts, subhan), 0)
})

test('reset puts the dhikr back to its full count by dropping the key', () => {
  const counts = resetDhikr({ m_subhan: 0, m_sayyid: 0 }, subhan)
  assert.equal(dhikrRemaining(counts, subhan), 100)
  assert.equal('m_subhan' in counts, false, 'the key is dropped so a changed count starts from the new number')
  assert.equal(counts.m_sayyid, 0, 'resetting one dhikr leaves the others alone')
})

test('a set is complete only when every dhikr in it is at zero', () => {
  assert.equal(isSetComplete(set, {}), false, 'an untouched set is not complete')
  assert.equal(isSetComplete(set, { m_subhan: 0 }), false, 'one dhikr left is not complete')
  assert.equal(isSetComplete(set, { m_subhan: 0, m_sayyid: 0 }), true)
  assert.equal(isSetComplete([], {}), false, 'a set with no items is not a finished set')
})

test('progress counts what is left in repetitions, not how many taps happened', () => {
  const p = setProgress(set, { m_subhan: 60 })
  assert.equal(p.total, 2)
  assert.equal(p.done, 0)
  assert.equal(p.taps, 101, '100 for سبحان الله and 1 for سيد الاستغفار')
  const done = setProgress(set, { m_subhan: 0, m_sayyid: 0 })
  assert.equal(done.done, 2)
})
