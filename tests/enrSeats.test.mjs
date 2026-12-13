import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseEnrSeats, enrRouteLink, enrTrainNumber, fetchEnrSeats } from '../src/utils/enrSeats.js'
import { ENR_STATIONS, enrStationId, enrStationCodeFromRecord } from '../src/data/enrStations.js'

const coach = (id, shortName, seatCount, code = '1') => ({
  params: { code, seatCount: String(seatCount) },
  coachClass: { id, shortName },
})

const answer = (name, coaches, costs = { 1210000: 22000, 1210001: 17000 }) => ([{
  classesCostMap: costs,
  steps: [{ train: { name, servicePoints: coaches } }],
}])

test('seat counts are the sum per coach class, priced in pounds', () => {
  const result = parseEnrSeats(answer('903', [
    coach('1210000', 'AC 1', 31), coach('1210000', 'AC 1', 4),
    coach('1210001', 'AC 2', 60), coach('1210001', 'AC 2', 53),
    coach('1210001', 'AC 2', 35), coach('1210001', 'AC 2', 14),
  ]), '903')
  assert.equal(result.state, 'ok')
  assert.equal(result.total, 197)
  assert.deepEqual(result.classes.map(row => [row.name, row.seats, row.price]), [['AC 2', 162, 170], ['AC 1', 35, 220]])
})

test('a returned zero is kept as a class, so the screen can say التذاكر نفدت', () => {
  const result = parseEnrSeats(answer('2006', [coach('1210001', 'AC 2', 0)]), '2006')
  assert.equal(result.state, 'ok')
  assert.equal(result.total, 0)
  assert.deepEqual(result.classes.map(row => [row.name, row.seats]), [['AC 2', 0]])
})

test('a number written with a class word still asks about the right train', () => {
  assert.equal(enrTrainNumber('2030 تالجو'), '2030')
  assert.equal(enrTrainNumber('965'), '965')
  assert.equal(enrTrainNumber(''), '')
})

test('an empty answer is "not offered", never sold out', () => {
  assert.deepEqual(parseEnrSeats([], '903'), { state: 'not_found' })
})

test('an answer for a different train is an error, not a number', () => {
  assert.equal(parseEnrSeats(answer('119', [coach('1210059', 'GA 2', 189)]), '903').state, 'error')
})

test('a broken coach count is an error, not a zero', () => {
  const broken = answer('903', [{ params: {}, coachClass: { id: '1210000', shortName: 'AC 1' } }])
  assert.equal(parseEnrSeats(broken, '903').state, 'error')
})

test('station ids resolve through the app spellings, and Bashteel is a boarding point', () => {
  assert.equal(ENR_STATIONS.length, 39)
  assert.equal(enrStationId('القاهرة (رمسيس)')?.en, 'CAIRO')
  assert.equal(enrStationId('الإسكندرية')?.en, 'ALEXANDRIA')
  assert.equal(enrStationId('اسوان')?.en, 'ASWAN')
  // «صعيد مصر» is the Upper Egypt station at Bashteel (SIS, 12 Oct 2024), and the booking engine sells it:
  // 45 trips صعيد مصر → القاهرة and 42 القاهرة → صعيد مصر on 2026-12-16, fares and seat counts included.
  const upper = enrStationId('صعيد مصر')
  assert.equal(upper?.en, 'UPPER EGYPT')
  assert.equal(upper?.id, '985257658148595469')
  assert.equal(upper?.code, '40020')
  assert.equal(enrStationId('UPPER EGYPT')?.id, upper.id, 'the sample rows carry ENR\'s English name')
  assert.equal(enrStationId('بشتيل')?.id, upper.id, 'the name passengers use for Bashteel is the station that sells online')
  assert.equal(enrStationId('بشتيل الجديدة')?.id, upper.id)
  assert.equal(enrStationId('الفيوم'), null, 'a station the booking engine does not know stays unresolved')
})

test('the official link carries the route and the date, and no train filter', () => {
  const link = enrRouteLink({ from: 'القاهرة', to: 'الإسكندرية', date: '2026-12-12' })
  assert.match(link, /^https:\/\/obs\.enr\.gov\.eg\/o-city\/obs\/enr\/railway\/en\/booktickets\?/)
  assert.match(link, /from=CAIRO/)
  assert.match(link, /to=ALEXANDRIA/)
  assert.match(link, /departure=2026-12-12/)
  assert.match(link, /back=2026-12-13/)
  assert.equal(/trainNumber/.test(link), false, 'a train filter breaks the page')
})

