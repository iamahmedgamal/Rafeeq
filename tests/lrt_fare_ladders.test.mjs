import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { lrtOrMonorailFare, solveLrtOrMonorailRoute, LRT_AND_MONORAIL } from '../src/data/transit.js'

test('LRT fare ladder 10/15/20 matches its fare table', () => {
  const l = [1, 3, 4, 7, 8, 20].map(n => lrtOrMonorailFare('lrt', n))
  assert.deepEqual(l, [10, 10, 15, 15, 20, 20])
})

test('east monorail ladder 20/40/55/80 matches its fare table', () => {
  const l = [1, 5, 6, 10, 11, 15, 16, 22].map(n => lrtOrMonorailFare('monorail_east', n))
  assert.deepEqual(l, [20, 20, 40, 40, 55, 55, 80, 80])
})

test('west monorail has no announced fare: null, and the screen says so instead of null/NaN', () => {
  assert.equal(lrtOrMonorailFare('monorail_west', 5), null)
  const names = LRT_AND_MONORAIL.find(n => n.id === 'monorail_west').stations.map(s => s.name)
  const r = solveLrtOrMonorailRoute('monorail_west', names[0], names[2])
  assert.equal(r.fare, null)
  assert.match(fs.readFileSync('src/components/Transit.jsx', 'utf8'), /lrtSolved\.fare===null\?'التعريفة غير معلنة'/)
})

test('solver uses the ladder', () => {
  const lrt = LRT_AND_MONORAIL.find(n => n.id === 'lrt').stations.map(s => s.name)
  const r = solveLrtOrMonorailRoute('lrt', lrt[0], lrt[2])
  assert.equal(r.fare, lrtOrMonorailFare('lrt', r.count))
})
