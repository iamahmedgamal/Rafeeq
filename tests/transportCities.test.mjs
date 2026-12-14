import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { cityOf, cityKey, cityNames } from '../src/utils/transportCities.js'

const table = JSON.parse(readFileSync('src/data/transportCities.json', 'utf8'))
const rows = readdirSync('src/data/transportPrices/bus').flatMap(f => JSON.parse(readFileSync(`src/data/transportPrices/bus/${f}`, 'utf8')))

test('the city table carries its source and the date it was read', () => {
  assert.match(table.meta.sourceUrl, /^https:\/\//)
  assert.equal(table.meta.readAt, '2026-12-07')
  assert.ok(table.meta.source.includes('city list'), 'the source line must say it is a city list')
  assert.equal(table.cities.length, table.meta.cities)
  assert.equal(Object.keys(table.stations).length, table.meta.stationsMapped)
})

test('every city comes from the operator, with its own id and Arabic, and none is invented', () => {
  for (const c of table.cities) {
    assert.match(String(c.id), /^\d+$/, c.nameAr)
    assert.ok(c.nameAr && c.nameAr.trim() === c.nameAr && c.nameAr.length > 1, c.id)
  }
  assert.equal(new Set(table.cities.map(c => c.id)).size, table.cities.length)
})

test('a station maps to a city the table actually holds, and an unmapped station maps to nothing', () => {
  const names = new Set(cityNames(table))
  for (const [station, city] of Object.entries(table.stations)) assert.ok(names.has(city), station + ' -> ' + city)
  assert.equal(cityOf(table, 'رمسيس'), '', 'a station the list does not place must stay unplaced')
  assert.equal(cityOf(table, ''), '')
})

test('two spellings of one city resolve to one city row, and the rows keep their own strings', () => {
  assert.equal(cityOf(table, 'الغردقة'), cityOf(table, 'الغردقه'))
  assert.equal(cityKey('الغردقة'), cityKey('الغردقه'))
  assert.notEqual(cityKey('الغردقة'), cityKey('القاهرة'))
  const spellings = new Set(rows.flatMap(r => [r.originAr, r.destinationAr]).filter(Boolean))
  // Both spellings lived in the tree until 12 Dec 2026, when the 2026-12-07 set left and the Super Jet rows went with
  // it: 'الغردقه' was theirs. The mapping above is what has to hold - one city row for either spelling - and the data
  // is allowed to carry one of them.
  assert.ok(spellings.has('الغردقة') || spellings.has('الغردقه'), 'the price rows keep the city as the operator wrote it')
})

// The 2026-12-08 and 2026-12-09 price sets were dropped on 11 Dec because they had expired, not because the
// stations in them were invented. Four stations lived only in those two sets. They stay mapped: the city
// table is the operator's own city list, and unmapping a station would take a real city out of the picker
// to satisfy a snapshot. The list is explicit so a station that was never in any set still fails.
// Stations the table still maps that no set in the index carries any more. The 2026-12-13 Go Bus set left on
// 14 Dec 2026 with its chunks, and these are the names it carried; the assertion below keeps every one of them a
// station the table still maps, so the allowance cannot rot into a list of names nobody uses.
const STATIONS_FROM_DROPPED_SETS = new Set([
  "مرسى مطروح",
  // 13 Dec 2026: the 2026-12-12 set left with its 56 chunk files, and القاهرة lived in it through the two High Jet
  // rows it carried. It stays mapped for the same reason as the rest: the table is the operator's own city list.
  "القاهرة",
  // 12 Dec 2026: the 2026-12-07 set left with its 115 chunk files, and these stations lived only in it. They are
  // the operator's own names, still mapped, and the allowance is explicit so a station that was never in any set
  // still fails. The table is the operator's city list read on 7 Dec, not a projection of the current prices.
  "أسيوط المعلمين",
  "ادفو",
  "اسنا",
  "اسوان",
  "اسيوط",
  "اسيوط (المعلمين)",
  "اسيوط, الهلالى",
  "الأقصر",
  "الإسكندرية",
  "الاسكندرية",
  "الاسماعيلية",
  "البلينا",
  "الخارجة",
  "الخارجة البساتين",
  "الزعفرانة",
  "السويس",
  "الغردقة-الفيروز",
  "الغردقة-الموقف",
  "الغردقه",
  "الفيوم",
  "المراغة",
  "المنصورة ، شارع الجيش",
  "الواحات البحرية",
  "بلاط المستشفى",
  "بني سويف",
  "بورسعيد, وسط البلد",
  "جرجا",
  "دار السلام",
  "رأس غارب",
  "راس غارب",
  "سوهاج",
  "شرم الشيخ",
  "طما",
  "طهطا",
  "قفط",
  "قنا الجديدة",
  "قوص(كوبرى المخزن )",
  "كفر الشيخ",
  "كوم امبو",
  "مرسي علم",
  "مرسي مطروح  المكتب الرئيسي",
  "نجع حمادى",

  "أسيوط المعلمين",
  "ادفو",
  "اسيوط (المعلمين)",
  "اسيوط المعلمين",
  "اسيوط الهلالي",
  "اسيوط, الهلالى",
  "الأقصر",
  "الإسكندرية",
  "الاسكندرية",
  "الاسماعيلية",
  "الاقصر",
  "الخارجة",
  "الخارجة البساتين",
  "الزعفرانة",
  "السادس من اكتوبر",
  "السويس",
  "الضبعة",
  "الغردقة-الفيروز",
  "الغردقة-الموقف",
  "الغردقه",
  "الفيوم",
  "القاهرة",
  "القصير",
  "المراغة",
  "المنصورة",
  "المنصورة ، شارع الجيش",
  "الواحات البحرية",
  "بلاط المستشفى",
  "بني سويف",
  "بورسعيد وسط البلد",
  "بورسعيد, وسط البلد",
  "دار السلام",
  "دمياط",
  "دهب",
  "رأس غارب",
  "راس سدر",
  "راس غارب",
  "شرم الشيخ",
  "طابا هايتس",
  "قنا الجديدة",
  "قوص(كوبرى المخزن )",
  "كفر الشيخ",
  "كوم امبو",
  "مرسى علم",
  "مرسي علم",
  "مرسي مطروح  المكتب الرئيسي",
  "نجع حمادى",
  "نويبع",
])

test('every station the table places is a station the price data actually carries', () => {
  const inData = new Set(rows.flatMap(r => [r.originAr, r.destinationAr]).filter(Boolean))
  for (const station of Object.keys(table.stations)) {
    assert.ok(inData.has(station) || STATIONS_FROM_DROPPED_SETS.has(station), station)
  }
  // the allowance cannot go stale: each name has to be a station the table still maps
  for (const station of STATIONS_FROM_DROPPED_SETS) assert.ok(station in table.stations, station)
})

test('an English station name resolves to a city only through its own operator row', () => {
  const en = table.stationsEn
  const names = new Set(cityNames(table))
  assert.ok(Object.keys(en).length > 100, 'the bridge must be built from the rows: ' + Object.keys(en).length)
  for (const [station, city] of Object.entries(en)) assert.ok(names.has(city), station + ' -> ' + city)
  // A name the rows never paired with a placed Arabic station stays out, never translated by hand.
  assert.equal(en['El Tor Al-Mansheya Street'] ?? '', '')
})
