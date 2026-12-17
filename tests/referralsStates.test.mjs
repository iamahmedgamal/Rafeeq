// The referrals screen printed «—» for every number whose list had not been read: four stat tiles, the loaded
// count, and six table cells. A dash in a value slot says nothing about which state it is, and «محمّل 0 سجل» read
// as an empty ledger when the ledger had not been read at all. Each one now names its state, and a partial points
// total says it is partial instead of showing a dash above the note that explains it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
const referrals = source.slice(source.indexOf('export function AdminReferrals'), source.indexOf('const EMPTY_RELEASE'))

test('the referrals stats name their state instead of printing a dash', () => {
  for (const label of ['دعوات ناجحة في السجل المحمّل', 'داعين في السجل المحمّل', 'نقاط دعوات مثبتة بالسجل']) {
    const tile = referrals.split('\n').find(row => row.includes(`label={at('${label}')}`))
    assert.ok(tile, `${label} is on the screen`)
    assert.match(tile, /ledger===null\?\(ledgerState==='loading'\?at\('جاري'\):at\('مش متاح'\)\)/, `${label} says جاري or مش متاح before the ledger is read`)
    assert.doesNotMatch(tile, /value=\{fmtNum\((total|metrics\.points)\)\}/, `${label} does not print a count from a list nobody fetched`)
    assert.doesNotMatch(tile, /\?\s*null\s*:/, `${label} does not fall back to a null that renders as a dash`)
  }
  const codes = referrals.split('\n').find(row => row.includes('أعضاء ليهم كود في عينة الملفات'))
  assert.match(codes, /d\.profilesLoaded\?fmtNum\(withCode,lang\)/, 'the codes tile counts only a loaded sample')
  assert.match(codes, /عينة ملفات المجتمع ما اتقرتش، فمفيش عدد/, 'and says why when it has no count')
})

test('a partially known points total says it is partial, not a dash above the explanation', () => {
  const tile = referrals.split('\n').find(row => row.includes("label={at('نقاط دعوات مثبتة بالسجل')}"))
  assert.match(tile, /metrics\.missingBonuses\?at\('مثبت جزئيًا'\)/, 'the value is the state')
  const cell = referrals.split('\n').find(row => row.includes("key: 'referralPoints'"))
  assert.match(cell, /r\.referralPoints === null \? \(r\.missingBonuses \? at\('مثبت جزئيًا'\) : at\('مش متاح'\)\)/, 'the table cell names the same two states')
})

test('the loaded count waits for the read instead of claiming zero', () => {
  assert.ok(!referrals.includes('محمّل {ledger?.length||0}'), 'no zero for an unread ledger')
  // The unread state is still named, but once: the read-state line under the scope picker, not a second paragraph
  // explaining paging. The count appears only after the read has landed.
  assert.match(referrals, /ledger === null && <p role=\{ledgerState==='loading'\?'status':'alert'\}/, 'an unread ledger still names its state')
  assert.match(referrals, /\(ledger!==null\|\|ledgerMore\)&&<div/, 'the log line renders only when there is a log to speak about')
  assert.match(referrals, /at\('سجل الدعوات المحمّل:'\)\} \{ledger===null\?at\('لسه'\):at\('\{n\} سجل',\{n:fmtNum\(ledger\.length,lang\)\}\)\}/, 'a read ledger counts what it holds, and an unread one shows a dash')
  assert.ok(!/محمّل \{fmtNum\(ledger\.length\)\} سجل دعوة/.test(referrals), 'the unlabelled page-level count is gone')
  assert.ok(!/في الدفعة\. `\}>محمّل/.test(referrals), 'the paging sentence moved out of the visible line')
})

test('no cell in the referral tables renders a bare dash', () => {
  const table = referrals.slice(referrals.indexOf('جدول أكواد الدعوة'), referrals.indexOf('سجل الدعوات التفصيلي'))
  assert.ok(!table.includes("|| '—'"), 'the code cell does not fall back to a dash')
  assert.match(table, /r\.code === '—' \? <span className="text-xs text-slate-500">{at\('مفيش كود'\)}<\/span>/, 'a member with no code says so')
  assert.match(table, /r\.count === null \? <span className="text-xs text-slate-500">{at\('مش متاح'\)}<\/span>/, 'an unread count says it is unavailable')
  assert.match(table, /d\.profilesLoaded \? at\('مفيش عداد مسجل'\) : at\('مش متاح'\)/, 'the profile counter separates absent from unread')
  assert.match(referrals, /arDateTime\(toDate\(r\.ts\),\{time:false,lang\}\) \|\| at\('مفيش تاريخ مسجل'\)/, 'an undated referral says it has no date')
})

test('no raw field identifier or handle syntax is left in the copy', () => {
  assert.ok(!referrals.includes('foot="registered، مش عداد الملف القديم"'), 'the status literal is not in a sentence')
  assert.match(referrals, /المسجّل في السجل، مش عداد الملف القديم/, 'the foot says it in Arabic')
  assert.ok(!referrals.includes('بحالة registered'), 'no status literal in the chart subtitle')
  assert.match(referrals, /للدعوات المسجّلة في السجل المحمّل بس/, 'the chart says which referrals it counts, in Arabic')
  assert.ok(!referrals.includes('@username'), 'no handle syntax in the search hint')
  assert.match(referrals, /أو الاسم أو اسم المستخدم/, 'the hint says اسم المستخدم')
  assert.match(referrals, /r\.status \? <span className="font-mono text-xs" dir="ltr">\{r\.status\}<\/span>/, 'an unknown status is shown as a value, not as a word in a sentence')
  assert.match(referrals, /مفيش حالة مسجلة/, 'a row with no status says so')
})
