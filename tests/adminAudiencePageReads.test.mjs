// Firestore was at 60% of the free daily quota and the most expensive query we saw was the audience picker asking for
// 1001 users to show a 1000-row list: 8 openings a day = 8,008 reads before anyone typed anything. The page is now
// what the screen shows, and the total is one indexed count. A count that cannot be read must say so, never show 0.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const screen = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')

test('the audience page reads what the screen shows, not a thousand documents', () => {
  assert.match(screen, /const AUDIENCE_PAGE = 50/, 'the page size is a named constant')
  assert.doesNotMatch(screen, /1001|1000/, 'no thousand-row read is left in the audience loader')
  assert.match(screen, /limit\(AUDIENCE_PAGE\+1\)\)\)/, 'one extra row tells the screen whether another page exists')
  assert.match(screen, /setAudienceMore\(snapshot\.size>AUDIENCE_PAGE\)/, 'more is decided by the page size')
  assert.match(screen, /at\('\{page\} في الدفعة[^']*',\{page:AUDIENCE_PAGE\}\)/, 'the note under the list states the real page size')
})

test('the total is an indexed count, and a failed count says so instead of reading as zero', () => {
  assert.match(screen, /getCountFromServer\(query\(collection\(db,'users'\)\)\)/, 'the total comes from the aggregation')
  assert.match(screen, /setAudienceCountState\('error'\)/, 'a failed count has its own state')
  assert.match(screen, /العدد الكلي مش مقروء من الخادم دلوقتي — ده مش صفر، القراءة فشلت\./, 'the failed state is said out loud')
  assert.doesNotMatch(screen, /audienceCountState==='error'\?[^\n]*\b0\b/, 'the failed state never renders a zero')
})
