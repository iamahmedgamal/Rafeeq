import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BRT_ROUTE, canonicalBrtStation, solveBrtRoute } from '../src/data/transit.js'

// Old BRT names carried the interchange hint inside the name; the clean name lives in
// BRT_ROUTE.stations and the hint in stationHints. A saved/fixture old name must still solve:
// before the alias map, every ordered pair touching one of the five renamed stations (270 of
// 870) returned null.
const LEGACY = {
  'المرج (تبادلية مترو 1)': 'المرج',
  'عدلي منصور (تبادلية مترو 3 وLRT)': 'عدلي منصور',
  'المشير طنطاوي (مونوريل)': 'المشير طنطاوي',
  'الزهراء (مترو 1)': 'الزهراء',
  'صن كابيتال (طريق الفيوم)': 'صن كابيتال',
}

test('legacy BRT names canonicalise to the clean station names', () => {
  for (const [oldName, clean] of Object.entries(LEGACY)) {
    assert.equal(canonicalBrtStation(oldName), clean)
    assert.ok(BRT_ROUTE.stations.includes(clean))
  }
  assert.equal(BRT_ROUTE.stations.length, 30)
  assert.equal(canonicalBrtStation('محطة مش موجودة'), null)
})

test('all 870 ordered BRT pairs solve, including the 270 touching renamed stations', () => {
  const renamed = new Set(Object.values(LEGACY))
  const names = BRT_ROUTE.stations.map(s => {
    const old = Object.keys(LEGACY).find(k => LEGACY[k] === s)
    return old || s
  })
  let total = 0, touchingRenamed = 0, nulls = 0
  for (const a of names) for (const b of names) {
    if (a === b) continue
    total++
    if (renamed.has(canonicalBrtStation(a)) || renamed.has(canonicalBrtStation(b))) touchingRenamed++
    const r = solveBrtRoute(a, b)
    if (!r) nulls++
    else {
      assert.equal(r.from, canonicalBrtStation(a))
      assert.equal(r.to, canonicalBrtStation(b))
      assert.equal(r.steps[0], r.from)
      assert.equal(r.steps[r.steps.length - 1], r.to)
    }
  }
  assert.equal(total, 870)
  assert.equal(touchingRenamed, 270)
  assert.equal(nulls, 0)
})

test('same station under old and new name is still no trip', () => {
  assert.equal(solveBrtRoute('المرج (تبادلية مترو 1)', 'المرج'), null)
})
