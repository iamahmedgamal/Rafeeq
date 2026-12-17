import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's third annex, item 44: the country picker listed every country with no search and no grouping. Egypt
// stays first and the rest sit under «دول أخرى».
// Decision (main, 9 Dec, item 23 of Ahmed's list): the search box above the picker is gone. «حسب موقعي» plus the
// two groups are the whole control - a country search that only filtered 60 names was one more box to read, and
// the governorate list is deliberately untouched: it needs a source before it can be published.
const src = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')

test('Egypt stays the first real choice', () => {
  assert.match(src, /<option value="EG">\{wt\("مصر \(محافظات ومدن\)"\)\}<\/option>/)
})

test('the rest of the world is one named group, unfiltered', () => {
  assert.match(src, /<optgroup label=\{wt\("دول أخرى"\)\}>/)
  assert.match(src, /PRAYER_COUNTRIES\.filter\(c => c\.code !== 'EG' \|\| c\.code === shownCountry\)\.map/)
})

test('the country search box is gone', () => {
  assert.ok(!src.includes('دوّر على الدولة'), 'the country search input is still in the prayer card')
  assert.ok(!src.includes('بحث في الدول'), 'the country search input is still in the prayer card')
  assert.ok(!src.includes('countryQ'), 'country search state survived the removal')
  assert.match(src, /<option value="">\{wt\("حسب موقعي"\)\}<\/option>/, 'the picker still starts on the device location')
})
