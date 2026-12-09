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

test('the ⋯ menu items are 44px, and the tag chip is a one-line chip in the counters row', () => {
  assert.equal(count(/inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg/g), 3, 'edit, delete, report')
  // The tag chip left the tools column for the counters row and became a real chip: 12px text, one line.
  // It is still a button, so it draws at 28px and keeps a 44px touch target through a ::before that
  // stretches 8px above and below it. The target is not optional; only the drawn size changed.
  assert.match(src, /inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2\.5 py-1 text-\[12px\] font-bold leading-5/)
  assert.match(src, /relative inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2\.5 py-1 text-\[12px\] font-bold leading-5 transition before:absolute before:-inset-y-2 before:inset-x-0 before:content-\[''\]/, 'the 28px chip still carries a 44px hit area')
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

test('the two sort options are one control of the same shape', () => {
  assert.match(src, /role="group" aria-label=\{en \? 'Sort posts' : 'ترتيب المشاركات'\} className="inline-flex items-center gap-1 rounded-xl border border-softgray bg-white p-0\.5/)
  assert.equal(count(/inline-flex min-h-11 items-center rounded-lg px-2\.5 font-bold /g), 2, 'latest and most helpful')
  assert.ok(!src.includes("bg-white dark:bg-night-2')}>الأكثر فائدة"), 'one sort option is a bare white pill again')
})

test('the filters are one row of three segments, not rows of chips', () => {
  assert.equal(count(/<FilterSegment /g), 3, 'area, type, status')
  assert.ok(!src.includes('overflow-x-auto'), 'a filter row scrolls sideways again, so a chip gets cut')
  assert.match(src, /className="relative flex items-stretch gap-1\.5"/, 'the three segments share one row')
})

test('the logged-out sample questions are open, with the chevron beside the title', () => {
  const at = src.indexOf('community-sample-questions-details')
  const gate = src.slice(src.lastIndexOf('<details', at), src.indexOf('تسجيل الدخول بجوجل للمتابعة'))
  assert.match(gate, /<details open=\{samplesOpen\}/, 'the accordion starts closed')
  assert.ok(!gate.includes('justify-between'), 'the chevron is pushed to the far edge again')
})

test('the logged-out gate says how the product works in three quiet steps', () => {
  const at = src.indexOf('community-how-it-works')
  assert.ok(at > 0, 'the how-it-works strip is gone')
  const block = src.slice(at, src.indexOf('</ol>', at))
  assert.equal((block.match(/<li /g) || []).length, 3, 'three steps')
  assert.ok(!block.includes('<button'), 'the steps are not controls')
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


test('the sample questions read as quoted text, not as tappable pills', () => {
  const at = src.indexOf('data-testid="community-sample-questions"')
  const block = src.slice(at, src.indexOf('</ul>', at))
  assert.ok(!block.includes('bg-paper'), 'a sample is a filled pill again, so it reads as a button that does nothing')
  assert.ok(!block.includes('<button'), 'a sample became a control')
  assert.equal((block.match(/<li /g) || []).length, 3, 'three examples')
})

test('the sign-in button is Arabic only, with no Latin word breaking the line', () => {
  const at = src.indexOf('rf-grad-btn inline-flex items-center justify-center gap-2 rounded-2xl')
  const button = src.slice(at, src.indexOf('</button>', at))
  assert.ok(!/Google/.test(button), 'a Latin word is back inside the Arabic sign-in line')
  assert.ok(button.includes('تسجيل الدخول بجوجل للمتابعة'))
})