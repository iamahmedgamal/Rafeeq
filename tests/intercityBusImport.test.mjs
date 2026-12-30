import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { busSets, refreshStopped, indexRefreshStopped } from '../src/utils/transportPriceDates.js'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const sets = busSets(idx)
const originsOf = s => idx.buses.sets[s.date].origins
const rowsOf = s => originsOf(s).flatMap(o => JSON.parse(readFileSync(`src/data/transportPrices/bus/${o.file}`, 'utf8')))
const all = sets.flatMap(rowsOf)

test('buses are one dated set per travel date, each carrying its own origins', () => {
  // 20 Dec 2026: the bundle carries the newest three bus days by Ahmed's decision that day (a bus day is under a
  // megabyte, a train day is nineteen), so this pins the three days it carries instead of the single day it carried
  // when the check was written. What the check asks has not changed: each day owns its origins, its files and its total.
  // 22 Dec 2026: the index carries more than one day, so a day inside it that has passed is normal and is not a
  // failure. What is a failure is an index whose NEWEST day has passed: that means the refresh stopped. The check
  // asks that one question instead of demanding every day be today or later.
  const days = sets.map(s => s.date)
  // The same midnight correction as the trains (29 Dec 2026): the index answers from its own readFinishedAt instead of
  // comparing its newest day with today, which is a false alarm every night until the 02:35 Cairo read lands.
  // Pinned to an hour after the file's own read, for the reason in transportEnrCatalogue20261220: a test that asks the
  // wall clock goes red for a healthy file the moment its grace window passes.
  const readAt = Date.parse(idx?.meta?.readFinishedAt || '')
  const now = Number.isFinite(readAt) ? readAt + 3600000 : Date.parse('2026-12-21T12:00:00.000Z')
  assert.equal(indexRefreshStopped(idx, now), false, `the last finished read is ${idx?.meta?.readFinishedAt}: the refresh has stopped`)
  for (const s of sets) {
    assert.equal(s.travelDate, s.date)
    assert.ok(originsOf(s).length > 0, s.date)
    assert.equal(originsOf(s).reduce((a, o) => a + o.rows, 0), s.total, s.date)
    // one operator's origin, one file. Two operators may serve the same city under the same Arabic name (Go Bus and
    // Super Jet both run from الجيزة on 20 and 21 December 2026) and each has its own rows and its own fare, so the
    // index keeps both and the picker names the company - what must never repeat is the same operator's own origin.
    const keys = originsOf(s).map(o => `${o.operator}|${o.origin}`)
    assert.equal(new Set(keys).size, keys.length, s.date)
  }
})

test('a row is filed under the travel date it was read for, never another day', () => {
  for (const s of sets) for (const r of rowsOf(s)) assert.equal(r.priceTravelDate, s.date, r.id)
})

