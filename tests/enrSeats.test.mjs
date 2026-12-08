import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseEnrSeats, enrRouteLink, enrTrainNumber } from '../src/utils/enrSeats.js'
import { ENR_STATIONS, ENR_ZONE_ONLY, enrStationId } from '../src/data/enrStations.js'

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

test('a returned zero is kept as a class, so the screen can say مكتمل', () => {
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

test('station ids resolve through the app spellings and refuse the fare zone', () => {
  assert.equal(ENR_STATIONS.length, 38)
  assert.equal(ENR_ZONE_ONLY.length, 1)
  assert.equal(enrStationId('القاهرة (رمسيس)')?.en, 'CAIRO')
  assert.equal(enrStationId('الإسكندرية')?.en, 'ALEXANDRIA')
  assert.equal(enrStationId('اسوان')?.en, 'ASWAN')
  assert.equal(enrStationId('صعيد مصر'), null, 'the fare zone is never a boarding point')
  assert.equal(ENR_STATIONS.some(station => station.en === 'UPPER EGYPT'), false)
  assert.equal(enrStationId('بشتيل'), null, 'a stop outside the booking engine stays unresolved')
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

test('the screen states the source, the read time and every refusal wording', () => {
  const src = fs.readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
  assert.match(src, /عدد المقاعد من موقع السكة الحديد الرسمي، اتقرأ الساعة/)
  assert.match(src, /مالقيناش القطار ده على الحجز في التاريخ ده/)
  assert.match(src, /ده مش معناها إن المقاعد خلصت/)
  assert.match(src, /مكتمل/)
  assert.match(src, /مفيش رقم بنعرضه/)
  assert.match(src, /fetchEnrSeats/)
  assert.equal(/setInterval|localStorage|sessionStorage/.test(src), false, 'no polling and no cached count')
})

test('the train row carries the check, and the row file changes by two lines only', () => {
  const src = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')
  assert.equal((src.match(/^import EnrSeatCheck from '\.\/EnrSeatCheck'$/gm) || []).length, 1, 'one import')
  assert.equal((src.match(/<EnrSeatCheck /g) || []).length, 1, 'one render inside the train row')
  assert.match(src, /<EnrSeatCheck train=\{\{no:row\.no\}\} from=\{fromKey\} to=\{to\}\/>/)
})
