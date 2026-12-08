import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ledgerAccountLabel } from '../src/admin/referralLabels.js'

// The الدعوات ledger printed a truncated Firebase UID in the الداعي / الحساب الجديد cells whenever a profile was not in
// the loaded sample, and printed any non-standard status as a raw English code.
test('a named or username profile is the label', () => {
  assert.equal(ledgerAccountLabel({ displayName: 'منى', username: 'mona' }, 'uid-1').name, 'منى')
  assert.equal(ledgerAccountLabel({ username: 'mona' }, 'uid-1').name, '@mona')
  assert.equal(ledgerAccountLabel({ displayName: 'منى', username: 'mona' }, 'uid-1').unknown, false)
})

test('a profile missing from the sample is a named state with a short tail, never the uid', () => {
  const label = ledgerAccountLabel(undefined, 'ABCDEFGHIJKLMNOP')
  assert.equal(label.name, 'حساب مش في العينة')
  assert.equal(label.unknown, true)
  assert.equal(label.sub, '…KLMNOP')
  assert.equal(label.name.includes('ABCDEF'), false)
})

test('a blank uid still reads as the named state', () => {
  const label = ledgerAccountLabel(null, '')
  assert.equal(label.name, 'حساب مش في العينة')
  assert.equal(label.sub, '')
})

test('the ledger renders the label helper and no raw status code', () => {
  const src = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
  assert.match(src, /accountCell\(r\.inviterUid\)/, 'the inviter cell uses the label')
  assert.match(src, /accountCell\(r\.inviteeUid\)/, 'the invitee cell uses the label')
  assert.equal(src.includes('String(uid).slice(0, 8)'), false, 'no truncated uid left in the ledger')
  // An unknown status stays a value, not a sentence: referralsStates.test.mjs already settled that, and this patch does
  // not reopen it.
  assert.match(src, /r\.status \? <span className="font-mono text-xs" dir="ltr">\{r\.status\}<\/span>/, 'the status cell is untouched')
})
