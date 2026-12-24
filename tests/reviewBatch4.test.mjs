// Two P1 findings from the 25 Dec review, plus the rule that keeps a committed fixture from going stale.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { manualRowBlocked } from '../server/_hijriMonthsStore.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('at the row cap a month that already exists can still be corrected, a new month cannot be added', () => {
  const rows = [
    { hy: 1447, hm: 6, start: '2026-11-21' },
    { hy: 1447, hm: 7, start: '2026-12-21' }
  ]
  // The cap is about the set growing. Replacing the row for a month that is already there keeps the count the same,
  // so refusing it left a wrong month uncorrectable exactly when the document was full.
  assert.equal(manualRowBlocked(rows, { hy: 1447, hm: 7, start: '2026-12-20' }, 2), false)
  assert.equal(manualRowBlocked(rows, { hy: 1448, hm: 1, start: '2027-01-20' }, 2), true)
  assert.equal(manualRowBlocked(rows, { hy: 1448, hm: 1, start: '2027-01-20' }, 3), false)
  assert.equal(manualRowBlocked([], { hy: 1447, hm: 6 }, 0), true)
  assert.equal(manualRowBlocked(null, { hy: 1447, hm: 6 }, 5), false)
})

test('the watcher state is written against the revision its caller read', () => {
  const source = read('server/_hijriMonthsStore.js')
  const body = source.slice(source.indexOf('export async function saveWatchState'), source.indexOf('export function manualRowBlocked'))
  assert.match(body, /saveWatchState\(state, revision\)/, 'the revision is the caller\'s')
  assert.doesNotMatch(body, /readDoc\(fs, WATCH_DOC\)/, 'the write does not read a revision of its own and ignore the caller')
  assert.match(body, /conflict/, 'a lost write is reported as a conflict, like saveMonthRows')
  assert.match(source, /return \{ available: true, state: value \|\| \{\}, revision \}/, 'the read hands the revision back')
  // Both callers pass the revision they read.
  const api = read('server/_hijriMonthsApi.js')
  assert.match(api, /saveWatchState\(next, watchState\.revision\)/)
  assert.match(api, /saveWatchState\(\{ \.\.\.watch\.state, enabled[\s\S]*?\}, watch\.revision\)/)
})
