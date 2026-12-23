import io

# --- dayRecords.mjs: one shared rule for which days the bundle keeps.
p = 'scripts/dayRecords.mjs'
s = io.open(p, encoding='utf-8').read()
anchor = """export function defaultTravelDay(days, today = todayCairo()) {
  const list = [...(days || [])].map(String).filter(Boolean).sort()
  if (!list.length) return ''
  return list.includes(today) ? today : list[list.length - 1]
}
"""
assert s.count(anchor) == 1
addition = anchor + """
// Which days the app bundle keeps when it can afford n of them: the newest day the index holds, plus today when the
// budget allows and the index holds today. Buses and trains use this one function, so the two kinds cannot ship
// different days.
//
// It used to be "today, then the newest of the rest", which with a budget of one kept today and dropped tomorrow: on
// 23 December 2026 the trains bundle carried the 23rd while the site served the 23rd and the 24th, and the APK would
// have shipped yesterday's trains the moment the clock passed midnight (Ahmed's review, 23 Dec 2026).
export function keepDays(days, n, today = todayCairo()) {
  const list = [...(days || [])].map(String).filter(Boolean).sort()
  if (!(n > 0)) return list
  const keep = new Set()
  if (list.length) keep.add(list[list.length - 1])
  if (n >= 2 && list.includes(today)) keep.add(today)
  for (const day of [...list].reverse()) {
    if (keep.size >= n) break
    keep.add(day)
  }
  return [...keep].sort()
}
"""
io.open(p, 'w', encoding='utf-8').write(s.replace(anchor, addition, 1))

# --- sync-bundle-transport.mjs: call the shared rule, keep no copy of it here.
p = 'scripts/sync-bundle-transport.mjs'
s = io.open(p, encoding='utf-8').read()
s = s.replace("import { defaultTravelDay, syncDayCopies, todayCairo } from './dayRecords.mjs'",
              "import { keepDays, syncDayCopies, todayCairo } from './dayRecords.mjs'", 1)
i = s.index("  const newest = (dates, n) => {")
j = s.index("\n  }\n", i) + len("\n  }\n")
s = s[:i] + "  // Which days ship is dayRecords.keepDays: one rule for buses and trains, and no second copy of it here.\n  const newest = (dates, n) => keepDays(dates, n, today)\n" + s[j:]
io.open(p, 'w', encoding='utf-8').write(s)
print('patched')
