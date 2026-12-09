// The month form was itself the source of the wrong-month save. «الشهر (1 لـ 12)» took a bare number, so whoever
// typed 8 for Sha'ban saved Rajab under the number 8 and only saw which month that was once the list named it; the
// year was guessed from the last saved row, so a month typed for another year saved silently under the wrong one.
// The form now takes the month by its Arabic name, the year in a field of its own, the first day from a date
// picker, and says the whole sentence before the click. The staff tab, the only tab rendered without a page
// header, gets one too.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { REVISION_UNREAD, YEAR_INVALID, saveBlockedReason } from '../src/admin/hijriSaveGate.js'
import { arDate, dmyToIso, isoToDmy } from '../src/utils/dateFormat.js'

test('a year that is not four digits blocks the save', () => {
  assert.equal(saveBlockedReason('rev-1', '2027-02-08', false, '1448'), '')
  assert.equal(saveBlockedReason('rev-1', '2027-02-08', false, '14'), YEAR_INVALID)
  assert.equal(saveBlockedReason('rev-1', '2027-02-08', false, ''), YEAR_INVALID)
  assert.equal(saveBlockedReason('rev-1', '2027-02-08', false), '', 'a caller that does not pass a year is unchanged')
  assert.equal(saveBlockedReason(null, '2027-02-08', false, '14'), REVISION_UNREAD, 'the unread revision still speaks first')
})

test('the form takes the month by name, the year out loud, and the first day from a date picker', () => {
  const screen = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')
  assert.match(screen, /HIJRI_MONTHS_AR\.map\(\(name, index\) => <option key=\{name\} value=\{String\(index \+ 1\)\}>\{name\}<\/option>\)/, 'the month is picked by its Arabic name')
  assert.doesNotMatch(screen, /الشهر \(1 لـ 12\)/, 'the bare number field is gone')
  assert.match(screen, /السنة الهجرية<input className=\{inputCls\} inputMode="numeric" placeholder="1448"/, 'the year is a field of its own, not guessed')
  assert.match(screen, /أول يوم<input type="date" className=\{inputCls\} value=\{dmyToIso\(form\.start\)\}/, 'the first day is a real date picker')
  assert.match(screen, /saveBlockedReason\(revision, startIso, firstWrite, form\.hy\)/, 'the gate is told the year')
})

test('the form says the whole sentence before the click', () => {
  const screen = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')
  assert.match(screen, /هتحفظ \$\{formMonthName\} \$\{form\.hy\}، أول يومه \$\{arDate\(startIso\)\}\./, 'month, year and first day in words')
  assert.match(screen, /<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">\{preview\}<\/p>/, 'the sentence is what the form shows')
  assert.equal(arDate(dmyToIso(isoToDmy('2027-02-08'))), '8 فبراير 2027', 'the words are the day the picker holds')
})

test('the staff tab carries a page title like every other tab', () => {
  const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
  assert.match(admin, /tab==='staff'&&top&&<div className="space-y-4">\s*<PageHeader title="المشرفون والصلاحيات"/, 'the one tab rendered bare now has its title and subtitle')
})
