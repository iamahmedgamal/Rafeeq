import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { routePriceValid, routePriceLabel, routePriceDatesNote } from '../src/utils/routePrice.js'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const load = (mode, list) => list.flatMap(o => JSON.parse(readFileSync(`src/data/transportPrices/${mode}/${o.file}`, 'utf8')))
// Buses are one set per travel date; a check has to read every set, not one list.
const busSets = idx.buses.dates.map(date => ({ date, ...idx.buses.sets[date] }))
const d = { trains: load('train', idx.trains.origins), buses: busSets.flatMap(s => load('bus', s.origins)) }

test('index is small, every chunk exists, row counts match, and no stray chunk files', () => {
  // The size budget, restated on 20 Dec 2026. A day's two descriptions in the index are now one record with the same
  // keys and the same values (buses.sets[day] and meta.sets.busesByDate[day] both carry the day's origins), so this
  // file grew from 73,271 to 108,814 bytes while its gzip went from 13,884 to 16,661. The bundle ships compressed,
  // so the limit that matters is the compressed one; the raw limit is here only to catch a runaway.
  // 21 Dec 2026: the budget above was measured when the bundle carried ONE bus day, because the sync had not been
  // run since the index started carrying two. The build's own command (`npm run sync:bundle`) asks for two bus days
  // and one train day, so two days is the shape that ships: 142,657 bytes raw and 31,627 gzipped, measured on this
  // date. The limit is set above that shape, and the day count is asserted below so the file cannot grow a third day
  // without someone noticing.
  // 31 Dec 2026: the nightly sync keeps three bus days, and for the first time all three were whole (1,224, 1,389 and
  // 1,409 rows): 206,119 bytes raw and 44,356 gzipped. The day count below is still what stops a fourth day.
  assert.ok(statSync('src/data/transportPrices.index.json').size < 235000)
  assert.ok(gzipSync(readFileSync('src/data/transportPrices.index.json'), { level: 9 }).length < 50000, 'the bundled index is too big to ship')
  // 30 Dec 2026: transport-daily syncs the bundle with --keep-buses 3, so three is the shape that ships.
  assert.ok(busSets.length <= 3, `the bundle carries ${busSets.length} bus days; the nightly sync keeps three`)
  // 23 Dec 2026: the bundle used to carry one train day, chosen as "today", so on the 23rd it shipped the 23rd while the
  // site served the 23rd and the 24th. It now carries the newest day plus today, the same rule as the buses, and the
  // build asks for two of each.
  assert.ok(Object.keys((idx.meta.sets && idx.meta.sets.trainsByDate) || {}).length <= 2, 'the bundle carries more than two train days')
  const busFiles = busSets.flatMap(s => s.origins.map(o => o.file))
  // One file belongs to one set: the same file named by two dates would serve one day's rows under
  // the other day's date line, which is the defect this file layout exists to prevent.
  assert.equal(new Set(busFiles).size, busFiles.length, 'a bus chunk file is referenced by more than one travel date')
  // The trains are dated too: every dated set names its own files, and the header set keeps the original names. A
  // directory that holds only the header's files would mean the later days were never written.
  const trainDated = Object.values((idx.meta.sets && idx.meta.sets.trainsByDate) || {}).map(s => s.files || [])
  // Only the header day ships inside the bundle. A later day lives on the site and is fetched when it is picked, so
  // 42 MB of JSON does not go through the bundle graph for a day most visits never open.
  // Every day the bundle carries names its own files: the header day plus each dated set (23 Dec 2026, when the trains
  // bundle started carrying two days and the header alone no longer described the directory).
  const trainDatedFiles = Object.values(idx.meta.sets.trainsByDate || {}).map(set => set.files || [])
  for (const [mode, lists] of [['train', [idx.trains.origins, ...trainDatedFiles]], ['bus', busSets.map(s => s.origins)]]) {
    const files = readdirSync(`src/data/transportPrices/${mode}`).sort()
    // The header day's files are named twice (once by trains.origins, once by its own dated set), so the expected
    // list is a set: a file named by two places is still one file on disk.
    const expected = [...new Set(lists.flat().map(o => o.file || o.name))].sort()
    assert.deepEqual(files, expected)
    for (const o of lists.flat()) {
      const file = o.file || o.name
      assert.equal(JSON.parse(readFileSync(`src/data/transportPrices/${mode}/${file}`, 'utf8')).length, o.rows)
    }
  }
  // Index agrees with the files it points at, rather than pinning a total that grows every
  // refresh: the ENR read of 2026-12-08 took trains from 19,393 to 19,891 and an exact number
  // here fails for the best possible reason. The agreement is the assertion that matters.
  assert.equal(idx.trains.origins.reduce((a, o) => a + o.rows, 0), d.trains.length)
  // The dated days that are not the header live in public/data, which is what the site serves.
  for (const day of trainDated) {
    for (const file of day) {
      assert.ok(existsSync(`public/data/transportPrices/train/${file.name}`), `${file.name} is named by the index and not on the site`)
    }
  }
  // And each dated set's own files add up to the rows the set claims.
  for (const [date, set] of Object.entries((idx.meta.sets && idx.meta.sets.trainsByDate) || {})) {
    assert.equal((set.files || []).reduce((a, f) => a + f.rows, 0), set.rows, 'train set ' + date)
  }
  assert.equal(busSets.flatMap(s => s.origins).reduce((a, o) => a + o.rows, 0), d.buses.length)
  assert.equal(busSets.reduce((a, s) => a + s.total, 0), idx.buses.total)
})

