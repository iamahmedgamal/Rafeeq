// The line that says the ticket list is a window.
//
// The list is capped at POPUP_PAGE newest tickets, ordered by `ts`. A cap the person cannot see is
// a list that quietly claims to be their whole history: someone with twelve tickets has no way to
// know two are missing. The note is shown only when the cap is actually reached, and it takes its
// number from the same constant the query does, so the sentence cannot drift from the query.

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

test('the list says it is capped, and only when the cap is reached', () => {
  const list = supportList()
  assert.match(list, /tickets\.length>=POPUP_PAGE/, 'the note appears only once the list is full')
  assert.match(list, /بينعرض آخر \{POPUP_PAGE\} تذاكر/, 'the sentence counts the same page the query asks for')
  assert.doesNotMatch(list, /بينعرض آخر \d+/, 'no number of its own that can drift from the query')
})

test('the note is the same constant the tickets query is capped at', () => {
  const app = read('../src/App.jsx')
  assert.match(app, /limit\(POPUP_PAGE\)/, 'the query is capped at POPUP_PAGE')
  assert.match(app, /import \{[^}]*POPUP_PAGE[^}]*\} from '\.\/utils\/inboxAnnouncements'/,
    'and the screen takes that constant from the module rather than copying it')
})
