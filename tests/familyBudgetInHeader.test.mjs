import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The spending line was its own full-width box under the household card: a second card, saying one thing, taking a
// row of its own. It belongs to the household it describes, so it sits in that card's header now. Nothing is hidden
// and nothing left the screen: the label, the amount and the link to the expenses screen are all still there.
const src=readFileSync(new URL('../src/components/Family.jsx',import.meta.url),'utf8')

test('the budget line is not a card of its own any more',()=>{
  assert.equal(/budgetLine&&<div className="flex items-center gap-2 rounded-2xl border border-line bg-paper/.test(src),false,'the standalone box is gone')
})

test('it is in the household header, with its amount and its link',()=>{
  // The window is a character budget, not a rule: 9 Dec added a comment inside the card header (the «إضافة فرد»
  // button stopped being a second accent), so the same card now needs a wider window. The assertions are unchanged.
  const card=src.slice(src.indexOf("trEn(tx('family-home-title'), lang)"),src.indexOf("trEn(tx('family-home-title'), lang)")+1900)
  assert.ok(card.includes('budgetLine&&<p'),'the budget sits inside the household card')
  assert.ok(card.indexOf('budgetLine&&<p')<card.indexOf("tx('family-members-label')"),'above the members row, in the card header')
  assert.ok(card.includes('budgetLine.amountText'),'with the amount')
  assert.ok(card.includes("tx('family-expenses-link')"),'and the way to the expenses screen')
  assert.match(card,/min-h-9/,'the link is a real target')
})

test('the budget is still computed and still shown when there is one',()=>{
  assert.ok(src.includes('familyBudgetLine()'),'the figure is still read from the same place')
  assert.equal((src.match(/budgetLine\.amountText/g)||[]).length,1,'shown once, not twice')
})
