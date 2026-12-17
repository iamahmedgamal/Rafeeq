import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's third annex: two country names, one loading line that said «السجلات» on a products screen,
// and a «تم الحل (0)» chip that counted nothing.
const countries = readFileSync(new URL('../src/data/prayerCountries.js', import.meta.url), 'utf8')
const ui = readFileSync(new URL('../src/utils/uiText.js', import.meta.url), 'utf8')
const community = readFileSync(new URL('../src/components/Community.jsx', import.meta.url), 'utf8')

test('the two country names are spelled correctly', () => {
  assert.ok(countries.includes("name: 'المكسيك'"), 'Mexico is still «المسكيك»')
  assert.ok(countries.includes("name: 'الجبل الأسود'"), 'Montenegro is still missing its hamza')
  assert.ok(!countries.includes("'المسكيك'"))
  assert.ok(!countries.includes("'الجبل الاسود'"))
})

test('the products loading line no longer says «السجلات»', () => {
  assert.ok(ui.includes("'products-loading-records': 'جاري تحميل النتايج…'"))
  assert.ok(!ui.includes('جاري تحميل السجلات'))
  assert.ok(ui.includes("'products-filter-heading': 'فلترة النتايج'"), 'the filter heading must stay as it is')
})

test('the solved chip only shows a count when there is one', () => {
  assert.ok(!community.includes('تم الحل ({posts.filter(p => !!p.acceptedCommentId).length})'), 'the chip still prints (0)')
  assert.match(community, /\{communityText\(lang,'تم الحل'\)\}\{\(\(\) => \{ const n = posts\.filter\(p => !!p\.acceptedCommentId\)\.length; return n > 0 \? ` \(\$\{n\}\)` : '' \}\)\(\)\}/)
})
