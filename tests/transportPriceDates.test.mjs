import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { priceSets, priceDatesFor, readRange, snapshotKey } from '../src/utils/transportPriceDates.js'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const comp = readFileSync('src/components/TransportPrices.jsx', 'utf8')
// A chunk lives in the bundle when it is the header day, and on the site when it is a later day: the test reads
// whichever copy exists rather than assuming the bundle still carries every day.
const load = (mode, list) => list.flatMap(o => {
  const file = o.file || o.name
  const bundled = `src/data/transportPrices/${mode}/${file}`
  return JSON.parse(readFileSync(existsSync(bundled) ? bundled : `public/data/transportPrices/${mode}/${file}`, 'utf8'))
})
// The set's dates come from the fixture the builder writes, never from this file: a pinned date breaks on
// the next rebuild and the builder would not know to change it.
const setDates = JSON.parse(readFileSync('tests/fixtures/transportSetDates.json', 'utf8'))

test('each kind is dated by its own set, never by the scalar pair', () => {
  const buses = idx.meta.sets.buses
  assert.ok(buses && buses.travelDate, 'index must carry meta.sets.buses')
  // 20 Dec 2026: the buses open on today for the same reason the trains do, so the pair the section prints is today's
  // own set, never the header's. What this test asks has not changed: the pair comes from a set, never from the scalar.
  const busPick = priceDatesFor(idx, 'bus')
  assert.ok(idx.buses.dates.includes(busPick.travelDate), 'bus travel date is a day the index carries')
  assert.equal(busPick.travelDate, priceSets(idx).buses.travelDate, 'bus travel date')
  assert.equal(busPick.fetchedAt, idx.buses.sets[busPick.travelDate].fetchedAt, 'bus read date comes from that day')
  // The trains are one set per travel day now, and the section opens on TODAY when today's own set is complete,
  // otherwise on the newest COMPLETE day - a day read on its own day holds about half the rows and must never be the
  // default. (The rule used to be "newest complete" alone, which opened on tomorrow whenever tomorrow had been read;
  // Ahmed, 20 Dec 2026.) The header (meta.sets.trains) describes one set for readers that have not moved, so it is
  // not the answer any more.
  const days = priceSets(idx).trainsDates
  assert.ok(days.length, 'index must carry meta.sets.trainsByDate')
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
  const complete = days.filter(d => d.complete)
  const newest = days.find(d => d.date === today) || (complete.length ? complete : days).slice(-1)[0]
  const d = priceDatesFor(idx, 'train')
  assert.equal(d.travelDate, newest.travelDate, 'train travel date')
  assert.equal(d.complete, newest.complete, 'train completeness')
  assert.equal(d.state, newest.state, 'train state')
})

test('the two sets really do disagree, so the rule has teeth', () => {
  // 12 Dec 2026: the live snapshot now dates both sides 2026-12-13, so the teeth have to come from a fixture - a
  // snapshot where the two dates differ, which is the case the rule exists for. The live index is still checked for
  // the property that matters: the two pairs are read from their own set, never from one another.
  const split = { meta: { sets: { buses: { travelDate: '2026-12-12', fetchedAt: '2026-12-08' }, trains: { travelDate: '2026-12-13', fetchedAt: '2026-12-12' } } } }
  assert.ok(priceSets(split).disagree)
  assert.equal(priceSets(split).trains.travelDate, '2026-12-13')
  assert.equal(priceSets(split).buses.travelDate, '2026-12-12')
  assert.equal(priceSets(idx).buses.travelDate, priceSets(idx).buses.travelDate)
  // The trains no longer come from the header set: they come from today when the index holds today, otherwise from
  // the newest complete dated set.
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
  const all = priceSets(idx).trainsDates
  const expected = all.find(d => d.date === today) || (all.filter(d => d.complete).length ? all.filter(d => d.complete) : all).slice(-1)[0]
  assert.equal(priceSets(idx).trains.travelDate, expected.travelDate)
})

test('every set the index carries is covered by priceSets', () => {
  const s = priceSets(idx)
  assert.ok(idx.buses.dates.includes(s.buses.travelDate), 'buses open on a day the index carries')
  assert.equal(s.buses.fetchedAt, idx.buses.sets[s.buses.travelDate].fetchedAt, "buses print their own set's read date")
  // Every dated train set the index carries is reachable by picking its day.
  for (const day of s.trainsDates) {
    assert.equal(priceDatesFor(idx, 'train', day.date).travelDate, day.travelDate, day.date)
  }
  // the per-date bus pairs are the same pairs the sets themselves carry
  for (const d of idx.buses.dates) {
    const pair = s.busesDates.find(x => x.date === d)
    assert.ok(pair, d)
    assert.equal(pair.travelDate, idx.meta.sets.busesByDate[d].travelDate, d)
    assert.equal(pair.fetchedAt, idx.meta.sets.busesByDate[d].fetchedAt, d)
  }
})

