import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')

// Ruling (9 Dec): a household where every member is an adult opens on meds, and a new parent gets one sentence
// telling him to add the child, on the same screen, one tap from the form. The sentence goes once a child exists.
test('the add-a-child sentence is offered only while every member is an adult', () => {
  assert.ok(/members\.every\(m=>isAdultMem\(m\)\)&&<button[^>]*data-testid="family-add-child-line"/.test(src))
})
test('the sentence opens the add-member form rather than explaining itself', () => {
  const at = src.indexOf('family-add-child-line')
  const head = src.slice(at, at + 400)
  assert.ok(head.includes('onClick={()=>setShowAddMem(true)}'), head.slice(0, 200))
  assert.ok(head.includes('min-h-11'), 'the row must clear the 44px tap floor')
})
test('it reads as a sentence to a parent, not a system notice', () => {
  const at = src.indexOf('family-add-child-line')
  assert.ok(src.slice(at, at + 700).includes('عندك طفل؟'), 'the sentence must open with the question a parent recognises')
})
test('a household with a child opens on the child, not on the first member added', () => {
  assert.ok(src.includes("const kid=members.find(m=>!isAdultMem(m));return (kid||members[0])?.id"), 'the first selected member must be the child when there is one')
})
test('the opening tab is not flipped back on the first frame', () => {
  assert.ok(/if\(firstTabRun\)\{setFirstTabRun\(false\);return\}/.test(src))
})
