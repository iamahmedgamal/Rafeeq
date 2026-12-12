import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { OVERVIEW_VIEW_KEY, readViewState, saveViewState } from '../src/admin/overviewViewState.js'

const memory = () => {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}

// The overview unmounts on every tab change, so a period held in plain component state came back as «7 أيام» the
// moment someone opened another section. The choice is a view preference and belongs to the session.
test('the period and the chart view survive leaving the screen and coming back', () => {
  const s = memory()
  saveViewState({ range: '90', chartView: 'events' }, s)
  assert.deepEqual(readViewState(s), { range: '90', chartView: 'events' })
})

test('an empty session starts on the documented defaults', () => {
  assert.deepEqual(readViewState(memory()), { range: '7', chartView: 'first' })
})

test('a stored value this build does not know falls back instead of blanking the screen', () => {
  const s = memory()
  s.setItem(OVERVIEW_VIEW_KEY, JSON.stringify({ range: '365', chartView: 'whatever' }))
  assert.deepEqual(readViewState(s), { range: '7', chartView: 'first' })
  s.setItem(OVERVIEW_VIEW_KEY, 'not json')
  assert.deepEqual(readViewState(s), { range: '7', chartView: 'first' })
})

test('a blocked session store neither throws nor loses the screen', () => {
  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  assert.deepEqual(readViewState(blocked), { range: '7', chartView: 'first' })
  assert.deepEqual(saveViewState({ range: '30', chartView: 'events' }, blocked), { range: '30', chartView: 'events' })
})

test('the overview reads its filter from the session instead of resetting it on mount', () => {
  const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
  assert.match(src, /const \[range, setRange\] = useState\(\(\) => readViewState\(\)\.range\)/)
  assert.match(src, /const \[chartView, setChartView\] = useState\(\(\) => readViewState\(\)\.chartView\)/)
  assert.match(src, /useEffect\(\(\) => \{ saveViewState\(\{ range, chartView \}\) \}, \[range, chartView\]\)/)
  assert.doesNotMatch(src, /const \[range, setRange\] = useState\('7'\)/)
})
