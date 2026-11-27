import test from 'node:test'
import assert from 'node:assert/strict'
import { haversineKm, mapsDirectionsUrl, nearestAcross, distanceLabel } from '../src/utils/nearest.js'

const CAIRO = [30.0444, 31.2357]
const pools = [
  { kind: 'metro', label: 'مترو', items: [
    { name: 'قريبة', lat: 30.05, lng: 31.24 },
    { name: 'بعيدة', lat: 29.85, lng: 31.33 },
    { name: 'بدون-إحداثيات' },
    { name: 'مكسورة', lat: 'abc', lng: 31 }
  ]},
  { kind: 'trains', label: 'قطار', items: [
    { name: 'رمسيس', lat: 30.0632, lng: 31.2468 }
  ]},
  { kind: 'microbus', label: 'ميكروباص', items: [] }
]

test('haversineKm is sane and symmetric', () => {
  const d = haversineKm(30.0444, 31.2357, 30.0632, 31.2468)
  assert.ok(d > 1.5 && d < 3, 'cairo centre to ramses ~2.4km, got ' + d)
  assert.ok(Math.abs(d - haversineKm(30.0632, 31.2468, 30.0444, 31.2357)) < 1e-9)
  assert.equal(haversineKm(1, 1, 1, 1), 0)
})

test('nearestAcross skips invalid coordinates and caps per kind and total', () => {
  const hits = nearestAcross(pools, ...CAIRO, { perKind: 1, total: 3 })
  assert.equal(hits.length, 2, 'microbus pool is empty, metro capped at 1')
  assert.equal(hits[0].name, 'قريبة')
  assert.equal(hits[1].name, 'رمسيس')
  assert.ok(hits.every(h => Number.isFinite(h.km) && h.url.includes('maps/dir')))
  assert.ok(!hits.some(h => h.name === 'بدون-إحداثيات' || h.name === 'مكسورة'))
  const two = nearestAcross(pools, ...CAIRO, { perKind: 2, total: 2 })
  assert.equal(two.length, 2)
  assert.ok(two[0].km <= two[1].km)
})

test('nearestAcross tolerates bad input', () => {
  assert.deepEqual(nearestAcross(null, ...CAIRO), [])
  assert.deepEqual(nearestAcross(pools, NaN, 31), [])
  assert.deepEqual(nearestAcross([{ kind: 'x', items: null }], ...CAIRO), [])
})

test('directions url and distance labels', () => {
  assert.equal(mapsDirectionsUrl(30.05, 31.24), 'https://www.google.com/maps/dir/?api=1&destination=30.05,31.24')
  assert.equal(distanceLabel(0.35), '350 م')
  assert.equal(distanceLabel(0.35, 'en'), '350 m')
  assert.equal(distanceLabel(2.34), '2.3 كم')
  assert.equal(distanceLabel(NaN), '')
})