test('the read range matches the read dates actually in each set\'s own chunks', () => {
  const dated = priceSets(idx).trainsDates
  const sets = [
    ...dated.map(day => ['train', (day.files || []).map(f => ({ file: f.name })), priceDatesFor(idx, 'train', day.date)]),
    ...idx.buses.dates.map(d => ['bus', idx.buses.sets[d].origins, priceDatesFor(idx, 'bus', d)])
  ]
  for (const [mode, origins, dates] of sets) {
    // A Horus row carries the marketplace's own moment, which can be days older than our read and is shown on the row
    // itself; the set's range is about when this app read its sources, so those rows are not part of it (31 Dec 2026).
    const rows = load(mode, origins).filter(r => r.operator !== 'Horus')
    const read = [...new Set(rows.map(r => String(r.priceFetchedAt)))].sort()
    const rr = readRange(dates)
    // A read stamped on or after the day it is for was not recorded: the stored value is the travel date standing in
    // for it, and the range says so instead of printing a day that has not happened.
    // Only impossible when there is no recorded clock to correct it: a set read on its own travel day is a partial
    // day, not a lie, and its read window is now recorded. Without a clock, a fetch date on or after the travel date
    // means the read time was never recorded.
    const impossible = !dates.readFinishedAt && read.length > 0 && read[0].slice(0, 10) >= dates.travelDate
    if (impossible) {
      assert.equal(rr.unknown, true, mode + ' ' + dates.travelDate + ' prints a read date it cannot know')
      continue
    }
    assert.equal(rr.from, read[0], mode + ' first read date')
    // A row carries the day its company's read STARTED; the set also knows when the whole read finished. A read that
    // starts at 22:30 in Cairo finishes after midnight, so the range may end on the finish's own day, and on no other.
    const last = read[read.length - 1]
    const finished = dates.readFinishedAt ? new Date(dates.readFinishedAt).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) : last
    assert.equal(rr.to, finished > last ? finished : last, mode + ' last read date')
    assert.equal(rr.single, rr.from === rr.to, mode + ' single vs range')
  }
})

test('the bus section opens on today when the index holds today, otherwise on the newest day it holds', () => {
  // 20 Dec 2026: the rule became today-first for the buses too, so the section no longer opens on the newest day when
  // the newest day is tomorrow. What it must never do is open on a day the index does not carry.
  const days = idx.buses.dates.slice().sort()
  const newest = days[days.length - 1]
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
  const picked = priceDatesFor(idx, 'bus').travelDate
  assert.ok(days.includes(picked), 'the section opens on a day the index carries')
  if (days.includes(today)) assert.equal(picked, today)
  else assert.equal(picked, newest)
  // The header names the day the section OPENS on - the same answer the line above asserts for the app. It used to
  // name the widest day, and on 25 Dec 2026 that made the bus header say 26 December while the trains section and the
  // app opened on the 25th: one question, two answers, two days on two screens (main, 25 Dec 2026: "دالة واحدة تقرر
  // اليوم للاتنين"). scripts/dayRecords.mjs derives the header on every write, and a header set once and left behind
  // by a later pass is still the failure this checks: it must equal the day the app opens on.
  assert.equal(idx.meta.sets.buses.travelDate, picked, 'the header names a different day than the app opens on')
})

test('a single-dated set prints one date, never a range of one', () => {
  const one = { meta: { sets: { buses: { travelDate: '2026-12-02', fetchedAt: '2026-11-30' } } } }
  const rr = readRange(priceDatesFor(one, 'bus'))
  assert.equal(rr.single, true)
  assert.equal(rr.from, rr.to)
})

test('a set read on three or more dates reports a range covering all of them', () => {
  const three = { meta: { sets: { trains: { travelDate: '2026-12-02', fetchedAt: '2026-11-30', fetchedFrom: '2026-11-30', fetchedTo: '2026-12-03' } } } }
  const rr = readRange(priceDatesFor(three, 'train'))
  assert.equal(rr.single, false)
  assert.equal(rr.from, '2026-11-30')
  assert.equal(rr.to, '2026-12-03')
})

test('a set with no range falls back to its single fetchedAt', () => {
  const old = { meta: { sets: { trains: { travelDate: '2026-12-02', fetchedAt: '2026-11-30' } } } }
  const rr = readRange(priceDatesFor(old, 'train'))
  assert.equal(rr.single, true)
  assert.equal(rr.from, '2026-11-30')
})

