import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { wordsMatch } from '../src/utils/searchWords.js'

// Ahmed's third annex, item 44: the country picker listed every country with no search and no grouping. Egypt
// stays first, the rest sit under «دول أخرى», and the box above filters them with the app's own Arabic rule.
// The governorate list is deliberately untouched: it needs a source before it can be published.
const src = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')

test('Egypt stays the first real choice', () => {
  assert.match(src, /<option value="EG">مصر \(محافظات ومدن\)<\/option>/)
})

test('the rest of the world is one named group', () => {
  assert.match(src, /<optgroup label="دول أخرى">/)
  assert.match(src, /wordsMatch\(c\.name, countryQ\) \|\| c\.code === shownCountry/)
})

test('the search box is Arabic only and uses the shared rule', () => {
  assert.match(src, /placeholder="دوّر على الدولة" aria-label="بحث في الدول"/)
  assert.match(src, /import \{ wordsMatch \} from '\.\.\/utils\/searchWords'/)
  assert.ok(wordsMatch('السعودية', 'سعود'), 'the rule finds a country name without its «ال»')
})
