import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { carriesRetailerId, stripRetailerId } from '../src/utils/sourceQuery.js'

// Every bus and train row carries the exact query that produced its price, so a person can see where a
// number came from. Some of those queries were issued with a booking partner's own retailer number.
// That number belongs to the carrier, not to us: it must not be written into the tree and the app must
// never send it. The rest of the query still names the read, so the parameter is stripped and the rest
// of the link is kept exactly as it was.
test('no row carries a third-party retailer id anywhere in it', () => {
  const offenders = []
  let rows = 0
  for (const mode of ['bus', 'train']) {
    for (const file of readdirSync(`src/data/transportPrices/${mode}`)) {
      if (!file.endsWith('.json')) continue
      for (const row of JSON.parse(readFileSync(`src/data/transportPrices/${mode}/${file}`, 'utf8'))) {
        rows += 1
        if (carriesRetailerId(row)) offenders.push(`${mode}/${file}:${row.id}`)
        assert.match(row.sourceUrl, /^https:\/\//, `${mode}/${file}:${row.id} lost its source link`)
        assert.ok(!row.sourceUrl.includes('&&'), `${mode}/${file}:${row.id} has a doubled separator`)
      }
    }
  }
  assert.ok(rows > 1000, 'rows read: ' + rows)
  assert.deepEqual(offenders, [], 'retailer ids belong to the carriers, not to us: ' + offenders.slice(0, 5).join(', '))
})

// The intercity catalogue and the trip-price file carry the same kind of source links and were
// outside the scan above: 26 retailer numbers sat in them (found 2026-12-17). They are in the scan now.
test('the intercity catalogue and trip prices carry no retailer id either', () => {
  for (const file of ['src/data/transit.js', 'src/data/intercityTripPrices.json']) {
    assert.ok(!/retailerPartnerNumber/i.test(readFileSync(file, 'utf8')), `${file} carries a carrier retailer id`)
  }
})


// 12 Dec 2026: the Super Jet chunk that used to prove the stripping behaviour left the tree with the 2026-12-07 set.
// The rule is the same and it is now pinned on fixtures made here, so it holds whether or not the data happens to
// contain a distribusion row: a row carrying the carrier's number is caught, and stripping removes that parameter
// only - the rest of the query, its order and its encoding are what make the link a record of the read.
test('the retailer id is caught on a fixture row, and stripping it leaves the rest of the query intact', () => {
  const withId = { id: 'fixture-1', sourceUrl: 'https://book.api.distribusion.com/api/connections?search_bounds[0][departure_location][value][]=EGASWASW&retailerPartnerNumber=000000&search_bounds[0][arrival_location][value][]=EGCAIRAM' }
  const clean = { id: 'fixture-2', sourceUrl: 'https://go-bus.com/api/getTrips?from=36&to=15&tripDate=13%2F12%2F2026' }
  assert.equal(carriesRetailerId(withId), true)
  assert.equal(carriesRetailerId(clean), false)
  assert.equal(carriesRetailerId(null), false)
  assert.equal(carriesRetailerId({ id: 'fixture-3' }), false)

  const stripped = stripRetailerId(withId.sourceUrl)
  assert.ok(!/retailerPartnerNumber/i.test(stripped), 'the number is gone')
  assert.ok(!stripped.includes('&&') && !stripped.includes('?&'), 'no doubled separator is left behind')
  assert.equal(stripped, 'https://book.api.distribusion.com/api/connections?search_bounds[0][departure_location][value][]=EGASWASW&search_bounds[0][arrival_location][value][]=EGCAIRAM',
    'every other parameter keeps its place, its value and its encoding')
  assert.equal(stripRetailerId(clean.sourceUrl), clean.sourceUrl, 'a link without the number is untouched')
  assert.equal(stripRetailerId('https://x.test/q?retailerPartnerNumber=000000&departure=EGCAI'), 'https://x.test/q?departure=EGCAI', 'a leading parameter leaves no empty slot')
})
