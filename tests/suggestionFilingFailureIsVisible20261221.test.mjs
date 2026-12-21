// A filed question that Firestore refuses must not disappear (owner, 21 Dec 2026).
//
// The assistant files the question itself as a queue row. That write used to end in `.catch(() => null)`, so a refusal
// was indistinguishable from success: the person got their answer, and the row the reviewer needed was gone with no
// log, no counter and no screen showing it. The answer stays the person's; the failure has to be nameable.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ai = readFileSync(new URL('../api/ai.js', import.meta.url), 'utf8')

test('the filing write is not wrapped in a silent catch', () => {
  const call = ai.slice(ai.indexOf('suggestions/${encodeURIComponent(filed.id)}') - 400, ai.indexOf('suggestions/${encodeURIComponent(filed.id)}') + 400)
  assert.doesNotMatch(call, /\.catch\(\(\) => null\)/, 'the filing write swallows its failure again')
  assert.match(call, /try\s*\{/, 'the filing write has no try around it')
  assert.match(call, /catch\s*\(/, 'the filing write has no catch that names the failure')
})

test('a refused filing is logged by name, with the row and the kind', () => {
  assert.match(ai, /suggestion filing failed:/, 'nothing names the failure in the server log')
  assert.match(ai, /reason: 'suggestion_write_failed'/, 'the usage log has no reason to count this by')
  assert.match(ai, /suggestionId: filed\.id/, 'the failure does not say which row was lost')
  assert.match(ai, /missingKind:/, 'the failure does not say what kind of gap it was')
})

test('the person still gets the answer when the filing fails', () => {
  // The filing sits inside the answer path, so the failure branch must not return or throw: the response below it
  // is the same one a successful filing produces.
  const after = ai.slice(ai.indexOf("reason: 'suggestion_write_failed'"))
  assert.doesNotMatch(after.slice(0, 600), /return res\.status\(5/, 'a failed filing turns into a server error')
})
