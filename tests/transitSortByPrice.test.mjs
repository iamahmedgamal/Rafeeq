import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')

test('the trips can be ordered by price, cheapest first', () => {
  // The control moved into the tab's one filter sheet; the ordering it drives is the same one.
  const filters = fs.readFileSync(new URL('../src/components/TrainsFilters.jsx', import.meta.url), 'utf8')
  assert.match(src, /const sortBy=sort/)
  assert.match(filters, /\['cheap',\s*'الأرخص أولاً'\]/, 'the control is on the screen')
  assert.match(src, /const minFare=row=>Math\.min\(\.\.\.row\.fares\.map\(\(\[,fare\]\)=>Number\(fare\)\)\.filter\(Number\.isFinite\),Infinity\)/, 'the order uses the cheapest class each train actually shows, and a fare printed as text is not a number to sort by')
  assert.match(src, /sortBy==='cheap'\?\[\.\.\.kept\]\.sort\(\(a,b\)=>minFare\(a\.row\)-minFare\(b\.row\)\):kept/, 'default stays in departure order')
})
