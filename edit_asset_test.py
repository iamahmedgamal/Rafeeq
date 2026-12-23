import io

p = 'tests/transportPricesAsset.test.mjs'
s = io.open(p, encoding='utf-8').read()

old = """test('every transport price row carries startFrom with travel and fetch dates, and renders a label', () => {
  assert.ok(d.trains.length >= 19000, 'trains: ' + d.trains.length); assert.ok(d.buses.length >= 409, 'buses: ' + d.buses.length)"""
new = """test('every transport price row carries startFrom with travel and fetch dates, and renders a label', () => {
  // 23 Dec 2026: this used to demand 19,000 train rows, a floor measured on a day read the evening before. The bundle
  // carries TODAY by Ahmed's ruling (keepNewest), and a day read on its own day loses every departure that has already
  // sold out: the 23rd holds 18,804 rows, so the floor failed on a correct bundle. The floor is now the property it
  // was standing in for - the bundle's day is the day the index opens on, and its rows are that day's rows.
  const bundledTrainDays = Object.keys(idx.meta.sets.trainsByDate)
  assert.equal(bundledTrainDays.length, 1, 'the bundle carries one train day')
  const bundledDay = bundledTrainDays[0]
  const full = JSON.parse(readFileSync('public/data/transport-prices.index.json', 'utf8'))
  assert.ok(full.meta.sets.trainsByDate[bundledDay], `the bundle carries ${bundledDay}, which the site does not publish`)
  assert.equal(idx.meta.sets.trainsByDate[bundledDay].rows, full.meta.sets.trainsByDate[bundledDay].rows, 'the bundle rows are that day\\'s rows')
  assert.ok(d.trains.length > 5000, 'trains: ' + d.trains.length)
  assert.ok(d.buses.length >= 409, 'buses: ' + d.buses.length)"""
assert s.count(old) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('ok')
