import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's fourth annex, item 55: one feature carried two names on one screen. The row and the badge now agree.
const src = readFileSync(new URL('../src/components/FamilyHousehold.jsx', import.meta.url), 'utf8')

test('the sharing badge uses the same name as the row', () => {
  assert.ok(!src.includes('Pro عائلي'), 'the badge still carries the second name')
  assert.match(src, /<Crown size=\{11\} \/> مشاركة العائلة<\/span>/)
  assert.match(src, /مشاركة العائلة \(Pro\)/)
})
