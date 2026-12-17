import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ui = readFileSync('src/components/TransportPrices.jsx', 'utf8')

test('the destination picker answers the tap that opened it', () => {
  // Destinations come from the chunk, so the second select is briefly empty. It says so in its own
  // option instead of sitting blank, and it stays disabled until the rows are there.
  assert.ok(/from&&!rows\?ts\('جاري تحميل الوجهات…'\):ts\('إلى'\)/.test(ui))
  assert.ok(/disabled=\{!from\|\|!rows\}/.test(ui))
})
