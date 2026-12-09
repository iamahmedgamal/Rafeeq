import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: nothing a finger has to hit is under 44px. The community post card was the worst
// offender - measured at 390px wide, 13 of its 14 controls were under 44: the header icons 40,
// the ⋯ menu items 26, the tag chip 20, the moderation chips 24, the comment votes 32, the
// comment composer 37, the two official-account labels 16 and the comments refresh 17.
const src = readFileSync(new URL('../src/components/Community.jsx', import.meta.url), 'utf8')
const count = re => (src.match(re) || []).length

test('no community control is below 44px', () => {
  assert.ok(!/min-h-(?:8|9|10)\b/.test(src), 'a community control is still under 44px')
})

test('the post header icons are 44px', () => {
  assert.equal(count(/min-h-11 min-w-11/g), 5, 'bookmark, ⋯ and the three menu items')
})

test('the ⋯ menu items and the tag chip are 44px', () => {
  assert.equal(count(/inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg/g), 3, 'edit, delete, report')
  assert.match(src, /inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-2 text-xs font-bold/)
})

test('the post actions row is 44px', () => {
  assert.equal(count(/inline-flex min-h-11 items-center gap-1 px-3 font-bold/g), 2, 'like and dislike')
  assert.match(src, /inline-flex min-h-11 items-center gap-1\.5 rounded-full bg-paper/)
})

test('the moderation chips are 44px', () => {
  assert.equal(count(/inline-flex min-h-11 items-center rounded-lg px-2\.5 text-xs font-bold /g), 2, 'pin and lock')
  assert.match(src, /inline-flex min-h-11 items-center rounded-lg bg-amber-50 px-2\.5 text-xs font-bold text-amber-700/)
})

test('the comment row is 44px', () => {
  assert.equal(count(/inline-flex items-center gap-1 min-h-11 rounded-lg px-2\.5 py-1 text-xs font-bold/g), 2, 'comment votes')
  assert.match(src, /className="min-h-11 min-w-0 flex-1 rounded-xl border border-softgray bg-paper px-3 py-2 text-xs/, 'the comment composer')
  assert.match(src, /rf-grad-btn inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl/, 'its send button')
  assert.match(src, /className="inline-flex min-h-11 items-center rounded-lg px-2 font-bold text-brand dark:text-mint"/, 'refresh comments')
})

test('the official-account checkboxes are 44px rows', () => {
  assert.equal(count(/flex min-h-11 items-center gap-(?:2|1\.5) text-xs font-bold text-nile dark:text-mint/g), 3)
})

test('the feed sort row is 44px', () => {
  assert.equal(count(/inline-flex min-h-11 items-center rounded-lg px-2\.5 py-0\.5 font-bold /g), 2, 'latest and most helpful')
})

test('the rank medal is a picture, not a tap target', () => {
  const rank = readFileSync(new URL('../src/components/RankInsignia.jsx', import.meta.url), 'utf8')
  assert.ok(!rank.includes('<button'), 'the medal is a button again')
  assert.ok(!rank.includes('rf-rank-tip'), 'the medal tooltip is back')
  assert.match(rank, /role="img" aria-label=/, 'the rank name should stay for screen readers')
})

test('the comment hint fits the field', () => {
  assert.match(src, /placeholder="اكتب تعليقك\.\.\."/)
  assert.ok(!src.includes('منشن @username'), 'the long mention hint is back')
})
