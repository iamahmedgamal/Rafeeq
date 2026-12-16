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

test('the expenses summary takes the whole card width and the action sits under it', () => {
  assert.ok(home.includes('<div className="flex flex-col gap-2">'), 'the card body stacks instead of sharing a row')
  assert.equal(home.includes('<div className="flex items-end justify-between gap-2">'), false, 'the side-by-side row is gone')
  const block = home.slice(home.indexOf('data-testid="home-expenses-row"'), home.indexOf('data-testid="home-vault-card"'))
  assert.ok(block.includes('{expensesCardCaption(e,noSpend)}'), 'the caption is still the one source function')
  assert.ok(block.includes('onClick={onAddExpense}'), 'and the add button is still in the same card, now below it')
  assert.ok(block.indexOf('{expensesCardCaption(e,noSpend)}') < block.indexOf('onClick={onAddExpense}'), 'the summary comes first')
})

test('nothing was shortened, clamped or balanced away', () => {
  assert.ok(store.includes("'مصروفات النهارده'"), 'today-only caption (Ahmed)')
  assert.ok(store.includes('لسه مفيش مصروفات'), 'and the same empty-state sentence')
  // Scoped to the expenses row itself: the bills line below it in the same lead card clamps
  // at two lines by design (9 Dec), and that is not this card shortening its caption.
  assert.equal(/line-clamp/.test(home.slice(home.indexOf('data-testid="home-expenses-row"'), home.indexOf('data-testid="home-products-card"'))), false, 'no clamp on the card')
})
