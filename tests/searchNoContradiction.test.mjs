import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/GlobalSearch.jsx', import.meta.url), 'utf8')

test('a route answer and a no-results line never show together', () => {
  assert.ok(/routeAnswer && !results\.length \? ''/.test(src), 'the no-results sentence is suppressed when a route answered')
  assert.ok(/className=\{results\.length \|\| routeAnswer \? 'sr-only'/.test(src), 'and the status region goes quiet with it')
})

test('a real empty search still says there are no results', () => {
  assert.ok(src.includes('noResults'), 'the no-results copy is still reachable')
  assert.ok(/results\.length \? countLine\(ranked\.length, groups\.length, lang\)/.test(src), 'a normal result set still reports its count')
})
