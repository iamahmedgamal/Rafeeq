import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('the ticket pane does not call the filter empty before the list read lands', () => {
  const src = read('src/AdminDesk.jsx')
  // the sentence only appears behind the ready state, and each unready state has its own words
  assert.match(src, /listState==='ready'\?'مفيش تذاكر في الفلتر الحالي/)
  assert.match(src, /listState==='loading'\?'التذاكر لسه بتتحمل/)
  assert.match(src, /التذاكر ما اتحمّلتش، فما فيش محادثة تتفتح/)
})

test('the list still wins when it has rows, whatever the read state says', () => {
  const src = read('src/AdminDesk.jsx')
  assert.match(src, /\{at\(list\.length\?'اختار محادثة من القائمة\.':listState===/)
})

test('a saved staff change says the list it cleared was cleared', () => {
  const src = read('src/admin/AdminStaff.jsx')
  assert.match(src, /setRows\(\[\]\)/)
  assert.match(src, /القائمة اتفرّغت بعد الحفظ/)
})
