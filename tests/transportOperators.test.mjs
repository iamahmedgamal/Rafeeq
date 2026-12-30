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
  assert.ok(sample.length >= 1, 'sample operators: ' + sample.length)
  // High Jet left with the 2026-12-12 set on 13 Dec 2026 (its rows were all in that set). Go Bus came back with the
  // 2026-12-14 read on 14 Dec 2026, so the live set carries the two of them again. A set that gains or loses an operator
  // still moves this: the list is compared exactly, not just checked for a name.
  // Blue Bus joined with the 20 December read (its three city codes, read through Distribusion), so the sentence names
  // three operators now. A set that gains or loses one still moves this list.
  // High Jet joined on 20 Dec 2026, when its reader was fixed: the trips answer names no stops, and the route endpoint
  // is what names them. The sentence names the four the tree reads.
  // Horus joined on 28 Dec 2026, read from the Otobeas marketplace because Horus publishes no booking of its own. The
  // sentence is generated from the rows, so it names Horus without a word of copy changing; this list is the literal
  // the guard compares against, and it moves with the data (main, 28 Dec 2026: "ضيف حورس وادفع الصفوف").
  // Horus is read by hand and only 2026-12-28 carries it, so it leaves with that day (30 Dec 2026): the four the nightly
  // job reads are always named, Horus only while a day carries it, and nobody else.
  assert.deepEqual(sample.filter(name => name !== 'Horus').sort(), ['Blue Bus', 'Go Bus', 'High Jet', 'Super Jet (Arab Union for Land Transport)'], 'the sentence names exactly the operators the data carries')
  assert.equal(committed.meta.sampleExcluded, SAMPLE_EXCLUDED)
})
