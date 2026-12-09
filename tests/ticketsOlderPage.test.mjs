// Getting back to the tickets the window left out.
//
// The live listener holds the newest page of tickets. The line under the list says so, and a
// person with more than that has no way to reach the rest unless the screen offers one: this is the
// page read behind that offer. It reads one page at a time from the oldest ticket on screen, keeps
// what it read beside the live page instead of replacing it, and stops offering more when a page
// comes back short.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mergeTicketPages, olderPageExhausted } from '../src/utils/ticketPages.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const secs = (value) => (typeof value === 'number' ? value : 0)

const ticket = (id, ts, updatedAt = ts) => ({ id, ts, updatedAt })

test('an older page is added to the live one, newest first, once per ticket', () => {
  const live = [ticket('c', 300), ticket('b', 200)]
  const older = [ticket('a', 100), ticket('b', 200)]
  const rows = mergeTicketPages(live, older, secs)
  assert.deepEqual(rows.map(r => r.id), ['c', 'b', 'a'], 'one row per ticket, newest first')
  assert.equal(rows.length, 3, 'a ticket held by both pages is not listed twice')
})

test('the live copy of a ticket wins over the older copy', () => {
  const live = [{ id: 'a', ts: 100, updatedAt: 900, unreadUser: true }]
  const older = [{ id: 'a', ts: 100, updatedAt: 100, unreadUser: false }]
  const [row] = mergeTicketPages(live, older, secs)
  assert.equal(row.unreadUser, true, 'the row the listener is maintaining is the one shown')
  assert.equal(row.updatedAt, 900)
})

test('a short page is the end of the history', () => {
  assert.equal(olderPageExhausted(10, 10), false, 'a full page may have one more behind it')
  assert.equal(olderPageExhausted(9, 10), true, 'a short page is the last one')
  assert.equal(olderPageExhausted(0, 10), true, 'an empty page ends it too')
})

test('the screen offers the button, and the read behind it is one capped page of the same query', () => {
  const app = read('../src/App.jsx')
  const at = app.indexOf('loadOlder:async()=>{')
  assert.notEqual(at, -1, 'the older-page read is where this test expects it')
  const body = app.slice(at, app.indexOf('finally{state.busy=false', at))
  assert.match(body, /where\('uid','==',u\.uid\)/, 'the same owner as the live query')
  assert.match(body, /where\('ts','<',before\)/, 'it continues from the oldest ticket on screen, not from the top')
  assert.match(body, /orderBy\('ts','desc'\)/, 'in the order the list is kept in')
  assert.match(body, /limit\(MESSAGES_PAGE\)/, 'one page, the same size as the live one')
  assert.doesNotMatch(body, /limit\(\s*\d+\s*\)/, 'no page size of its own')

  const screen = app.slice(app.indexOf('function Support('), app.indexOf('listState===\'signed-out\''))
  assert.match(screen, /hasOlder&&<button/, 'the button appears only while there is more to read')
  assert.match(screen, /اعرض التذاكر الأقدم/, 'and says what it does')
})

test('a new listener starts with no older pages from the last account', () => {
  const app = read('../src/App.jsx')
  const at = app.indexOf("if(liveKey.current!==key){")
  assert.notEqual(at, -1)
  const body = app.slice(at, app.indexOf('\n', at))
  assert.match(body, /liveRows\.current=\[\]/, 'the last page is dropped')
  assert.match(body, /olderRef\.current=\{rows:\[\],done:false,busy:false,error:''\}/, 'and so are the older pages')
})
