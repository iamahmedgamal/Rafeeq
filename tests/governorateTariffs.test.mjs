import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { GOVERNORATE_TARIFFS, governorateTariff } from '../src/data/governorateTariffs.js'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('every governorate record is either sourced with a date or explicitly empty', () => {
  for (const t of GOVERNORATE_TARIFFS) {
    assert.ok(t.gov, 'record without a governorate')
    assert.ok(['numbers', 'no-numbers', 'none'].includes(t.state), t.gov + ' has an unknown state')
    if (t.state === 'none') {
      assert.ok(!t.pageUrl, t.gov + ' says no page but carries one')
      assert.ok(t.detail, t.gov + ' is empty without saying why')
    } else {
      assert.match(t.pageUrl, /^https?:\/\//, t.gov + ' needs the page it was read from')
      assert.match(t.date, /^\d{4}-\d{2}-\d{2}$/, t.gov + ' needs the decision date')
      assert.match(t.readAt, /^\d{4}-\d{2}-\d{2}$/, t.gov + ' needs the date it was read')
    }
  }
})

test('a fare on the card never comes without a page and a date behind it', () => {
  const withValues = GOVERNORATE_TARIFFS.filter(t => t.values && t.values.length)
  assert.ok(withValues.length > 0, 'the card should have at least one governorate with published fares')
  for (const t of withValues) {
    assert.equal(t.state, 'numbers', t.gov + ' shows fares but is not marked as published numbers')
    assert.ok(t.pageUrl && t.date, t.gov + ' shows fares without a page and a date')
  }
})

test('a governorate whose page has no table says so instead of showing a number', () => {
  for (const t of GOVERNORATE_TARIFFS.filter(x => x.state === 'no-numbers')) {
    assert.ok(!(t.values && t.values.length), t.gov + ' is marked no-numbers but carries fares')
  }
})

test('every governorate that has a hub has a record, so none of them is silent', () => {
  const lines = read('src/data/transit.js').split('\n')
  const start = lines.findIndex(l => l.startsWith('export const MICROBUS_HUBS'))
  assert.ok(start > 0, 'MICROBUS_HUBS should be in the transit data')
  const cities = new Set()
  for (const line of lines.slice(start + 1)) {
    const row = line.trim().replace(/,$/, '')
    if (row.startsWith('];')) break
    if (!row.startsWith('{')) continue
    const m = row.match(/"city":"([^"]+)"/)
    if (m) cities.add(m[1])
  }
  for (const city of cities) assert.ok(governorateTariff(city), 'no governorate tariff record for ' + city)
})

test('the tariff data carries Latin digits only', () => {
  const src = read('src/data/governorateTariffs.js')
  assert.ok(!/[\u0660-\u0669\u06F0-\u06F9]/.test(src), 'Arabic-Indic digits in the governorate tariff data')
})

test('the transport screen shows the governorate tariff next to the governorate, not inside a hub card', () => {
  const transit = read('src/components/Transit.jsx')
  assert.ok(transit.includes("import GovTariffCard from './GovTariffCard'"), 'the card is imported into the transport screen')
  assert.ok(transit.includes('<GovTariffCard'), 'the card is rendered on the transport screen')
  const card = read('src/components/GovTariffCard.jsx')
  assert.ok(card.includes('مش سعر موقف معيّن'), 'the card says it is a governorate decision, not a hub fare')
  assert.ok(card.includes('مفيش صفحة رسمية منشورة'), 'a governorate with no page says so on screen')
})
