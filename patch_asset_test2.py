import io

p = 'tests/transportPricesAsset.test.mjs'
s = io.open(p, encoding='utf-8').read()

old = """  assert.ok(Object.keys((idx.meta.sets && idx.meta.sets.trainsByDate) || {}).length <= 1, 'the bundle carries more than one train day')"""
new = """  // 23 Dec 2026: the bundle used to carry one train day, chosen as "today", so on the 23rd it shipped the 23rd while the
  // site served the 23rd and the 24th. It now carries the newest day plus today, the same rule as the buses, and the
  // build asks for two of each.
  assert.ok(Object.keys((idx.meta.sets && idx.meta.sets.trainsByDate) || {}).length <= 2, 'the bundle carries more than two train days')"""
assert s.count(old) == 1
s = s.replace(old, new, 1)

old2 = """  const bundledTrainDays = Object.keys(idx.meta.sets.trainsByDate)
  assert.equal(bundledTrainDays.length, 1, 'the bundle carries one train day')
  const bundledDay = bundledTrainDays[0]
  const full = JSON.parse(readFileSync('public/data/transport-prices.index.json', 'utf8'))
  assert.ok(full.meta.sets.trainsByDate[bundledDay], `the bundle carries ${bundledDay}, which the site does not publish`)
  assert.equal(idx.meta.sets.trainsByDate[bundledDay].rows, full.meta.sets.trainsByDate[bundledDay].rows, 'the bundle rows are that day\\'s rows')
  assert.ok(d.trains.length > 5000, 'trains: ' + d.trains.length)"""
new2 = """  const bundledTrainDays = Object.keys(idx.meta.sets.trainsByDate)
  assert.ok(bundledTrainDays.length >= 1 && bundledTrainDays.length <= 2, `the bundle carries ${bundledTrainDays.length} train days`)
  const full = JSON.parse(readFileSync('public/data/transport-prices.index.json', 'utf8'))
  const newestPublished = Object.keys(full.meta.sets.trainsByDate).sort().at(-1)
  assert.ok(bundledTrainDays.includes(newestPublished), `the bundle must carry the newest published day (${newestPublished}), not only ${bundledTrainDays.join(', ')}`)
  for (const bundledDay of bundledTrainDays) {
    assert.ok(full.meta.sets.trainsByDate[bundledDay], `the bundle carries ${bundledDay}, which the site does not publish`)
    assert.equal(idx.meta.sets.trainsByDate[bundledDay].rows, full.meta.sets.trainsByDate[bundledDay].rows, 'the bundle rows are that day\\'s rows')
  }
  assert.ok(d.trains.length > 5000, 'trains: ' + d.trains.length)"""
assert s.count(old2) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old2, new2, 1))
print('patched')