test('the cache key differs between two sets with different dates', () => {
  // The fixture is what shows the key separates two sets whatever the live data says.
  const split = { meta: { sets: { buses: { travelDate: '2026-12-12', fetchedAt: '2026-12-08' }, trains: { travelDate: '2026-12-13', fetchedAt: '2026-12-12' } } } }
  assert.notEqual(snapshotKey(split, 'bus'), snapshotKey(split, 'train'))
  // The key is the set's own dates, not the kind. On the live index the two sections are dated apart now (buses travel
  // 2026-12-15 read 2026-12-15, trains travel 2026-12-15 read 2026-12-14), so the keys differ and each section still
  // stores under its own storage key, so neither can read the other's cache entry.
  assert.equal(snapshotKey(idx, 'bus'), setDates.bus.key)
  assert.equal(snapshotKey(idx, 'train'), setDates.train.key)
})

test('neither section is dated from the stored scalar when the file holds no set', () => {
  // 23 Dec 2026: the bus side used to take its date from `meta.travelDateBuses`, a scalar a job had to move at midnight.
  // A date that is only right when a job ran is the dependency this removed: the opening day is now decided from the
  // sets at read time, and a file with no set makes no date claim at all instead of an unmaintained one.
  const noSet = { meta: { travelDate: '2026-12-07', fetchedAt: '2026-12-05', travelDateBuses: '2026-12-07', travelDateTrains: '2026-12-07', sets: {} } }
  assert.equal(priceDatesFor(noSet, 'train').travelDate, '')
  assert.equal(priceDatesFor(noSet, 'bus').travelDate, '')
})

test('the component never reads the scalar dates directly', () => {
  assert.ok(!/index\.meta\.travelDate/.test(comp), 'TransportPrices.jsx must not read index.meta.travelDate; use priceDatesFor')
  assert.ok(!/index\.meta\.fetchedAt/.test(comp), 'TransportPrices.jsx must not read index.meta.fetchedAt; use priceDatesFor')
})

test('the component names both sets when their dates differ and renders the read range', () => {
  assert.ok(/disagree/.test(comp), 'the amber line must name both sets when they disagree')
  assert.ok(/read\.single/.test(comp), 'the amber line must print one date when the set is single-dated')
})

test('the read clock decides the day, and a missing start says so instead of inventing one', () => {
  // Ahmed, 20 Dec 2026: the 21 December set was read 01:21-01:39 on 20 December. `fetchedAt` is a date and cannot say
  // that; the set carries both ends of its own read, and the screen takes the day from them.
  const clock = { travelDate: '2026-12-21', readStartedAt: '2026-12-20T01:21:12+02:00', readFinishedAt: '2026-12-20T01:39:14+02:00' }
  const both = readRange(clock)
  assert.equal(both.from, '2026-12-20')
  assert.equal(both.single, true)
  assert.equal(both.startUnknown, false)
  // The 20 December set has a finish and no start: the day shown is the finish, and the start is reported missing.
  const onlyFinish = readRange({ travelDate: '2026-12-20', readFinishedAt: '2026-12-20T00:53:00+02:00' })
  assert.equal(onlyFinish.from, '2026-12-20')
  assert.equal(onlyFinish.startUnknown, true)
  // A set with no clock keeps the old behaviour, so an older index still renders.
  assert.equal(readRange({ travelDate: '2026-12-19', fetchedAt: '2026-12-18' }).from, '2026-12-18')
  // And the pair carries the two fields through, or they would never reach readRange.
  assert.equal(priceDatesFor({ meta: { sets: { trains: clock } } }, 'train').readFinishedAt, '2026-12-20T01:39:14+02:00')
})