test('rule 1: the panel states the source and the time of the last read', () => {
  const src = fs.readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
  assert.match(src, /آخر قراءة الساعة/, 'the minute of the read still rides the panel')
  assert.equal(src.includes('موقع السكة الحديد الرسمي'), false, 'the site name left the screen: the sources page carries it')
  assert.equal((src.match(/clockCairo\(result\.readAt\)/g) || []).length >= 3, true, 'the read time rides every state')
  assert.match(src, /fetchEnrSeats/)
  assert.equal(/setInterval|localStorage|sessionStorage/.test(src), false, 'no polling and no cached count')
})

test('rule 2: «التذاكر نفدت» is printed only from a returned zero for that class', () => {
  const src = fs.readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
  assert.equal((src.match(/التذاكر نفدت/g) || []).length, 1, 'printed in the zero branch and nowhere else')
  assert.match(src, /row\.seats === 0 \? \(result\.allZero \? <b[^>]*>\{trEn\('مفيش مقاعد معروضة', lang\)\}<\/b> : <b[^>]*>\{trEn\('التذاكر نفدت', lang\)\}<\/b>\)/)
  const soldOutElsewhere = parseEnrSeats([], '2006')
  assert.notEqual(soldOutElsewhere.state, 'ok', 'an empty answer never reaches the sold-out branch')
  // Every class at zero is the answer a segment the railway is not selling online gives, not a sold-out train.
  assert.equal(parseEnrSeats(answer('2006', [coach('1210001', 'AC 2', 0)]), '2006').allZero, true)
  assert.equal(parseEnrSeats(answer('2006', [coach('1210001', 'AC 2', 0), coach('1210000', 'AC 1', 4)]), '2006').allZero, false)
})

test('rule 3: anything we could not confirm says «التوافر مش متأكد» and keeps the link', () => {
  const src = fs.readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
  for (const state of ['not_found', 'unlinked', 'error']) {
    const branch = src.slice(src.indexOf(`result?.state === '${state}'`))
    assert.match(branch.slice(0, 400), /التوافر مش متأكد/, `${state} must say the availability is unconfirmed`)
  }
  assert.match(src, /href=\{result\?\.link \|\| link\}/, 'the official link is rendered outside every branch')
})

test('rule 4: no price is shown for a segment that has no fare of its own', () => {
  const src = fs.readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
  assert.equal(/startingPrice/.test(src), false, 'the full-route starting price is never read')
  assert.match(src, /row\.price === null \? trEn\('السعر على الموقع', lang\)/)
  const noFare = parseEnrSeats([{ classesCostMap: {}, steps: [{ train: { name: '903', servicePoints: [coach('1210000', 'AC 1', 4)] } }] }], '903')
  assert.equal(noFare.state, 'ok')
  assert.deepEqual(noFare.classes.map(row => [row.name, row.seats, row.price]), [['AC 1', 4, null]], 'a class with no documented fare carries no number')
})

test('Arabic-Indic digits are read before matching, and counts and fares must be plain non-negative integers', () => {
  assert.equal(enrTrainNumber('٢٠٣٠ تالجو'), '2030')
  const arabic = parseEnrSeats([{ classesCostMap: { 1210000: '٢٢٠٠٠' }, steps: [{ train: { name: '٩٠٣', servicePoints: [
    { params: { seatCount: '٣١' }, coachClass: { id: '1210000', shortName: 'AC 1' } },
  ] } }] }], '٩٠٣')
  assert.equal(arabic.state, 'ok')
  assert.deepEqual(arabic.classes.map(row => [row.name, row.seats, row.price]), [['AC 1', 31, 220]])

  const negative = parseEnrSeats([{ steps: [{ train: { name: '903', servicePoints: [{ params: { seatCount: '-1' }, coachClass: { id: '1', shortName: 'AC 1' } }] } }] }], '903')
  assert.equal(negative.state, 'error', 'a negative count is not a count')

  const fractional = parseEnrSeats([{ classesCostMap: { 1: '220.5' }, steps: [{ train: { name: '903', servicePoints: [{ params: { seatCount: '4' }, coachClass: { id: '1', shortName: 'AC 1' } }] } }] }], '903')
  assert.equal(fractional.classes[0].price, null, 'a fare that is not a whole number of piastres is not printed')

  const overflow = parseEnrSeats([{ steps: [{ train: { name: '903', servicePoints: [
    { params: { seatCount: '9007199254740991' }, coachClass: { id: '1', shortName: 'AC 1' } },
    { params: { seatCount: '9007199254740991' }, coachClass: { id: '1', shortName: 'AC 1' } },
  ] } }] }], '903')
  assert.equal(overflow.state, 'error', 'a sum that cannot be held exactly is refused')
})

