import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { usersScope, scopeFoot } from '../src/admin/usersScope.js'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

// The overview prints figures counted in the browser. With a 50-row page and a 426-record collection, the card said
// «عدّ من سجلات المسجلين من الإطلاق مباشرة» under the number 50, and the only warning it had compared the page to
// 1,000 rows, which a 50-row page can never reach. The scope is what keeps a sample from reading as a total.
test('a 50-row page of 426 is named as a partial scope, never as the collection', () => {
  const scope = usersScope(50, 426)
  assert.equal(scope.complete, false)
  assert.equal(scope.have, 50)
  assert.equal(scope.all, 426)
  assert.match(scope.label, /50/)
  assert.match(scope.label, /426/)
  const foot = scopeFoot(scope, 'عدّ من كل السجلات المسجلة من الإطلاق')
  assert.notEqual(foot, 'عدّ من كل السجلات المسجلة من الإطلاق', 'a partial page must not print the whole-set sentence')
  assert.match(foot, /50/)
  assert.match(foot, /426/)
})

test('a page that holds every record is the collection, and says so', () => {
  const scope = usersScope(426, 426)
  assert.equal(scope.complete, true)
  assert.equal(scope.label, 'كل 426 سجل')
  assert.equal(scopeFoot(scope, 'عدّ من كل السجلات المسجلة من الإطلاق'), 'عدّ من كل السجلات المسجلة من الإطلاق')
})

test('an unread total is named as unknown, not as zero', () => {
  const scope = usersScope(50, null)
  assert.equal(scope.complete, false)
  assert.equal(scope.all, null)
  assert.match(scope.label, /الإجمالي مش متاح/)
  assert.ok(!/من أصل 0(\s|$)/.test(scope.label), 'an unread total must not print as «من أصل 0»')
})

test('the overview counts the page through the scope helper and keeps no 1,000-row cap', () => {
  const overview = read('src/admin/AdminOverview.jsx')
  assert.match(overview, /usersScope\(users\.length, d\.st\?\.usersTotal\)/)
  assert.ok(!/usersCapped/.test(overview), 'the unreachable 1,000-row cap must be gone')
  // The AI card takes its number from the read that produced it, so its label carries no record count at all: a page
  // size printed in the title disagreed with the total whenever the two came from different reads.
  assert.ok(!/آخر 100 سجل/.test(overview), 'the AI card must not claim a record count it did not read')
  // 12 Dec 2026: the card stopped naming a sample at all - it reads the seven-day server summary - so the label now
  // names that window. The property this line protects is unchanged: the AI card carries no record count, and no page
  // size borrowed from another read.
  assert.match(overview, /المساعد الذكي · آخر 7 أيام/)
  assert.ok(!/المساعد الذكي \(آخر \$\{PAGE_SIZE\}/.test(overview), 'no page-size constant in a label for another read')
  // Every control that was under 44px on a phone: the tools menu, the four section toggles, the queue action and the
  // two release links.
  const summaries = overview.match(/<summary className="[^"]*"/g) || []
  assert.ok(summaries.length >= 5, 'expected the overview toggles')
  for (const tag of summaries) assert.match(tag, /min-h-11/, 'a summary under 44 on mobile: ' + tag)
})

test('user 360 names unknown facts instead of inventing them', () => {
  const admin = read('src/Admin.jsx')
  // No profile: the invite source, the platform and the points were reported as «مباشر», «web» and 0.
  assert.match(admin, /at\('مدعو من: \{by\}',\{by:user360\.cp\?\(user360\.cp\.referredBy\|\|at\('مباشر'\)\):at\('مش معروف'\)\}\)/)
  assert.match(admin, /\{user360\.u\.platform\|\|at\('نظام مش مسجّل'\)\} · IP/)
  assert.match(admin, /value=\{user360\.cp\?\(u360Edit\.points\?\?0\):''\}/)
  assert.ok(!/user360\.cp\?\.displayName\|\|user360\.u\.name\|\|'زائر'/.test(admin), 'a missing name is not a guest')
  // An empty sample and a failed sample are different news, and each section says which one it is.
  assert.match(admin, /مفيش طلبات دفع للحساب ده في العينة المحمّلة/)
  assert.match(admin, /مفيش تذاكر للحساب ده في العينة المحمّلة/)
  // The read and its failures report where the click happened, not in the page banner above the fold.
  assert.match(admin, /const \[u360Notice,setU360Notice\]=useState\(''\)/)
  assert.match(admin, /const \[u360Busy,setU360Busy\]=useState\(false\)/)
  assert.match(admin, /role="alert" className="fixed inset-x-3 top-3 z-\[60\]/)
  assert.match(admin, /setU360Notice\(at\('الحساب مش موجود في القراءة الحالية/)
  assert.ok(!/setMsg\('الحساب مش موجود في القراءة الحالية/.test(admin), 'the open failure must not land in the page banner')
})

test('the user 360 panel controls are 44 tall on a phone', () => {
  const admin = read('src/Admin.jsx')
  assert.match(admin, /className="min-h-11 shrink-0 whitespace-nowrap rounded-lg bg-slate-100/, 'the close button')
  assert.match(admin, /min-h-11 sm:min-h-9 rounded-lg px-2 py-1 text-xs font-bold/, 'the Pro day chips')
  assert.match(admin, /min-h-11 sm:min-h-9 rounded-full px-2\.5 py-1 text-xs font-bold/, 'the badge chips')
  assert.match(admin, /className="w-16 rounded-lg border border-slate-300/, 'the days field (44 comes from the shell rule)')
})

// The admin shell's own field rule outranks every min-h-11 written on a field (class + element beats one class), so the
// fields rendered 40 while their class said 44. The rule itself is the only place that can make them 44.
test('the admin shell fields are 44 in the rule that actually wins', () => {
  const css = read('src/index.css')
  const rule = css.match(/\.rf-admin-shell input, \.rf-admin-shell select, \.rf-admin-shell textarea \{[^}]*\}/)
  assert.ok(rule, 'the admin shell field rule is gone or renamed')
  assert.match(rule[0], /min-height: 44px/, 'the field rule must say 44: ' + rule[0])
  assert.ok(!/min-height: 40px/.test(rule[0]))
})

// «PR» on one line and «O» under it, in a 55px avatar cell.
test('the PRO and VIP labels on an avatar never break across two lines', () => {
  const admin = read('src/Admin.jsx')
  assert.match(admin, /className="mt-0\.5 whitespace-nowrap rounded bg-fuchsia-600[^"]*">VIP</)
  assert.match(admin, /className="mt-0\.5 whitespace-nowrap rounded bg-brand-deep[^"]*">PRO</)
})

test('the two users-screen details summaries meet 44px on mobile', () => {
  const a = fs.readFileSync(new URL('../src/admin/AuthDirectory.jsx', import.meta.url), 'utf8')
  const d = fs.readFileSync(new URL('../src/admin/DirectorySearch.jsx', import.meta.url), 'utf8')
  const line = (src, label) => src.split('\n').find((l) => l.includes('<summary') && l.includes(label))
  assert.match(line(a, 'حدود القراءة وصلاحية الاستكمال'), /min-h-11/, 'AuthDirectory summary must be min-h-11')
  assert.match(line(d, 'نطاق البحث وحدود النتائج'), /min-h-11/, 'DirectorySearch summary must be min-h-11')
})
