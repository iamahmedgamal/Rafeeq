import io

p = 'scripts/transport-fetch.mjs'
s = io.open(p, encoding='utf-8').read()
old = """  ].map(value => String(value || '')).filter(Boolean).sort()
  meta.readFinishedAt = readStamps.length ? readStamps[readStamps.length - 1] : '';"""
new = """  ].map(value => Date.parse(String(value || ''))).filter(Number.isFinite)
  // The sets carry their stamps in two formats (one with a Z, one with +00:00), so the newest is the largest instant,
  // written back as one ISO string rather than whichever string sorts last.
  meta.readFinishedAt = readStamps.length ? new Date(Math.max(...readStamps)).toISOString() : '';"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('patched')
