// The line that says the ticket list is a window.
//
// The list is capped at the newest page of tickets, ordered by `ts`. A cap the person cannot see is
// a list that quietly claims to be their whole history: someone past the page has no way to know
// there is more. The note is shown while there is an older page still unread — not merely while the
// list is full, because once the older pages are loaded the sentence «الأقدم مش ظاهر» stops being
// true. It takes its number from the same constant the query does, so the sentence cannot drift.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

// The Support screen's ticket list: from the rows to the list states below them.
function supportList () {
  const app = read('../src/App.jsx')
  const at = app.indexOf('{tickets.map(x=><button key={x.id}')
  assert.notEqual(at, -1, 'the Support screen still renders the ticket rows this test reads')
  const end = app.indexOf("listState==='signed-out'", at)
  assert.notEqual(end, -1, 'the list states still follow the rows')
  return app.slice(at, end)
}

test('the list says it is a window, and only while there is more behind it', () => {
  const list = supportList()
  assert.match(list, /capped&&hasOlder&&<p role="status"/, 'the note appears only while an older page is still unread')
  assert.match(list, /بينعرض آخر \{MESSAGES_PAGE\} تذاكر/, 'the sentence counts the same page the query asks for')
  assert.doesNotMatch(list, /بينعرض آخر \d+/, 'no number of its own that can drift from the query')
  assert.doesNotMatch(list, /tickets\.length>=\w+PAGE/,
    'a full list is not the same thing as a capped one: once the older pages are loaded the note has to go')
})

test('the note is the same constant the tickets query is capped at', () => {
  const app = read('../src/App.jsx')
  assert.match(app, /limit\(MESSAGES_PAGE\)/, 'the query is capped at MESSAGES_PAGE')
  assert.match(app, /export const MESSAGES_PAGE = \d+/, 'and the screen takes that constant rather than copying a number')
})
