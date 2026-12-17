import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source = fs.readFileSync(new URL('../src/AdminHealth.jsx', import.meta.url), 'utf8')
test('audit log search and export carry the campaign message id', () => {
  assert.ok(source.includes('row.messageId]'), 'search matches a campaign by its message id')
  assert.ok(source.includes("'معرّف الرسالة'"), 'CSV export names the message id column')
  assert.ok(source.includes("r.messageId||''"), 'CSV export writes the message id')
})
