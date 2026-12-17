import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const desk = fs.readFileSync(new URL('../src/AdminDesk.jsx', import.meta.url), 'utf8')

// A zero under the «تحتاج رد» tab used to print «مفيش تذاكر مطابقة · جرّب فلتر تاني أو امسح كلمة البحث»
// with an empty search box: the reader was told to undo something they never did, and the filter that
// produced the zero was never named.
test('the empty ticket list names the filter that produced it', () => {
  assert.ok(!desk.includes('جرّب فلتر تاني أو امسح كلمة البحث'), 'the sentence that blames an empty search box is gone')
  assert.ok(desk.includes("adminText(lang,'مفيش تذاكر {filter} في المحمّل',{filter:adminText(lang,ticketFilterLabel(f))})"), 'the title names the active filter')
  assert.ok(desk.includes("adminText(lang,'الفلتر الحالي «{filter}».") && desk.includes('const filter=adminText(lang,ticketFilterLabel(f))'), 'the body names the active filter again')
  assert.ok(desk.includes('غيّر الفلتر تشوفها'), 'and says what changes it')
})

test('a search is only mentioned when there is a search', () => {
  assert.ok(desk.includes("const term=(q||'').trim()"), 'the copy branches on the search term')
  assert.ok(desk.includes('امسح كلمة البحث تشوف تذاكر'), 'the search wording is inside the branch that has a term')
  assert.ok(!desk.includes('body="جرّب فلتر تاني'), 'no unconditional suggestion to change a filter')
})

test('the detail pane does not ask for a conversation when the list is empty', () => {
  assert.ok(!desk.includes('>اختار محادثة من القائمة.</p>'), 'the pane no longer says it unconditionally')
  assert.ok(desk.includes("list.length?'اختار محادثة من القائمة.'"), 'it says it only when there is a list')
  assert.ok(desk.includes('مفيش تذاكر في الفلتر الحالي، فمفيش محادثة تتفتح.'), 'and otherwise says there is nothing to open')
})

test('the four ticket filters are declared once', () => {
  assert.ok(desk.includes('const TICKET_FILTERS='), 'filters live in one constant')
  assert.equal(desk.split("['open','تحتاج رد']").length - 1, 1, 'the tab row no longer carries its own copy of the labels')
})
