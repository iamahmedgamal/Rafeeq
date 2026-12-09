// The ticket thread is a conversation, and a conversation grows with every reply.
//
// The listener on one ticket's thread had no order and no cap: it streamed every reply the ticket
// ever had, for as long as the ticket was open on screen. A support conversation that runs for
// months is exactly the one a person keeps reopening, so the biggest thread was also the most read.
//
// It is capped now at the newest page, ordered by `ts` descending so the cap keeps the newest
// replies, and turned back into the order a conversation is read in before the screen gets it. The
// ticket's own words are still the first line of the thread: the cap never hides how it started.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

// The line that subscribes to one ticket's thread.
function threadLine () {
  const app = read('../src/App.jsx')
  const at = app.indexOf("collection(db,'tickets',sel,'thread')")
  assert.notEqual(at, -1, 'the thread listener is still the code this test reads')
  return app.slice(at, app.indexOf('\n', at))
}

test('the thread listener reads the newest page, in the order the cap needs', () => {
  const line = threadLine()
  assert.match(line, /orderBy\('ts','desc'\)/, 'newest first, so a cap keeps the newest replies')
  assert.match(line, /limit\(MESSAGES_PAGE\)/, 'capped at the page the message lists use')
  assert.doesNotMatch(line, /limit\(\s*\d+\s*\)/, 'the cap is the shared constant, not a number of its own')
  assert.match(line, /\.reverse\(\)/, 'and turned back into the order a conversation is read in')
})

test('the cap is the page size the rest of the app reads by', () => {
  const app = read('../src/App.jsx')
  assert.match(app, /export const MESSAGES_PAGE = \d+/, 'MESSAGES_PAGE is the one page size')
  assert.match(app, /limit\(MESSAGES_PAGE\)/, 'and the thread takes it from there')
})

test('the screen says the thread is a window when it is one', () => {
  const app = read('../src/App.jsx')
  const support = app.slice(app.indexOf('function Support('), app.indexOf("listState==='signed-out'"))
  assert.match(support, /thread\.length>=MESSAGES_PAGE/, 'the line appears only once the page is full')
  assert.match(support, /بينعرض آخر \{MESSAGES_PAGE\} رد/, 'and counts the same page the query asks for')
  assert.doesNotMatch(support, /بينعرض آخر \d+/, 'no number of its own that can drift from the query')
})

test('the ticket itself still opens the thread, whatever the cap', () => {
  const app = read('../src/App.jsx')
  const support = app.slice(app.indexOf('function Support('), app.indexOf("listState==='signed-out'"))
  assert.match(support, /\{by:'user',text:cur\.text,ts:cur\.ts\}/, 'the person\'s own words are still the first line')
})
