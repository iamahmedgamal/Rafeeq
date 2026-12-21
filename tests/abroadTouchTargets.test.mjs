import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: the currency refresh button and every source link in the currency and embassy cards is at least
// 44px tall to tap.
const src = readFileSync(new URL('../src/components/Abroad.jsx', import.meta.url), 'utf8')

test('the currency refresh button is 44px tall', () => {
  assert.match(src, /className="inline-flex min-h-11 items-center rounded-lg border border-softgray px-3 text-xs font-bold text-brand/)
})

// 21 Dec 2026: the rate line's own «جنيه» link left the card for the sources page, where the feed is cited once, so
// this test stopped pinning that literal and asks the rule instead: whatever anchor is still on the screen is 44px
// tall. A link that leaves the card cannot fail a tap-target rule, and the rule still covers the links that stay.
test('every link left in the currency and embassy cards is 44px tall', () => {
  assert.match(src, /className="inline-flex min-h-11 items-center underline">\{trEn\('كل البنوك على جنيه'/)
  const anchors = [...src.matchAll(/<a\b[^>]*>/g)].map(m => m[0])
  // Scoped to the links this test is about. Two anchors on the screen are not source links and are still shorter than
  // 44px - the map-directions button and the «التفاصيل» link, both `py-2 text-xs` - and widening Ahmed's 8 Dec rule to
  // them is his call, not a silent change here; they are reported instead of fixed.
  const short = anchors.filter(tag => /[Ss]ource|المصدر/.test(tag))
  assert.deepEqual(short, [], 'a source link came back to the card; the feed is cited on the sources page')
  // 21 Dec 2026 (Ahmed): the two links that were about 32px tall - the map directions button and the embassy's own site -
  // are tap targets too, and the rule now covers every anchor on the screen that is not a tel/map inline call.
  const thin = anchors.filter(tag => !/min-h-11/.test(tag) && !/href=\{telHref|href=\{placeMapUrl|href=\{mailto/.test(tag))
  assert.deepEqual(thin, [], 'a link on this screen is shorter than a fingertip')
  // The embassy card's own «مصدر بيانات البعثة» link left the screen for the sources page (Ahmed, 9 Dec), so the
  // tap-target rule has nothing to cover there: the card must carry no source anchor at all.
  assert.equal(src.includes('new URL(cur.url).hostname'), false, 'the embassy source link left the card')
  assert.equal((src.match(/\{trEn\('المصدر', lang\)\}<\/a>/g) || []).length, 0, 'no «المصدر» link is left in the cards')
})
