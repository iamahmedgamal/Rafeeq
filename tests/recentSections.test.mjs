import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pushRecentSection, pushRecentSearch, groupSearchResults } from '../src/utils/recentSections.js'

test('recent sections: newest first, unique, max 3, never home or utility tabs', () => {
  let l = []
  for (const id of ['services', 'transit', 'home', 'ask', 'services', 'family', 'worship']) l = pushRecentSection(l, id)
  assert.deepEqual(l, ['worship', 'family', 'services'])
  assert.deepEqual(pushRecentSection('bad', 'x'), ['x'])
})

test('recent searches: trimmed, unique, max 5, ignores 1-char terms', () => {
  let l = []
  for (const t of ['a', ' مترو ', 'رخصة', 'مترو', 'دهب', 'فيزا', 'مدارس', 'نجدة']) l = pushRecentSearch(l, t)
  assert.deepEqual(l, ['نجدة', 'مدارس', 'فيزا', 'دهب', 'مترو'])
})

test('search results group by label keeping rank order', () => {
  const g = groupSearchResults([{ label: 'خدمة', title: 1 }, { label: 'قسم', title: 2 }, { label: 'خدمة', title: 3 }])
  assert.deepEqual(g.map(x => [x.label, x.items.length]), [['خدمة', 2], ['قسم', 1]])
})

test('Home shows card descriptions (the last-opened row was removed 02/12/2026); empty states carry one action', () => {
  const home = fs.readFileSync('src/components/HomeHub.jsx', 'utf8')
  assert.ok(!home.includes('آخر ما فتحته') && home.includes('cardDesc(c)'))
  // Expenses' empty state carries no button: the entry form sits directly above it, so the form's own submit is
  // the one action. A second «سجّل أول مصروف» under the form was the same action twice (Ahmed, 8 Dec).
  const expenses = fs.readFileSync('src/components/Expenses.jsx', 'utf8')
  assert.ok(expenses.includes('لسه مفيش مصروفات في الشهر ده'))
  assert.ok(!expenses.includes('سجّل أول مصروف'))
  for (const [f, t] of [['Goals', 'اكتب أول هدف'], ['Community', 'اكتب أول مشاركة'], ['CommunityTransit', 'ضيف خط']])
    assert.ok(fs.readFileSync(`src/components/${f}.jsx`, 'utf8').includes(t), f)
})
