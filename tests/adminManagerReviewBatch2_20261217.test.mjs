// Manager/designer review, batch 2 (17 Dec 2026): automation, health, radar, promos, users,
// staff, owner grants, deletion queue, growth, rewards. Destructive actions name their target,
// disabled controls name their reason, unread numbers are never invented zeros, and every
// list carries its own loading/error/empty state.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const automation = read('src/AdminAutomation.jsx')
const health = read('src/AdminHealth.jsx')
const radar = read('src/AdminRadar.jsx')
const promos = read('src/AdminPromos.jsx')
const users = read('src/admin/AdminUsers.jsx')
const staff = read('src/admin/AdminStaff.jsx')
const owners = read('src/admin/AdminOwnerGrants.jsx')
const deletions = read('src/admin/AdminDeletionQueue.jsx')
const growth = read('src/admin/AdminGrowth.jsx')
const rewards = read('src/admin/AdminRewards.jsx')

test('automation: disabling a scheduled job confirms, toggles cannot race, failed runs stamp nothing', () => {
  assert.ok(automation.includes("if(cur&&!window.confirm(at('إيقاف الفحص')"), 'disable confirms with the job name')
  assert.ok(automation.includes('operationLock.current=true'), 'toggle takes the operation lock')
  // 18 Dec: the pressed state moved into a variable (toggleOn) in Muse's v3; the toggle still announces itself.
  assert.ok(automation.includes('aria-pressed={toggleOn}'), 'the toggle announces its pressed state')
  assert.ok(automation.includes("if(report.status==='unavailable')"), 'unavailable run does not stamp last-run')
  assert.ok(automation.includes('<bdi dir="ltr">{src.domain}</bdi>'), 'Arabic note is outside the LTR domain run')
})

test('health: a malformed radar reply is not "0 news", search with no hits is not a blank list', () => {
  assert.ok(health.includes("if(!Array.isArray(j.items))throw new Error(at('تعذر قراءة المصدر'))"))
  assert.ok(!health.includes('j.items?.length||0'))
  assert.ok(health.includes('!visibleLog.length?<p'), 'search-no-results state exists')
  assert.ok(health.includes('retrying===at(c.name)'), 'retry label compares in the rendered language')
})

test('radar: malformed extraction, unconfirmed rows keep the pasted text, knowledge source must be https', () => {
  assert.equal(radar.split('if(!Array.isArray(j.items))').length - 1, 2, 'scan and extract both validate')
  assert.ok(radar.includes('if(!staged.unconfirmed){setExtractUrl'), 'unconfirmed keeps the draft')
  assert.ok(radar.includes("at('الرابط لازم يبدأ بـ https.')"))
  assert.ok(radar.includes("item.title||at('بدون عنوان')"))
})

test('promos: reject names the request, refund only after delivery, export invents no numbers', () => {
  assert.ok(promos.includes("decision?.item?.displayName||at('مستخدم')"), 'reject confirm names who')
  assert.ok(promos.includes("(rq.delivered||['activated','code_sent'].includes(rq.status))"), 'no refund button before delivery')
  assert.ok(promos.includes('c.durationDays ?? '), 'CSV does not invent 30 days')
  assert.ok(!promos.includes('setCodes([]);setRedemptions([])'), 'failed refresh keeps the previous list')
  assert.ok(promos.includes("at('حالة غير معروفة')"), 'unknown payment status is not "new"')
  assert.ok(promos.includes('dir={adminDir(lang)}'))
})

test('users/staff/owners: missing points are unread, Arabic summary is not LTR, owner email is validated', () => {
  assert.ok(users.includes('cp.points==null'), 'missing points stay null (لسه), not 0')
  assert.ok(!staff.includes('<pre dir="ltr"'), 'staff review summary follows the page direction')
  assert.ok(owners.includes("setError(at('اكتب بريد صحيح.'))"), 'invalid owner email never reaches confirm')
  assert.ok(owners.includes('loading?\'بيتحمّل…\''), 'grants list distinguishes loading from unread')
})

test('deletion queue: confirm names the account, unknowns stay unknown, minutes are not "0 hours"', () => {
  assert.ok(deletions.includes('personLine(row, names, lang)'), 'confirm names the person')
  // 22 Dec 2026 (Ahmed): the queue used to print «الخزنة على درايف: امسح المجلد / سيبه» for a choice no code
  // executes. It must not come back without a path that honours it.
  assert.ok(!deletions.includes('vaultDecision'), 'the queue promises no vault choice it cannot carry out')
  assert.ok(deletions.includes("at('بعد {m} دقيقة'"), 'under an hour reads in minutes')
  assert.ok(deletions.includes("label: at('حالة غير معروفة')"), 'unknown states count in the bar total')
})

test('growth/rewards: invisible errors surface, announce names its draft, numeric fields can be cleared', () => {
  assert.ok(growth.includes('fixError&&!fixPreview'), 'bonus preview failure is visible')
  assert.ok(growth.includes("at('عندك مسودة غير محفوظة. تسيبها؟')"), 'announce warns on unsaved draft')
  assert.ok(!growth.includes("releases/latest/download/rafeeq.apk'"), 'sync invents no APK url')
  assert.ok(rewards.includes("value[key]=Number(value[key])"), 'reward numbers convert at save, not per keystroke')
  assert.ok(rewards.includes("source==='error'&&<p role=\"alert\" className=\"py-1"), 'redemptions card carries its error state')
})
