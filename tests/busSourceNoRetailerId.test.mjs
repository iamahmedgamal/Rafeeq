import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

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
        if (/retailerPartnerNumber/i.test(JSON.stringify(row))) offenders.push(`${mode}/${file}:${row.id}`)
        assert.match(row.sourceUrl, /^https:\/\//, `${mode}/${file}:${row.id} lost its source link`)
        assert.ok(!row.sourceUrl.includes('&&'), `${mode}/${file}:${row.id} has a doubled separator`)
      }
    }
  }
  assert.ok(rows > 1000, 'rows read: ' + rows)
  assert.deepEqual(offenders, [], 'retailer ids belong to the carriers, not to us: ' + offenders.slice(0, 5).join(', '))
})

test('a stripped query still names the same read, minus the identity', () => {
  const rows = JSON.parse(readFileSync('src/data/transportPrices/bus/bus-13.json', 'utf8'))
  const distributor = rows.filter(row => /book\.api\.distribusion\.com/.test(row.sourceUrl))
  assert.ok(distributor.length > 0, 'the file still carries its Distribusion reads')
  for (const row of distributor) {
    assert.match(row.sourceUrl, /marketingCarrierCode=SUJT/)
    assert.match(row.sourceUrl, /search_bounds\[0\]\[departure_date\]=2026-12-07/)
    assert.match(row.sourceUrl, /currency=EGP/)
  }
})
