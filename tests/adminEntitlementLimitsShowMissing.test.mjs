import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {entitlementIssues} from '../src/utils/entitlements.js'

// A stored entitlement policy can be missing one of the eleven keys. The preview printed the label, a separator and
// nothing, and the confirmation the owner approves printed the label, a colon and nothing, which reads as zero or as
// a field still to be filled. The screen now names that state, and it does it in both places from one formatter.
const source=readFileSync(new URL('../src/admin/AdminLiveSettings.jsx',import.meta.url),'utf8')

test('one formatter decides what a missing limit reads as',()=>{
  assert.match(source,/const shownLimit=v=>v===''\|\|v===null\|\|v===undefined\|\|!Number\.isFinite\(Number\(v\)\)\?'غير محدد':String\(v\)/,'an empty string is not a zero')
})

test('the preview names a missing limit instead of leaving the separator bare',()=>{
  assert.match(source,/<li key=\{key\}>\{fields\[key\]\} · \{shownLimit\(draft\[key\]\)\}<\/li>/)
  assert.ok(!source.includes('{fields[key]} · {draft[key]}'),'the bare value is gone from the preview')
})

test('the publish confirmation names a missing limit too',()=>{
  assert.match(source,/\{label\}: \{shownLimit\(review\?\.value\?\.\[key\]\)\}/)
  assert.ok(!source.includes('{label}: {review?.value?.[key]}'),'the bare value is gone from the confirmation')
})

test('a zero is still shown as zero, not as missing',()=>{
  const shownLimit=v=>v===''||v===null||v===undefined||!Number.isFinite(Number(v))?'غير محدد':String(v)
  assert.equal(shownLimit(0),'0','0 is a real limit')
  assert.equal(shownLimit('0'),'0')
  assert.equal(shownLimit(12),'12')
  assert.equal(shownLimit(undefined),'غير محدد')
  assert.equal(shownLimit(null),'غير محدد','null is not zero')
  assert.equal(shownLimit(''),'غير محدد','an empty string is not zero')
})

test('the versions count line reads as a sentence',()=>{
  assert.match(source,/محمّل \{history\.length\} إصدار، 15 في الدفعة\./)
  assert.ok(!source.includes('إصدار،15في الدفعة'),'the run-together batch size is gone')
})
test('a limit the server would clamp away is reported before publishing',()=>{
  assert.equal(entitlementIssues({}).length,14,'every missing limit is reported, never assumed')
  const zero=entitlementIssues({freeChildren:0})
  assert.ok(zero.some(i=>i.key==='freeChildren'&&i.reason==='out_of_range'),'clearing a field to 0 is out of range, not a chosen limit')
  assert.ok(entitlementIssues({proMembers:50}).some(i=>i.key==='proMembers'&&i.reason==='out_of_range'))
  const valid={freeChildren:2,proMembers:8,freeDocuments:2,proDocuments:20,documentMiB:5,vaultMiB:100,freeReminders:3,proReminders:20,reminderGraceDays:7,renewalGraceHours:48,proNoticeLeadDays:7,proNoticeFinalDays:1,proNoticeAtExpiry:1,proNoticeFollowUpDays:7}
  assert.deepEqual(entitlementIssues(valid),[],'a full valid policy reports nothing')
})

test('the screen blocks publishing while a limit is out of range, and names it',()=>{
  assert.match(source,/const limitIssues=kind==='entitlements'\?entitlementIssues\(draft\):\[\]/)
  assert.match(source,/حد خارج المسموح/,'the line says how many limits are wrong')
  assert.match(source,/والمسموح من \$\{min\} إلى \$\{max\}/,'the allowed range is written in words, so an RTL paragraph cannot flip 1 to 3 into 3 to 1')
  assert.ok(!/والمسموح \$\{min\}–\$\{max\}/.test(source),'no dash between the two numbers')
  assert.ok(!/[0-9\u0660-\u0669]\s*[–—-]\s*[0-9\u0660-\u0669]/.test(source),'and no number-dash-number range anywhere in the file')
  assert.match(source,/disabled=\{busy\|\|version===null\|\|!previewCurrent\|\|limitIssues\.length>0\}/,'publish is disabled, not merely warned about')
})