test('every transport price row carries startFrom with travel and fetch dates, and renders a label', () => {
  // 23 Dec 2026: this used to demand 19,000 train rows, a floor measured on a day read the evening before. The bundle
  // carries TODAY by Ahmed's ruling (keepNewest), and a day read on its own day loses every departure that has already
  // sold out: the 23rd holds 18,804 rows, so the floor failed on a correct bundle. The floor is now the property it
  // was standing in for - the bundle's day is the day the index opens on, and its rows are that day's rows.
  const bundledTrainDays = Object.keys(idx.meta.sets.trainsByDate)
  assert.ok(bundledTrainDays.length >= 1 && bundledTrainDays.length <= 2, `the bundle carries ${bundledTrainDays.length} train days`)
  const full = JSON.parse(readFileSync('public/data/transport-prices.index.json', 'utf8'))
  const newestPublished = Object.keys(full.meta.sets.trainsByDate).sort().at(-1)
  assert.ok(bundledTrainDays.includes(newestPublished), `the bundle must carry the newest published day (${newestPublished}), not only ${bundledTrainDays.join(', ')}`)
  for (const bundledDay of bundledTrainDays) {
    assert.ok(full.meta.sets.trainsByDate[bundledDay], `the bundle carries ${bundledDay}, which the site does not publish`)
    assert.equal(idx.meta.sets.trainsByDate[bundledDay].rows, full.meta.sets.trainsByDate[bundledDay].rows, 'the bundle rows are that day\'s rows')
  }
  assert.ok(d.trains.length > 5000, 'trains: ' + d.trains.length)
  assert.ok(d.buses.length >= 409, 'buses: ' + d.buses.length)
  for (const r of [...d.trains, ...d.buses]) {
    assert.ok(routePriceValid(r), r.id)
    // 28 Dec: the row prints its amount, and the dates it belongs to live in the note (stated once per day on the
    // prices table, under the amount on a card that has no day line). Both halves must still be there.
    assert.match(routePriceLabel(r), /^أرخص سعر ظاهر: من \d+ ج/, r.id)
    assert.ok(routePriceDatesNote(r).includes('مش سعر ثابت'), r.id)
    assert.ok(routePriceDatesNote(r).includes('اتقرا يوم'), r.id)
    assert.match(r.sourceUrl, /^https:\/\//, r.id)
  }
})

test('chunks are lazy-loaded per origin and never imported statically', () => {
  const ui = readFileSync('src/components/TransportPrices.jsx', 'utf8')
  assert.ok(ui.includes("import.meta.glob('../data/transportPrices/*/*.json')"))
  assert.ok(ui.includes('transportPrices.index.json'))
  assert.ok(!/^import .*transportPrices/m.test(ui))
  // cache key carries the snapshot stamp, a failed load is dropped from the memory cache, and localStorage stays small
  // The cache key is built from the per-kind snapshot dates, never from the scalar pair: the scalar
  // pair is the bus values only. Naming the literal scalar reads pinned the defect in place, so the
  // assertion names the guarantee instead.
  assert.ok(/loadChunk\(snapshotKey\(index,mode,dates\.travelDate\)/.test(ui))
  assert.ok(/chunkCache\.delete\(key\)/.test(ui))
  assert.ok(/const LS_MAX=4\b/.test(ui))
  assert.ok(!/transportPrices/.test(readFileSync('src/data/transit.js', 'utf8')))
})
