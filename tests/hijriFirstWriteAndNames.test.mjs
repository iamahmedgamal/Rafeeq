// Two things the owner hit on «التقويم الهجري»: the very first month could never be saved (the store answers
// revision=null before anyone has written, and the screen read that null as «unread»), and the saved list showed
// «7/1448» instead of «رجب 1448» with no way to open the statement it came from.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { REVISION_UNREAD, START_INVALID, saveBlockedReason } from '../src/admin/hijriSaveGate.js'

test('a store that was never written allows the first save, a read that failed does not', () => {
  assert.equal(saveBlockedReason(null, '2026-12-02', true), '', 'first write: the null revision is the correct base')
  assert.equal(saveBlockedReason(null, '2026-12-02'), REVISION_UNREAD, 'an unread revision still blocks')
  assert.equal(saveBlockedReason(null, '2026-12-02', false), REVISION_UNREAD)
  assert.equal(saveBlockedReason(null, '', true), START_INVALID, 'the date is still required')
  assert.equal(saveBlockedReason('rev-7', '2026-12-02', true), '')
})

test('the screen asks the server which case it is in, and keeps the revision the server wrote', () => {
  const screen = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')
  assert.match(screen, /setFirstWrite\(head\.ok && head\.firstWrite === true\)/, 'first write comes from the server answer')
  // 2026-12-10 (r9): the year is a field now, so the gate is handed it too and refuses anything that is not four
  // digits. The guarantee kept: the gate is told this is a first write.
  assert.match(screen, /saveBlockedReason\(revision, startIso, firstWrite, form\.hy\)/, 'the gate is told about it')
  assert.match(screen, /!revision && !firstWrite && <p/, 'the amber «unread» line is not shown for a first write')
  assert.match(screen, /if \(result\.revision\) setRevision\(result\.revision\)/, 'a save hands back the revision it wrote')
})

test('the server says «not written yet» out loud, and answers the revision after a write', () => {
  const api = readFileSync(new URL('../server/_hijriMonthsApi.js', import.meta.url), 'utf8')
  assert.match(api, /firstWrite: !months\.revision/, 'the revision action tells the two nulls apart')
  assert.match(api, /rows: saved\.rows, revision: saved\.revision \|\| null/, 'a save answers the revision it wrote')
  const store = readFileSync(new URL('../server/_hijriMonthsStore.js', import.meta.url), 'utf8')
  assert.match(store, /body\?\.writeResults\?\.\[0\]\?\.updateTime \|\| null/, 'the commit updateTime is read back')
  assert.match(store, /revision: written\.revision \|\| null/, 'and returned with the saved rows')
})

test('the saved list reads a month by name, and links the statement it came from', () => {
  const screen = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')
  assert.match(screen, /const monthName = row\.monthName \|\| HIJRI_MONTHS_AR\[Number\(row\.hm\) - 1\] \|\| ''/, 'the app table names the month')
  assert.match(screen, /monthName \? `\$\{at\(monthName\)\} \$\{row\.hy\}`/, 'the row reads «رجب 1448»')
  // 19 Dec 2026: the link grew a 44px touch target and an accessible name carrying the month. Same guarantee: linked.
  assert.match(screen, /href=\{row\.source\} target="_blank" rel="noreferrer" aria-label=\{at\('بيان \{month\} \{year\}'/, 'the statement link is shown')
})
