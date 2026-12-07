import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { transform } from 'esbuild'
import * as fees from '../src/utils/fees.js'

const { feeEstimate } = fees
const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

// The trips screen now adds a dated reported fee; the service wizard withheld its estimate for the same fee,
// because feeEstimate refused any input whose state was not 'current'. One policy: a fee states an amount or it
// does not, by the same predicate in both places.
const REPORTED = { label: 'عادية', price: '50', state: 'reported', sourceUrl: 'https://www.vetogate.com/5756380', sourceDate: '2026-10-24' }
const CURRENT = { label: 'رسم', price: '100', state: 'current' }

test('the wizard totals a dated reported fee instead of withholding the estimate', () => {
  const est = feeEstimate(REPORTED, [])
  assert.equal(est.unconfirmed, false, 'a dated reported fee is a stated amount')
  assert.deepEqual(est.total, { min: 50, max: 50 })
})

test('a reported fee is added to a current one across the missing papers', () => {
  assert.deepEqual(feeEstimate(CURRENT, [REPORTED]).total, { min: 150, max: 150 })
})

test('a fee that states no amount still withholds the estimate', () => {
  assert.equal(feeEstimate(REPORTED, [{ label: 'x', price: '45', state: 'undated' }]).total, null)
  assert.equal(feeEstimate({ label: 'x', price: '50' }, []).total, null)
  assert.equal(feeEstimate({ label: 'x', price: '', state: 'not_published' }, []).total, null)
})

test('the wizard shows the expected total and names the state it came from', () => {
  const src = read('src/App.jsx')
  assert.ok(src.includes("'إجمالي تقديري:'"), 'the plain expected-total label exists')
  assert.ok(src.includes('const feeTagNow=feeTag(pf)'), 'the state tag comes from the selected fee')
  assert.ok(src.includes('showTotal=!!totalRange'), 'the block is gated on the total existing')
  assert.ok(!src.includes('{!feeUnconfirmed&&ds.length>0&&extraDocsFee>0'), 'and no longer on the old unconfirmed flag')
  assert.ok(src.includes('feeUnconfirmed=feeIsUnconfirmed(pf)'), 'the duration tile keeps its own stricter reading')
})

test('App.jsx still parses as JSX with the total in it', async () => {
  await transform(read('src/App.jsx'), { loader: 'jsx' })
})
