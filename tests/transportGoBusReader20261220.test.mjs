import test from 'node:test'
import assert from 'node:assert/strict'
import { gobusStations, extractGoBusTrips } from '../scripts/transport-fetch.mjs'

// The two answers GoBus actually sends, trimmed to the fields the reader touches. The names are the company's own
// public station names; nothing here is a person.
const network = [
  {
    TripRegion_Code: 2,
    TripRegion_NameA: 'القاهرة',
    TripRegion_NameE: 'Cairo',
    Stations: [
      { Code: 8, NameA: 'عبد المنعم رياض', NameE: 'Tahrir ', IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true },
      { Code: 15, NameA: 'الجيزة', NameE: 'Giza', IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true },
      { Code: 615, NameA: 'هايبر وان', NameE: 'Hyper one', IsShowFromWeb_Cust_From: false, IsShowFromWeb_Cust_To: false },
    ],
  },
  {
    TripRegion_Code: 1,
    TripRegion_NameA: 'الغردقة',
    TripRegion_NameE: 'Hurghada',
    Stations: [
      { Code: 1, NameA: 'الغردقة', NameE: 'Hurghada', IsShowFromWeb_Cust_From: true, IsShowFromWeb_Cust_To: true },
    ],
  },
]

const trips = [
  {
    TripDateTime: '2026-12-21T01:00:00',
    TripPrice: 600,
    RemainChairs: 38,
    TripServKind_NameA: 'سوبر جو د',
    TripServKind_NameE: 'Super Go D',
    TripServKind_Code: 3,
  },
  {
    TripDateTime: '2026-12-21T03:15:00',
    TripPrice: 600,
    RemainChairs: 27,
    TripServKind_NameE: 'Super Go D',
  },
  {
    TripDateTime: '2026-12-21T00:15:00',
    TripPrice: 720,
    RemainChairs: null,
    TripServKind_NameE: 'GoMini',
  },
]

test('the station reader takes Code/NameA/NameE and both sellable flags', () => {
  const stations = gobusStations(network)
  assert.equal(stations.length, 4)
  const tahrir = stations.find((s) => s.id === '8')
  // NameE is the English name and it arrives with a trailing space; NameA is Arabic. One string in both fields made
  // every English origin an Arabic one.
  assert.deepEqual({ ...tahrir }, { id: '8', nameAr: 'عبد المنعم رياض', nameEn: 'Tahrir', from: true, to: true })
  const hidden = stations.find((s) => s.id === '615')
  assert.equal(hidden.from, false)
  assert.equal(hidden.to, false)
  assert.equal(stations.find((s) => s.id === '1').nameEn, 'Hurghada')
})

test('a station missing NameE keeps its Arabic name in both fields rather than an empty one', () => {
  const stations = gobusStations([{ Stations: [{ Code: 99, NameA: 'محطة' }] }])
  assert.deepEqual({ ...stations[0] }, { id: '99', nameAr: 'محطة', nameEn: 'محطة', from: true, to: true })
})

test('the trip reader takes the fields the answer sends: class, fare, departure, remaining chairs', () => {
  const rows = extractGoBusTrips(trips)
  assert.equal(rows.length, 2)
  const sup = rows.find((r) => r.className === 'Super Go D')
  assert.equal(sup.fare, 600)
  assert.equal(sup.count, 2)
  assert.equal(sup.earliest, '01:00')
  // The fewest chairs left among the class's departures - the read is a snapshot, so it reports the tightest one.
  assert.equal(sup.seats, 27)
  const mini = rows.find((r) => r.className === 'GoMini')
  assert.equal(mini.earliest, '00:15')
  assert.equal(mini.seats, null) // no RemainChairs on the row: no number, never a zero
})

test('a trip with no fare produces no row, and an answer that is not a list produces nothing', () => {
  assert.equal(extractGoBusTrips([{ TripDateTime: '2026-12-21T01:00:00', TripServKind_NameE: 'Super Go D' }]).length, 0)
  assert.equal(extractGoBusTrips([]).length, 0)
  assert.equal(extractGoBusTrips({ message: 'no trips' }).length, 0)
})
