import io, json

# --- 1. keepNewest: the newest day is always kept, for both kinds, and today is kept when the budget allows.
p = 'scripts/sync-bundle-transport.mjs'
s = io.open(p, encoding='utf-8').read()
old = """  const newest = (dates, n) => {
    if (!(n > 0)) return [...dates]
    const sorted = [...dates].sort()
    // Same rule as the index notes, from the same function: today first, the newest of the rest after it.
    const first = defaultTravelDay(sorted, today)
    const rest = n - 1 > 0 ? sorted.filter(d => d !== first).slice(-(n - 1)) : []
    return [first, ...rest].sort()
  }"""
new = """  const newest = (dates, n) => {
    if (!(n > 0)) return [...dates]
    const sorted = [...dates].sort()
    // The newest day is always in the bundle, and today joins it when the budget is two or more. Both kinds follow this
    // one rule. It used to be "today first, then the newest of the rest", which with a budget of one kept today and
    // dropped tomorrow - so on 23 December the trains bundle carried the 23rd while the site served the 23rd and the
    // 24th, and the APK would have shipped yesterday's trains the moment the clock passed midnight (23 Dec 2026).
    const keep = new Set()
    const newestDay = sorted[sorted.length - 1]
    if (newestDay) keep.add(newestDay)
    if (n >= 2 && sorted.includes(today)) keep.add(today)
    for (const d of [...sorted].reverse()) {
      if (keep.size >= n) break
      keep.add(d)
    }
    return [...keep].sort()
  }"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))

# --- 2. The build asks for two days of each kind, so today and tomorrow both travel with the app.
p = 'package.json'
d = json.load(io.open(p, encoding='utf-8'))
d['scripts']['sync:bundle'] = 'node scripts/sync-bundle-transport.mjs --keep-buses 2 --keep-trains 2 --write'
io.open(p, 'w', encoding='utf-8').write(json.dumps(d, indent=2, ensure_ascii=False) + '\n')
print('patched')
