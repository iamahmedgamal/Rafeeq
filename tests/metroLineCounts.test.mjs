import test from 'node:test'
import assert from 'node:assert/strict'
import { METRO_LINES } from '../src/data/transit.js'

// Every line states the count its own official document prints. The station list and the branch
// list are both parts of that count: line 3 runs 29 stations on the main alignment plus five more
// on the Cairo University branch, and counting only `stations` reads it as five short of the
// document when it is not.
test('every line holds exactly the number of stations its document prints', () => {
  for (const [key, line] of Object.entries(METRO_LINES)) {
    const unique = new Set([...(line.stations || []), ...(line.branch || [])])
    assert.equal(unique.size, line.officialCount, `${key}: ${unique.size} stations against official ${line.officialCount}`)
    assert.ok(line.officialSource, `${key} has no official source`)
    assert.ok(line.officialCheckedAt, `${key} has no checked date`)
  }
})

test('the counts the lines state are the ones the documents state', () => {
  assert.equal(METRO_LINES.line1.officialCount, 35)
  assert.equal(METRO_LINES.line2.officialCount, 20)
  assert.equal(METRO_LINES.line3.officialCount, 34)
  assert.equal(METRO_LINES.line4.officialCount, 17)
})

test('line 3 branch stations are named, and the branch leaves from Kit Kat', () => {
  const branch = METRO_LINES.line3.branch
  assert.equal(branch.length, 6)
  assert.equal(branch[0], 'الكيت كات')
  for (const name of ['التوفيقية', 'وادي النيل', 'جامعة الدول العربية', 'بولاق الدكرور', 'جامعة القاهرة']) {
    assert.ok(branch.some(n => n.replace(/\s+/g, '') === name.replace(/\s+/g, '')), `${name} is missing from the branch`)
  }
})

test('line 3 carries the phase every station was printed under', () => {
  const line = METRO_LINES.line3
  const names = [...line.stations, ...line.branch]
  for (const name of names) {
    assert.ok(line.stationPhases[name], `${name} has no phase`)
  }
  const counts = Object.values(line.stationPhases).reduce((acc, phase) => {
    acc[phase] = (acc[phase] || 0) + 1
    return acc
  }, {})
  // the sizes the portal prints, phase by phase: 5, 4, 4, 6, 5, 4, 6
  assert.deepEqual(counts, {
    'المرحلة الأولى — الجزء الأول': 5,
    'المرحلة الثانية — الجزء الأول': 4,
    'المرحلة الثالثة — الجزء الأول': 4,
    'المرحلة الثالثة — الجزء الثاني': 6,
    'المرحلة الثالثة — الجزء الثالث': 5,
    'المرحلة الرابعة — الجزء الأول': 4,
    'المرحلة الرابعة — الجزء الثاني': 6,
  })
  // the branch five are the phase 3 part 3 stations
  for (const name of ['التوفيقية', 'وادي النيل', 'جامعة الدول العربية', 'بولاق الدكرور', 'جامعة القاهرة']) {
    const key = Object.keys(line.stationPhases).find(k => k.replace(/\s+/g, '') === name.replace(/\s+/g, ''))
    if (key) assert.equal(line.stationPhases[key], 'المرحلة الثالثة — الجزء الثالث', name)
  }
  // and the counts did not move
  assert.equal(new Set(names).size, line.officialCount)
})
