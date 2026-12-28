// 28 Dec 2026: the app bundle carried Go Bus at 210 rows for the 28th while the published index held 566, read that
// morning. The day total was the one number anybody compared, and it had been fixed by hand, so the gap rode along and
// would have shipped: the site said 566 and the phone said 210 for the same day. A person reads one operator's rows, so
// the bundle is compared operator by operator, for every day it carries.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = p => JSON.parse(readFileSync(p, 'utf8'))
const bundle = read('src/data/transportPrices.index.json')
const published = read('public/data/transport-prices.index.json')

const operatorRows = (index, date) => {
  const out = {}
  for (const entry of (index?.buses?.sets?.[date]?.origins || [])) {
    const key = String(entry?.operator || '')
    out[key] = (out[key] || 0) + (Number(entry?.rows) || 0)
  }
  return out
}

test('every operator carries the same row count in the bundle as in the published index', () => {
  const days = Object.keys(bundle?.buses?.sets || {})
  assert.ok(days.length > 0, 'the bundle carries no bus day at all')
  const problems = []
  for (const date of days) {
    const mine = operatorRows(bundle, date)
    const theirs = operatorRows(published, date)
    for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
      if ((mine[key] || 0) !== (theirs[key] || 0)) problems.push(`${date} ${key || '(no operator)'}: bundle ${mine[key] || 0}, published ${theirs[key] || 0}`)
    }
  }
  assert.deepEqual(problems, [], 'operator rows differ between the bundle and the published index: ' + problems.join(' | '))
})

test('the bundle carries every operator the published index holds for that day', () => {
  for (const date of Object.keys(bundle?.buses?.sets || {})) {
    const mine = Object.keys(operatorRows(bundle, date)).sort()
    const theirs = Object.keys(operatorRows(published, date)).sort()
    assert.deepEqual(mine, theirs, `${date}: the bundle names a different set of operators than the published index`)
  }
})

test('the day totals agree too, so the operator comparison is not the only thing holding', () => {
  for (const date of Object.keys(bundle?.buses?.sets || {})) {
    assert.equal(Number(bundle.buses.sets[date]?.total) || 0, Number(published.buses.sets?.[date]?.total) || 0, `${date}: total rows`)
  }
})
