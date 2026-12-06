import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { quickTemp } from '../src/utils/infantLog.js'

test('a typed temperature becomes a vitals temp reading for that child', () => {
  const q = quickTemp({ vitals: [], memberId: 'c1', value: '38.4', now: 1000 })
  assert.equal(q.vitals.length, 1)
  assert.deepEqual([q.vitals[0].type, q.vitals[0].memberId, q.vitals[0].v, q.vitals[0].at], ['temp', 'c1', 38.4, 1000])
})
test('existing readings are kept and the input list is not changed', () => {
  const old = Object.freeze([Object.freeze({ id: 'v0', memberId: 'c1', type: 'sugar', v: 90, at: 1, ctx: 'random', note: '' })])
  const q = quickTemp({ vitals: old, memberId: 'c1', value: '37' })
  assert.equal(q.vitals.length, 2); assert.equal(old.length, 1)
})
test('a rejected number writes nothing to vitals', () => {
  for (const v of ['52', '12', 'abc', '']) assert.equal(quickTemp({ vitals: [], memberId: 'c1', value: v }).vitals, null)
})
test('Family passes vitals to the tracker and the tracker writes through quickTemp', () => {
  const fam = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')
  const it = readFileSync(new URL('../src/components/InfantTracker.jsx', import.meta.url), 'utf8')
  assert.ok(fam.includes('<InfantTracker activeChild={active} vitals={vitals} setVitals={setVitals}/>'))
  assert.ok(it.includes('quickTemp({ vitals, memberId: activeChild.id, value: tempVal })'))
  assert.ok(it.includes('if (q.vitals) setVitals(q.vitals)'))
})