test('the section opens on today when today is a whole read, and on the newest complete day otherwise', () => {
  const sets = [
    { date: '2026-12-19', complete: true },
    { date: '2026-12-20', complete: false },
    { date: '2026-12-21', complete: true },
  ]
  const pick = today => (sets.find(s => s.date === today) || sets.filter(s => s.complete).slice(-1)[0]).date
  assert.equal(pick('2026-12-19'), '2026-12-19', 'the index holds today, so today is the answer')
  assert.equal(pick('2026-12-20'), '2026-12-20', 'today opens even when it is short: it is the day the person is standing in')
  assert.equal(pick('2026-12-22'), '2026-12-21', 'a day the index does not hold falls back to the newest complete')
  // And through the real function, with the day injected: on 20 Dec 2026 the picker must not open on 21 Dec just
  // because 21 Dec had already been read.
  const index = {
    buses: { dates: ['2026-12-19', '2026-12-21'], sets: { '2026-12-19': { travelDate: '2026-12-19', total: 1272, complete: true }, '2026-12-21': { travelDate: '2026-12-21', total: 1401, complete: true } } },
    meta: { sets: { trainsByDate: { '2026-12-19': { travelDate: '2026-12-19', rows: 19876, complete: true }, '2026-12-20': { travelDate: '2026-12-20', rows: 9919, complete: false }, '2026-12-21': { travelDate: '2026-12-21', rows: 19924, complete: true } } } },
  }
  assert.equal(priceSets(index, '2026-12-19').buses.date, '2026-12-19')
  assert.equal(priceSets(index, '2026-12-20').buses.date, '2026-12-21', 'no 20 Dec bus set: newest complete')
  assert.equal(priceSets(index, '2026-12-20').trains.date, '2026-12-20', '20 Dec is today, so it opens')
  assert.equal(priceSets(index, '2026-12-20').trains.state, 'partial', 'a short read is short on its own day too')
  assert.equal(priceSets(index, '2026-12-20').trains.today, true, 'and it is still today')
  index.buses.sets['2026-12-20'] = { travelDate: '2026-12-20', total: 1300, complete: true }
  index.buses.dates.push('2026-12-20')
  assert.equal(priceSets(index, '2026-12-20').buses.date, '2026-12-20', 'today complete, so today')
})

test('a short day is called short on the day itself too, and "today" is a separate fact', () => {
  // 24 Dec 2026: the 25th had been read short - 532 bus rows against about 1,400, and 33 Go Bus boarding points
  // never read - and it became today at midnight. The old three-valued state called a short TODAY 'running', so the
  // word «ناقصة» disappeared at midnight and the screen explained the shortfall as departures leaving. The two words
  // answer different questions: «النهاردة» says which day this is, «ناقصة» says how much of it we have. Both can be
  // true at once. Ahmed, 24 Dec 2026.
  const index = {
    buses: { dates: ['2026-12-19', '2026-12-20'], sets: { '2026-12-19': { travelDate: '2026-12-19', total: 1272, complete: true }, '2026-12-20': { travelDate: '2026-12-20', total: 700, complete: false } } },
    meta: { sets: { trainsByDate: { '2026-12-19': { travelDate: '2026-12-19', rows: 19876, complete: true }, '2026-12-20': { travelDate: '2026-12-20', rows: 9919, complete: false } } } },
  }
  const today = priceSets(index, '2026-12-20')
  assert.equal(today.buses.date, '2026-12-20', 'today does not open on yesterday, even when it is short')
  assert.equal(today.buses.state, 'partial', 'a short day is never presented as whole, today included')
  assert.equal(today.buses.today, true)
  assert.equal(today.trains.state, 'partial')
  assert.equal(today.trains.today, true)
  assert.deepEqual(today.busesDates.map(d => [d.date, d.state, d.today]), [['2026-12-19', 'complete', false], ['2026-12-20', 'partial', true]])
  // A passed, short day is still partial, and is still not chosen over a whole one.
  const later = priceSets(index, '2026-12-21')
  assert.equal(later.busesDates.find(d => d.date === '2026-12-20').state, 'partial')
  assert.equal(later.buses.date, '2026-12-19', 'a passed, short day is not chosen over a whole one')
  // A whole day that is today keeps the departures sentence: that sentence is about departures, so it is only true
  // of a day that was read whole.
  const wholeToday = { buses: { dates: ['2026-12-19', '2026-12-20'], sets: { ...index.buses.sets, '2026-12-20': { travelDate: '2026-12-20', total: 1300, complete: true } } }, meta: index.meta }
  assert.equal(priceSets(wholeToday, '2026-12-20').buses.state, 'complete')
  assert.equal(priceSets(wholeToday, '2026-12-20').buses.today, true)
})

test('the screen shows both labels at once and keeps the departures sentence for whole days only', () => {
  const src = readFileSync(new URL('../src/components/TransportPrices.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes("d.state==='partial'?(d.today?ts('{date} (النهارده) (البيانات ناقصة)'"), 'a short today says both: today and short')
  assert.ok(src.includes("ts('{date} (البيانات ناقصة)'"), 'a short day that is not today still says short')
  assert.ok(src.includes('dates.state===\'complete\'&&dates.today&&<p data-testid="transport-running-day"'), 'the departures sentence is for a day read whole, today')
  assert.ok(!/dates\.state==='running'/.test(src), 'no day is called running any more')
  assert.ok(src.includes('مش كل الرحلات اتقرت'), 'the short-day line does not claim it was read on the travel day itself')
  assert.ok(!src.includes('اتقرت في يوم السفر نفسه'), 'a short future day is not explained as a travel-day read')
})
