import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')

test('the trips can be ordered by price, cheapest first', () => {
  assert.match(src, /const \[sortBy,setSortBy\]=useState\('time'\)/)
  assert.match(src, /\['cheap','الأرخص أولاً'\]/, 'the control is on the screen')
  assert.match(src, /const minFare=row=>Math\.min\(\.\.\.row\.fares\.map\(\(\[,fare\]\)=>Number\(fare\)\)\)/, 'the order uses the cheapest class each train actually shows')
  assert.match(src, /sortBy==='cheap'\?\[\.\.\.kept\]\.sort\(\(a,b\)=>minFare\(a\.row\)-minFare\(b\.row\)\):kept/, 'default stays in departure order')
})
