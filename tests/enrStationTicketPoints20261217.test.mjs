// Muse, 17 Dec 2026: the official list carries ticket-selling points that carry no office word at all
// («تذاكر شبرا 2», «تذاكر شبرا الخيمة»), and a «شبرا» search offered them as stations. The picker must not
// offer them; the resolver must still know their names, because the timetable prints them.
//
// What this measures is the snapshot the filter was measured on (the live feed, 16 Dec 2026): 4,058 named
// entries, 456 service points, 15 of them ticket rows. The count is pinned to that snapshot on purpose —
// the live list changes when the railway adds a station, and a test that refetched it would go red for a
// reason that has nothing to do with this code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { allEnrStations, enrStationId, isEnrServicePoint, rememberOfficialStations } from '../src/data/enrStations.js'

const ROWS = JSON.parse(readFileSync(new URL('./fixtures/enrStations20261216.json', import.meta.url), 'utf8'))
// The fifteen the office markers miss: they say «تذاكر» or TOM and nothing else.
const TICKET_POINTS = [
  'بيع تذاكر', 'تذاكر اسكندرية', 'تذاكر الخطاطبه', 'تذاكر الصرف', 'تذاكر المنصورة',
  'تذاكر بنها', 'تذاكر دمنهور', 'تذاكر سيدي جابر', 'تذاكر شبرا 2', 'تذاكر شبرا الخيمة',
  'تذاكر قليوب', 'تذاكر قها', 'تذاكر ميت غمر', 'تذاكرنكلا', 'بيع تذاكر زاوية البقلي',
]

rememberOfficialStations(new Map(ROWS.map(row => [row.id, { ar: row.ar, en: row.en, code: '' }])))

test('the snapshot is 4,058 named entries and 456 of them are service points', () => {
  assert.equal(ROWS.length, 4058)
  assert.equal(ROWS.filter(isEnrServicePoint).length, 456)
})

test('the fifteen ticket-selling points are kept out of the picker', () => {
  const offered = new Set(allEnrStations().map(station => station.id))
  // Two of these names carry two rows each (one of the pair also says "Office", so the office markers
  // already caught it): every row that prints the name must stay out of the picker.
  let rows = 0
  for (const name of TICKET_POINTS) {
    const matching = ROWS.filter(row => row.ar === name)
    assert.ok(matching.length >= 1, `${name}: not in the snapshot`)
    for (const row of matching) { rows += 1; assert.ok(!offered.has(row.id), `${name} was offered as a station`) }
  }
  assert.equal(rows, 17, 'the fifteen names cover seventeen rows in the snapshot')
})

test('a printed ticket-point name still resolves, and a «شبرا» search offers stations only', () => {
  const ticket = ROWS.find(row => row.ar === 'تذاكر شبرا 2')
  assert.equal(enrStationId('تذاكر شبرا 2')?.id, ticket.id)

  const key = value => String(value ?? '').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim()
  const hits = allEnrStations().filter(station => key(station.ar).includes(key('شبرا')) || /shubra|shobra/i.test(station.en))
  assert.deepEqual(hits.map(station => station.ar).sort(), [
    'شبرا الخيمه', 'شبرا النمله', 'شبرا قاص', 'شبرا قباله', 'شبرابخوم', 'كفر شبرا زنجي',
  ].sort())
  for (const station of hits) assert.equal(isEnrServicePoint(station), false, station.ar)
})