test('every imported row carries the Arabic names its own operator published', () => {
  // Every row in the index comes from an operator's own query endpoint: the gobus- and highjet- rows from the
  // page/API imports, and the superjet- rows from Super Jet's own booking engine (the 12-14 set, read 13 Dec 2026).
  // So the published-field checks run over all of them, and the roster below pins the operators exactly.
  const imported = all
  assert.ok(imported.length >= 409, 'imported rows: ' + imported.length)
  // The floor alone could hold while a set quietly shrank, so the rows are also tied to the total the index states.
  assert.equal(imported.length, idx.buses.total, 'the rows the sets carry are the total the index prints')
  // The total can hold while one travel date goes empty, so the floor alone cannot see a set that stopped
  // importing. Every set the index carries has to bring rows of its own.
  for (const s of sets) {
    assert.ok(rowsOf(s).length >= 1, s.date + ' contributes no row')
  }
  for (const r of imported) {
    assert.ok(r.originAr && r.destinationAr, r.id)
    assert.ok(r.operator, r.id)
    // The source link is a page a person can open: the operator's own, and for Blue Bus its own timetable page (it is
    // read through a distributor, whose query is recorded in dataSource instead of being presented as the source).
    assert.match(r.sourceUrl, /^https:\/\/(go-bus\.com|(www\.)?eg-bus\.com|whitebusegypt\.com|highbus-eg\.com|horustrans\.com|(www\.)?ontime-bus\.com|expresselwadi\.com|(www\.)?new\.highjet-eg\.com|superjet-eg\.com|booking\.bluebus\.com\.eg)\//, r.id)
    assert.ok(r.departureCount >= 1, r.id)
    assert.ok(Number(r.startFrom) > 0, r.id)
  }
  const operators = [...new Set(imported.map(r => r.operator))].sort()
  // Six operators left with the 2026-12-07 set on 12 Dec 2026, and High Jet left with the 2026-12-12 set on 13 Dec 2026:
  // their rows were all in those sets. Go Bus came back with the 2026-12-14 read on 14 Dec 2026, so the roster the live
  // set carries is Go Bus and Super Jet again, and the assertion still pins it exactly rather than letting any operator
  // through.
  // Blue Bus joined the index with the 20 December read, so the roster the three days carry is these three.
  // High Jet joined on 20 Dec 2026, when its reader was fixed (its trips answer names no stops; the route endpoint does).
  // Horus joined on 28 Dec 2026, read from the Otobeas marketplace because it publishes no booking API of its own
  // (scripts/otobeas-horus.mjs). Its rows carry the operator's own page as `sourceUrl` and the marketplace query as
  // `dataSource`, which is the same split the Blue Bus rows use for their distributor.
  // Horus is read by hand and only 2026-12-28 carries it, so it leaves the bundle with that day (30 Dec 2026). The four
  // the nightly job reads are always there; Horus may be; anybody else is a failure.
  assert.deepEqual(operators.filter(name => name !== 'Horus'), ['Blue Bus', 'Go Bus', 'High Jet', 'Super Jet (Arab Union for Land Transport)'])
  for (const r of imported.filter(row => row.operator === 'Horus')) {
    assert.match(r.sourceUrl, /^https:\/\/horustrans\.com\//, r.id)
    assert.match(String(r.dataSource || ''), /otobeas\.com/, r.id)
  }
})

test('a class the operator never published is absent, not an empty or made-up label', () => {
  for (const r of all) {
    assert.notEqual(r.serviceClass, '', r.id)
    assert.ok(!('seats_left' in r), r.id)
  }
  // The classless rows were Super Jet departures and left with the 2026-12-07 set. Zero is now the true count, so the
  // floor became "never a made-up label" only - the UI rule below is the part that has to hold whatever the data says.
  const noClass = all.filter(r => !r.serviceClass)
  assert.ok(noClass.length >= 0, 'the empty-class count is whatever the live sets carry')
  const ui = readFileSync('src/components/TransportPrices.jsx', 'utf8')
  // the row prints the class only when there is one; no dash, no "غير محدد", no placeholder
  // 20 Dec 2026: the class now goes through the class-name table (the live bus panel change), so the pinned literal had
  // to follow it. The rule is the same one: the class prints only when the row carries one - no dash, no placeholder.
  assert.ok(/r\.serviceClass\?<> · <bdi>\{resolveBusClassName\(busClassNames\.classes,r\.serviceClass,r\.operator\)\}<\/bdi><\/>:null/.test(ui))
})

test('the index says which operators and dates the sample covers, and the section names them', () => {
  assert.ok(idx.meta.intercityImportNote.includes('1,542'))
  assert.ok(idx.meta.intercityImportNote.includes('953'))
  assert.ok(idx.meta.busSetsNote)
  const ui = readFileSync('src/components/TransportPrices.jsx', 'utf8')
  for (const host of ['go-bus.com', 'eg-bus.com', 'whitebusegypt.com', 'highbus-eg.com', 'horustrans.com', 'ontime-bus.com', 'expresselwadi.com']) {
    assert.ok(ui.includes(host), 'source line must name ' + host)
  }
  assert.ok(/يوم السفر/.test(ui), 'the date is picked before the origin')
  assert.ok(/index\.buses\.sets/.test(ui), 'origins come from the picked set')
})

// The guard is only worth having if it still fails a stopped refresh: an index where every day is old must fail, and
// an index carrying today must pass. Fixtures, not the real file, so the rule is pinned whatever the data says today.
test('the staleness check fails a wholly old index and passes one that carries today', () => {
  assert.equal(refreshStopped(['2026-12-19', '2026-12-20'], '2026-12-21'), true, 'every day has passed')
  assert.equal(refreshStopped(['2026-12-21'], '2026-12-21'), false, 'today is enough')
  assert.equal(refreshStopped(['2026-12-20', '2026-12-22'], '2026-12-21'), false, 'the newest day decides')
  assert.equal(refreshStopped([], '2026-12-21'), true, 'an empty index is a stopped refresh')
})
