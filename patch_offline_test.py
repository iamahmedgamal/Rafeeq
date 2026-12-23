import io

p = 'tests/transportOfflineBanner20261222.test.mjs'
s = io.open(p, encoding='utf-8').read()

old = """test('the bundle keeps today, not the newest day', () => {
  const today = keepNewest(index, { buses: 2, trains: 1, today: '2026-12-22' })
  assert.deepEqual(Object.keys(today.meta.sets.trainsByDate), ['2026-12-22'], 'the bundle shipped tomorrow to someone who wanted today')
  const tomorrow = keepNewest(index, { buses: 2, trains: 1, today: '2026-12-23' })
  assert.deepEqual(Object.keys(tomorrow.meta.sets.trainsByDate), ['2026-12-23'])
  // A day the index does not carry falls back to the newest one it has, rather than shipping nothing.
  const later = keepNewest(index, { buses: 2, trains: 1, today: '2026-12-30' })
  assert.deepEqual(Object.keys(later.meta.sets.trainsByDate), ['2026-12-23'])
})"""
new = """test('the bundle keeps the newest day and today, for both kinds', () => {
  // 23 Dec 2026: with a budget of one this kept TODAY and dropped tomorrow, so the trains bundle shipped the 23rd while
  // the site served the 23rd and the 24th. The newest day now always ships, today joins it when the budget is two, and
  // buses and trains follow the same rule.
  const two = keepNewest(index, { buses: 2, trains: 2, today: '2026-12-22' })
  assert.deepEqual(Object.keys(two.meta.sets.trainsByDate), ['2026-12-22', '2026-12-23'], 'today and the newest day')
  assert.deepEqual([...two.buses.dates], ['2026-12-22', '2026-12-23'], 'buses follow the same rule as trains')
  const one = keepNewest(index, { buses: 1, trains: 1, today: '2026-12-22' })
  assert.deepEqual(Object.keys(one.meta.sets.trainsByDate), ['2026-12-23'], 'a budget of one keeps the newest day, never a day the site does not serve')
  // A day the index does not carry still keeps the newest one it has, rather than shipping nothing.
  const later = keepNewest(index, { buses: 2, trains: 2, today: '2026-12-30' })
  assert.deepEqual(Object.keys(later.meta.sets.trainsByDate), ['2026-12-22', '2026-12-23'])
})"""
assert s.count(old) == 1
s = s.replace(old, new, 1)

old2 = """  assert.match(bundle, /import \\{[^}]*defaultTravelDay[^}]*\\} from '\\.\\/dayRecords\\.mjs'/, 'the bundle computes its own day again')"""
new2 = """  assert.match(bundle, /import \\{[^}]*keepDays[^}]*\\} from '\\.\\/dayRecords\\.mjs'/, 'the bundle computes its own days again')"""
assert s.count(old2) == 1, s.count(old2)
s = s.replace(old2, new2, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('patched')
