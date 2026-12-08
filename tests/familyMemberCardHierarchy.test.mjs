import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 67 (16:39): «بيتك، بص، حاسس إن في حاجات محتاجة تنظيم». The member card carried five controls at the same
// weight - the card menu, edit, delete, and a role picker under a summary - so the card read as a wall of buttons.
// The rest of the screen was already organised into panes; this is the card catching up with it.
const src=readFileSync(new URL('../src/components/Family.jsx',import.meta.url),'utf8')
const card=src.slice(src.indexOf('{active&&<div className="space-y-2 text-xs">'))
const panel=card.slice(card.indexOf('id="family-member-more"'),card.indexOf('id="family-member-more"')+4000)

test('the member card shows two controls: the thing you came to do, and «المزيد»',()=>{
  const head=card.slice(0,card.indexOf('id="family-member-more"'))
  assert.match(head,/onClick=\{startEdit\}/)
  assert.match(head,/>\{moreOpen\?'أقل':'المزيد'\}/)
  assert.doesNotMatch(head,/delMember/,'delete is not one of the two')
  assert.doesNotMatch(head,/family-card-menu/,'the card menu is not one of the two')
})

test('everything that was on the card is still there, one tap deeper',()=>{
  for(const marker of ['delMember','family-card-menu','shareHealthCard','exportMedsXlsx',"['شخصي','الزوج'",'family-include-vaccines']){
    assert.ok(panel.includes(marker),marker+' still reachable inside the panel')
  }
})

test('both visible controls are tappable at the app minimum',()=>{
  const head=card.slice(0,card.indexOf('id="family-member-more"'))
  assert.equal((head.match(/min-h-11/g)||[]).length,2)
})

test('closing the panel closes the card menu inside it, so it never reopens half open',()=>{
  assert.match(card,/onClick=\{\(\)=>\{if\(moreOpen\)setCardOptions\(false\);setMoreOpen/)
})
