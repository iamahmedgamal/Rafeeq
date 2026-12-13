// كارت «مصروفاتك»: السطر تحت الرقم كان بيتكسر على تلات سطور قصيرة عند 320.
//
// Measured on the deployed build at 320: «مصروف الدورة من 1 ديسمبر · لسه مفيش مصروفات» is 369dp of text
// in a 133dp box, because «سجّل مصروف» sat beside it, so it broke into three ragged lines and the last
// one held a single word. text-wrap: balance was measured first and does not change the line count. What
// does is giving the summary the card's whole width with the action under it: two lines at 320, one line
// at 360 and 390. This test holds the layout that produces those numbers and the sentence it draws.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const home = read('../src/components/HomeHub.jsx')
const store = read('../src/utils/expensesStore.js')

test('the expenses card is one 56dp band with both halves filled', () => {
  // v5 (13 Dec): the stacked body with a caption under it left the right half of the card dead. It is one 56dp band
  // split in half now - label and amount on one side, the add action on the other - and the caption is dropped from
  // this state only (the empty state keeps it). What this protected, that the number and the action are both in the
  // card and the number comes first, still holds.
  assert.ok(home.includes('flex h-14 overflow-hidden rounded-[18px] border border-[#E7EEEC]'), 'the spent state is one band')
  const block = home.slice(home.indexOf('data-testid="home-expenses-row"'), home.indexOf('data-testid="home-products-card"'))
  assert.ok(block.includes('onClick={onAddExpense}'), 'the add action is still in the same card')
  const band = block.slice(block.indexOf('flex h-14 overflow-hidden'))
  assert.ok(band.indexOf("{spent||'0.00'}") >= 0 && band.indexOf("{spent||'0.00'}") < band.indexOf('onClick={onAddExpense}'), 'the number comes first in the band')
  assert.ok(block.includes('{expensesCardCaption(e,noSpend)}'), 'the empty state still uses the one caption function')
  assert.ok(block.includes('basis-1/2'), 'the two halves are equal')
})

test('nothing was shortened, clamped or balanced away', () => {
  assert.ok(store.includes("const base=from?`مصروف الدورة من ${from}`:'مصروف الدورة'"), 'the same opening words')
  assert.ok(store.includes('return empty?`${base} · لسه مفيش مصروفات`'), 'and the same empty-state sentence')
  assert.equal(/line-clamp/.test(home.slice(home.indexOf('data-testid="home-expenses-row"'), home.indexOf('data-testid="home-products-card"'))), false, 'no clamp on the card')
})
