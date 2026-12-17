import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const records = fs.readFileSync(new URL('../src/admin/AdminTransitRecords.jsx', import.meta.url), 'utf8')
const history = fs.readFileSync(new URL('../src/admin/TransportHistory.jsx', import.meta.url), 'utf8')
const lookup = fs.readFileSync(new URL('../src/admin/CatalogExactLookup.jsx', import.meta.url), 'utf8')

// The transit screen renders this editor twice, once per collection. Both copies carried the same
// «تاريخ سجل واستعادة نسخة» and «فتح سجل سحابي بهويته» headings, so a restore could not be told from
// the other collection's restore.
test('each transit history block names the collection it restores', () => {
  assert.ok(records.includes("scopeLabel={label.replace(/^سجلات\\s+/,'').replace(/ records$/,'')}"), 'the editor passes its collection label down')
  assert.ok(history.includes("at('تاريخ سجل {scope} واستعادة نسخة',{scope:scopeLabel})"), 'the history card titles itself with the scope')
  assert.ok(history.includes(":at('تاريخ سجل واستعادة نسخة')"), 'and keeps the old title where no scope is passed')
})

test('each exact-id lookup names the collection it reads', () => {
  assert.ok(lookup.includes("at('فتح سجل سحابي بهويته من «{scope}»',{scope:scopeLabel})"), 'the lookup labels itself with the scope')
  assert.ok(lookup.includes(":at('فتح سجل سحابي بهويته')"), 'and keeps the old label where no scope is passed')
})
