// «تاريخ العضو»: the audit rows for one account, read-only, paged on targetUid + ts. The permission that made the log
// unreadable is a rules change; this is the panel that shows it in the member editor (owner's decision, 23 Dec 2026).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { memberAuditLine } from '../src/admin/memberAuditLine.js'

const source = fs.readFileSync(new URL('../src/admin/MemberAuditHistory.jsx', import.meta.url), 'utf8')
const admin = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const at = value => value

test('a row with no label shows its raw action id instead of disappearing', () => {
  assert.equal(memberAuditLine({ action: 'support_reply' }, at), 'رد دعم')
  // The 15 actions added in a12b764 have labels, so they read as words.
  assert.equal(memberAuditLine({ action: 'deletion_executing' }, at), 'تنفيذ حذف حساب')
  // The case that matters: an action the label table has never heard of is still a row on the screen.
  assert.equal(memberAuditLine({ action: 'something_new' }, at), 'something_new')
  assert.equal(memberAuditLine({}, at), 'من غير إجراء مسجّل')
})

test('the panel reads the account history by targetUid, newest first, in pages', () => {
  assert.match(source, /where\('targetUid','==',uid\)/)
  assert.match(source, /orderBy\('ts','desc'\)/)
  assert.match(source, /limit\(MEMBER_AUDIT_PAGE\+1\)/)
  assert.match(source, /startAfter\(cursor\)/)
  assert.match(source, /getDocsFromServer/)
})

test('the panel is read-only: no write reaches the audit log from here', () => {
  for (const writer of ['setDoc', 'updateDoc', 'deleteDoc', 'addDoc', 'runTransaction', 'writeBatch']) {
    assert.ok(!source.includes(writer), 'the history panel must not call ' + writer)
  }
  assert.match(source, /ل\s*لقراءة بس/)
})

test('the member editor renders it for the open account', () => {
  assert.match(admin, /const MemberAuditHistory=lazy\(\(\)=>import\('\.\/admin\/MemberAuditHistory'\)\)/)
  assert.match(admin, /<MemberAuditHistory uid=\{user360\.u\.uid\}/)
})

test('empty, refused and failed are three different answers', () => {
  // A screen that says «nothing recorded» when the rules refused the read tells the reader the account has no history.
  assert.match(source, /code==='permission-denied'/)
  assert.match(source, /setState\('denied'\)/)
  assert.match(source, /setState\('error'\)/)
  assert.match(source, /مش مسموح لك تقرا سجل العمليات/)
  assert.match(source, /setCode\(code\|\|''\)/)
  assert.match(source, /state==='ready'&&!rows\.length/)
})
