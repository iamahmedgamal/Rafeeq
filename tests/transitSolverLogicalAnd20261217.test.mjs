import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { solveBrtRoute, solveLrtOrMonorailRoute, solveMetroRoute } from '../src/data/transit.js'

// Regression 2026-12-17: five `&&` in the route solvers had degraded to
// bitwise `&`. That is not cosmetic: `seen & seen.cost<=cur.cost` evaluates
// seen.cost even when seen is undefined (crash on the first frontier pop),
// and `i===0 & path[1]` is always 0, so the boarding step lost its line.
test('solver bodies contain no bitwise & where a logical && belongs', () => {
  const src = readFileSync(new URL('../src/data/transit.js', import.meta.url), 'utf8')
  for (const name of ['solveMetroRoute', 'solveBrtRoute', 'solveLrtOrMonorailRoute']) {
    const start = src.indexOf(`export function ${name}`)
    assert.ok(start >= 0, name)
    const body = src.slice(start, src.indexOf('\nexport ', start + 1))
    const bad = body.split('\n').filter((l) => /[^&]&[^&]/.test(l.replace(/'[^']*'/g, "''")))
    assert.deepEqual(bad, [], `${name}: ${bad.join(' | ')}`)
  }
})

test('metro solver runs and the boarding step carries its line', () => {
  const r = solveMetroRoute('المعادي', 'الاستاد')
  assert.ok(r)
  assert.equal(r.count, 17) // boarding station included
  assert.equal(r.fare, 15)
  assert.deepEqual(r.steps[0], { station: 'المعادي', line: 'line1' })
  assert.equal(r.interchanges.length, 1)
})

test('lrt and brt solvers still solve end to end', () => {
  const lrt = solveLrtOrMonorailRoute('lrt', 'عدلي منصور', 'مدينة المعرفة')
  assert.ok(lrt)
  assert.equal(lrt.count, 8)
  assert.equal(typeof lrt.otherFareUnpublished, 'boolean')
  const brt = solveBrtRoute('الإسكندرية الزراعي', 'مسطرد')
  assert.ok(brt)
  assert.equal(brt.count, 5)
})
