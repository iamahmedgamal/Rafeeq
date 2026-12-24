// Firestore bills every rule-triggered document read, including one that comes back missing. can('settings') and
// can('outbound') each look up ownerGrants and admins, so a rule that asks a permission before the clause a normal
// reader can satisfy turns one read into three - on the app's first paint, for every user, all day.
//
// The order is not an access decision: both clauses are ORed, so the same people can read either way. It is a quota
// decision, and this guard keeps the cheap clause first (independent review, 22 Dec 2026; the owner's Spark quota
// stopped the app once before).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')

const ruleLine = marker => {
  const line = rules.split('\n').find(l => l.includes(marker))
  assert.ok(line, 'the rule is still there: ' + marker)
  return line
}

test('a public settings read answers before the permission lookup', () => {
  const line = ruleLine("match /settings/{id}") && rules.slice(rules.indexOf('match /settings/{id}'))
  const read = line.split('\n').find(l => l.trimStart().startsWith('allow read:'))
  assert.ok(read, 'the settings read rule is still there')
  const publicAt = read.indexOf("id in ['app'")
  const staffAt = read.indexOf("can('settings')")
  assert.ok(publicAt > -1 && staffAt > -1, 'both clauses are present')
  assert.ok(publicAt < staffAt, 'the public clause must come before can(\'settings\')')
})

test('a message read answers for its reader before the permission lookup', () => {
  const section = rules.slice(rules.indexOf('match /messages/{id}'))
  const read = section.split('\n').find(l => l.trimStart().startsWith('allow read:'))
  assert.ok(read, 'the messages read rule is still there')
  const ownAt = read.indexOf("resource.data.to == 'all'")
  const staffAt = read.indexOf("can('outbound')")
  assert.ok(ownAt > -1 && staffAt > -1, 'both clauses are present')
  assert.ok(ownAt < staffAt, 'the reader\'s own clauses must come before can(\'outbound\')')
})

test('the payment routes are not staff-writable from the browser', () => {
  // settings/pro carries the routes the Pro screen sends a payer to. It sat outside the deny-list, so any account
  // with the settings permission could repoint a payment from the browser (independent review, 22 Dec 2026).
  const section = rules.slice(rules.indexOf('match /settings/{id}'))
  const write = section.split('\n').find(l => l.trimStart().startsWith('allow write:'))
  assert.ok(write, 'the settings write rule is still there')
  // 24 Dec 2026: an allowlist, so "protected" means absent from it.
  assert.ok(/allow write: if id in \[/.test(write), 'the settings write rule is an allowlist')
  assert.ok(!/'pro'/.test(write), 'settings/pro must be protected from staff writes')
  assert.ok(!/'pricing'/.test(write), 'and pricing stays protected')
})
