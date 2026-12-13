import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildOperators, fileReader, NAME_AR, SAMPLE_EXCLUDED } from '../scripts/gen-transport-operators.mjs'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const committed = JSON.parse(readFileSync('src/data/transportOperators.json', 'utf8'))
const fresh = buildOperators(idx, fileReader)

test('the operator file is what the rows say today', () => {
  assert.deepEqual(committed, fresh, 'src/data/transportOperators.json is stale: run node scripts/gen-transport-operators.mjs')
})

test('every operator carries the Arabic name the screen will print', () => {
  for (const [date, list] of Object.entries(committed.sets)) {
    for (const o of list) assert.ok(o.nameAr, date + ': ' + o.operator + ' has no Arabic name')
  }
  for (const o of Object.values(committed.sets).flat()) assert.equal(o.nameAr, NAME_AR[o.operator], o.operator)
})

test('the sample sentence names the operators the data carries, minus the one it explains separately', () => {
  const all = new Set(Object.values(committed.sets).flat().map(o => o.operator))
  const sample = [...all].filter(o => o !== SAMPLE_EXCLUDED)
  assert.ok(sample.length >= 2, 'sample operators: ' + sample.length)
  // High Jet left with the 2026-12-12 set on 13 Dec 2026 (its rows were all in that set), so the pin is on the two
  // operators the live sets carry: Go Bus and Super Jet. A set that gains or loses an operator still moves this.
  assert.ok(sample.includes('Go Bus'), 'Go Bus is in the data and has to be in the sample list')
  assert.ok(sample.includes('Super Jet (Arab Union for Land Transport)'), 'Super Jet rows now carry Arabic names, so the sentence names it')
  assert.equal(committed.meta.sampleExcluded, SAMPLE_EXCLUDED)
})
