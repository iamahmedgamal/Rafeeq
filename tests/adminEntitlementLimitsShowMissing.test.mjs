import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {entitlementIssues} from '../src/utils/entitlements.js'

// A stored entitlement policy can be missing one of the eleven keys. The preview printed the label, a separator and
// nothing, and the confirmation the owner approves printed the label, a colon and nothing, which reads as zero or as
// a field still to be filled. A missing limit is neither: it renders no row at all, in both places, from one formatter,
// and a real zero still prints as 0.
const source=readFileSync(new URL('../src/admin/AdminLiveSettings.jsx',import.meta.url),'utf8')

test('one formatter decides that a missing limit is not text and not a zero',()=>{
  assert.match(source,/const shownLimit=v=>v===''\|\|v===null\|\|v===undefined\|\|!Number\.isFinite\(Number\(v\)\)\?null:String\(v\)/,'an empty string is not a zero, and a missing limit is not a placeholder word')
  assert.ok(!source.includes('غير محدد'),'the screen no longer prints a placeholder for a missing limit')
})

test('the preview drops the row for a missing limit instead of leaving the separator bare',()=>{
  assert.match(source,/Object\.keys\(fields\)\.filter\(key=>!HIDDEN_LIMIT_KEYS\.includes\(key\)&&shownLimit\(draft\[key\]\)!==null\)\.map\(key=><li key=\{key\}>\{at\(fields\[key\]\)\} · \{shownLimit\(draft\[key\]\)\}<\/li>\)/,'a missing limit renders no row')
  assert.ok(!source.includes('{at(fields[key])} · {draft[key]}'),'the bare value is gone from the preview')
})

test('the publish confirmation drops the row for a missing limit too',()=>{
  assert.match(source,/Object\.entries\(fields\)\.filter\(\(\[key\]\)=>!HIDDEN_LIMIT_KEYS\.includes\(key\)&&shownLimit\(review\?\.value\?\.\[key\]\)!==null\)\.map\(\(\[key,label\]\)=><span className="block" key=\{key\}>\{at\(label\)\}: \{shownLimit\(review\?\.value\?\.\[key\]\)\}<\/span>\)/,'a missing limit renders no row in the confirmation')
  assert.ok(!source.includes('{at(label)}: {review?.value?.[key]}'),'the bare value is gone from the confirmation')
})

test('a zero is still shown as zero, and a missing value is never read as one',()=>{
  const shownLimit=v=>v===''||v===null||v===undefined||!Number.isFinite(Number(v))?null:String(v)
  assert.equal(shownLimit(0),'0','0 is a real limit')
  assert.equal(shownLimit('0'),'0')
  assert.equal(shownLimit(12),'12')
  assert.equal(shownLimit(undefined),null)
  assert.equal(shownLimit(null),null,'null is not zero')
  assert.equal(shownLimit(''),null,'an empty string is not zero')
  assert.notEqual(shownLimit(0),null,'a real zero is never dropped')
})

test('the versions count line reads as a sentence',()=>{
  // The line a person reads is the count and nothing else; the batch size and the ordering ride on its tooltip.
  assert.match(source,/title=\{at\('15 في الدفعة[^']*'\)\}>\{at\('محمّل \{count\} إصدار\.',\{count:history\.length\}\)\}/)
  assert.ok(!source.includes('إصدار،15في الدفعة'),'the run-together batch size is gone')
  assert.ok(!/محمّل \{count\} إصدار، 15 في الدفعة/.test(source),'the batch size no longer sits in the visible sentence')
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
  assert.match(source,/والمسموح من \{min\} إلى \{max\}'/,'the allowed range is written in words, so an RTL paragraph cannot flip 1 to 3 into 3 to 1')
  assert.ok(!/والمسموح \{min\}–\{max\}/.test(source),'no dash between the two numbers')
  assert.ok(!/[0-9\u0660-\u0669]\s*[–—-]\s*[0-9\u0660-\u0669]/.test(source),'and no number-dash-number range anywhere in the file')
  assert.match(source,/disabled=\{busy\|\|version===null\|\|!previewCurrent\|\|limitIssues\.length>0\}/,'publish is disabled, not merely warned about')
})
