import io

p = 'tests/transportPricesAsset.test.mjs'
s = io.open(p, encoding='utf-8').read()
old = """  for (const [mode, lists] of [['train', [idx.trains.origins]], ['bus', busSets.map(s => s.origins)]]) {"""
new = """  // Every day the bundle carries names its own files: the header day plus each dated set (23 Dec 2026, when the trains
  // bundle started carrying two days and the header alone no longer described the directory).
  const trainDatedFiles = Object.values(idx.meta.sets.trainsByDate || {}).map(set => set.files || [])
  for (const [mode, lists] of [['train', [idx.trains.origins, ...trainDatedFiles]], ['bus', busSets.map(s => s.origins)]]) {"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('ok')