test('the answer must be the journey we asked about, and the rounded fromId/toId cannot prove it alone', () => {
  const cairo = '606534187276566625', alex = '606535384603557938', luxor = '606535391914229829'
  const route = extra => [{ steps: [{ ...extra, fromDate: '2026-12-12T06:00:00.000+02:00', train: { name: '903', servicePoints: [
    { params: { seatCount: '4' }, coachClass: { id: '1', shortName: 'AC 1' } },
  ] } }] }]
  const asked = { fromId: cairo, toId: alex, fromEn: 'CAIRO', toEn: 'ALEXANDRIA', date: '2026-12-12' }
  // The live answer carries both: exact string ids inside from/to, and a rounded number in fromId/toId.
  const live = route({ from: { id: cairo, name: 'CAIRO' }, to: { id: alex, name: 'ALEXANDRIA' }, fromId: JSON.parse(cairo), toId: JSON.parse(alex) })
  assert.equal(JSON.parse(cairo), 606534187276566700, 'JSON really does round this id')
  assert.equal(parseEnrSeats(live, '903', asked).state, 'ok', 'a correct answer is not sunk by the rounded number')
  const other = route({ from: { id: cairo, name: 'CAIRO' }, to: { id: luxor, name: 'LUXOR' }, fromId: JSON.parse(cairo), toId: JSON.parse(luxor) })
  assert.equal(parseEnrSeats(other, '903', asked).state, 'error', 'another arrival station')
  assert.equal(parseEnrSeats(route({ from: { id: cairo, name: 'CAIRO' }, to: { id: alex, name: 'ALEXANDRIA' }, fromId: JSON.parse(cairo), toId: JSON.parse(alex) }), '903', { ...asked, date: '2026-12-13' }).state, 'error', 'another date')
  // Numbers only: acceptable while the expected station still owns its double, refused once it does not.
  assert.equal(parseEnrSeats(route({ fromId: JSON.parse(cairo), toId: JSON.parse(alex) }), '903', asked).state, 'ok')
  assert.equal(parseEnrSeats(route({ fromId: JSON.parse(cairo), toId: JSON.parse(luxor) }), '903', { ...asked, toId: luxor, toEn: 'LUXOR' }).state, 'error', 'LUXOR shares its double with two other stations, so the number cannot prove it')
})

test('a question we should not ask is refused before it reaches the railway', async () => {
  const same = await fetchEnrSeats({ from: 'القاهرة', to: 'القاهرة', trainNumber: '903', date: '2026-12-12' })
  assert.equal(same.state, 'error')
  assert.equal(same.reason, 'invalid search')
  const badDate = await fetchEnrSeats({ from: 'القاهرة', to: 'الإسكندرية', trainNumber: '903', date: '2026-02-31' })
  assert.equal(badDate.reason, 'invalid search')
  const badNumber = await fetchEnrSeats({ from: 'القاهرة', to: 'الإسكندرية', trainNumber: 'abc', date: '2026-12-12' })
  assert.equal(badNumber.reason, 'invalid search')
  const unlinked = await fetchEnrSeats({ from: 'الفيوم', to: 'الإسكندرية', trainNumber: '903', date: '2026-12-12' })
  assert.equal(unlinked.state, 'unlinked')
  assert.equal(typeof unlinked.readAt.getTime(), 'number', 'every state carries the read time')
})

test('a station record with an empty params.station_code takes its code from description', () => {
  assert.equal(enrStationCodeFromRecord({ params: {}, description: '40020' }), '40020')
  assert.equal(enrStationCodeFromRecord({ params: { station_code: '16879' }, description: '16879' }), '16879')
  assert.equal(enrStationCodeFromRecord({ params: { station_code: '   ' }, description: '40020' }), '40020')
  assert.equal(enrStationCodeFromRecord({ params: {}, description: '' }), null)
})

test('the Upper Egypt station is asked like any other, and nothing turns it away as a fare zone', () => {
  const src = fs.readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
  assert.equal(src.includes('نقطة سعرية'), false, 'the fare-zone sentence is gone from the seat panel')
  assert.equal(src.includes("state === 'zone'"), false, 'and so is the state that printed it')
  const day = fs.readFileSync(new URL('../src/utils/enrSeats.js', import.meta.url), 'utf8')
  assert.equal(/isEnrZoneOnly/.test(day), false, 'the seat query no longer refuses a station by name')
})
