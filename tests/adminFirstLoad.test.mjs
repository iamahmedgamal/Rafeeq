import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = name => fs.readFileSync(new URL(`../src/admin/${name}`, import.meta.url), 'utf8')
const live = read('AdminLiveSettings.jsx')
const studio = read('AdminCardsStudio.jsx')
const staff = read('AdminStaff.jsx')
const catalog = read('AdminCatalogImport.jsx')

// A section that only reads its data when someone finds a button shows a first-time admin zeros and an empty list,
// and a zero that is really "not read yet" is the one thing a numbers screen must never print.
test('these sections read their data when they mount, not when a button is found', () => {
  assert.ok(live.includes('useEffect(()=>{refresh();return()=>{epoch.current++}},[kind])'), 'live settings refresh on mount')
  assert.ok(studio.includes('useEffect(()=>{refresh()},[])'), 'cards studio refresh on mount')
  assert.ok(staff.includes('useEffect(()=>{if(canSeeStaff)list(false)},[canSeeStaff])'), 'staff list loads on mount for the owner and the superadmin')
  assert.ok(catalog.includes('useEffect(()=>{mounted.current=true;'), 'catalog import loads on mount')
})

test('a count is never printed before its read has settled', () => {
  // The count sentence lives inside the ready branch; outside it the section shows its loading or error line only.
  const gate = "(historyState==='ready'||history.length>0)&&"
  assert.ok(live.includes(`${gate}<p className="text-xs" title={at('15 في الدفعة`), 'live settings count waits for the read, and survives a failed refresh that leaves rows standing')
  assert.ok(studio.includes(`${gate}<p className="text-xs" title={at('15 في الدفعة`), 'studio count waits for the read')
  assert.match(live, /title=\{at\('15 في الدفعة[^']*'\)\}>\{at\('محمّل \{count\} إصدار\.',\{count:history\.length\}\)\}/, 'the paging rules ride on the count line as a tooltip, the line itself says the count')
  assert.match(studio, /title=\{at\('15 في الدفعة[^']*'\)\}>\{at\('محمّل \{n\} إصدار\.',\{n:history\.length\}\)\}/, 'same on the studio screen')
  // The staff count used to hang off the ready branch, so an empty list opened with «محمّل 0 حساب» above the sentence
  // that says there is nothing here. It now rides on the rows themselves: no rows, no count.
  assert.ok(staff.includes("{rows.length>0&&<p className=\"mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"), 'staff count waits for the read')
  assert.ok(!staff.includes("(state==='ready'||rows.length>0)&&<p className=\"mt-2 text-xs\""), 'an empty staff list prints no zero count')
  assert.match(staff, /at\('محمّل \{n\} حساب',\{n:rows\.length\}\)/, 'and once the read lands it is one short count line, not a paragraph')
  assert.ok(!live.includes("</Button><p className=\"text-xs\">{at('محمّل"), 'the live count no longer renders straight after the button, before any read')
  assert.ok(!staff.includes('</Button><p className="mt-2 text-xs">القائمة المحمّلة'), 'the staff count no longer renders straight after the button, before any read')
})

test('an empty state says what it means and what changes it', () => {
  // «مفيش نسخ معروضة» read as failure and said nothing about what would fill it.
  assert.ok(!live.includes('مفيش نسخ معروضة'), 'the sentence that read as failure is gone')
  assert.ok(live.includes('مفيش إصدارات منشورة لسه'), 'live settings still says the true empty state')
  assert.ok(live.includes('أول حفظ أو نشر هيظهر هنا'), 'and names what fills it')
  assert.ok(studio.includes('أول حفظ هيظهر هنا'), 'studio names what fills its empty history')
  assert.ok(catalog.includes('أول استيراد هيظهر هنا'), 'catalog import names what fills its empty history')
  assert.ok(staff.includes('مفيش سجلات صلاحيات مضافة من الشاشة دي'), 'the staff list says its empty state instead of showing nothing')
  assert.ok(!staff.includes('مفيش مشرفين مسجلين لسه'), 'and no longer tells a signed-in admin that no admins exist')
})

test('one state gets one sentence, so the empty history is not said twice', () => {
  const emptyLines = live.split('historyState===\'ready\'&&!history.length').length - 1
  assert.equal(emptyLines, 1, 'live settings has exactly one empty-history line, not two')
})
