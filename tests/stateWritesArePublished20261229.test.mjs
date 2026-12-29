// A write that fails in silence is a dead guard.
//
// 29 Dec 2026 (main): `saveWatchState(next, revision)` was awaited and its result thrown away. When the write failed,
// `lastCheckMs` never moved, so the `too_soon` guard never fired again and the run answered 200 green - a heartbeat
// written on paper and absent in fact. The rule this test holds, for every state write in the hijri route: the result is
// published (a status and a code) or it throws. Never awaited and forgotten.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const api = readFileSync(new URL('../server/_hijriMonthsApi.js', import.meta.url), 'utf8')

test('the watch state write is published, and its failure is a 500 with a code', () => {
  assert.match(api, /const stateSaved = await saveWatchState\(next, watchState\.revision\)/, 'the result is kept')
  assert.match(api, /if \(!stateSaved\.ok\)[\s\S]{0,600}status\(500\)/, 'and a failed write is a server error')
  assert.match(api, /hijri_watch_state_unwritten/, 'with a code a person can search for')
  assert.match(api, /wrote, conflict/, 'the month result still travels: the month may have landed even when the state did not')
})

test('no state write in the route is awaited and forgotten', () => {
  const lines = api.split('\n')
  const forgotten = lines.filter((line) => /^\s*await (saveWatchState|saveMonthRows|writeDoc)\(/.test(line))
  assert.deepEqual(forgotten, [], 'every state write keeps its result')
})

test('the rule is written where the next writer will read it', () => {
  assert.match(api, /every `await` of a state write publishes its result or throws/, 'the rule is in the code, not in a chat')
})
