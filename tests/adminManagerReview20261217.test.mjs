// Manager-eye review of the dashboard screens (17 Dec 2026): dead buttons, empty/loading/error
// states, delete confirmation, unread numbers as «لسه» never «—», and misleading copy.
// Source assertions in the house style, plus the one decision function that can run without React.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { queueCardState, QUEUE_CARD_PARTIAL } from '../src/admin/queueCardState.js'
import { adminText } from '../src/admin/adminI18n.js'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const admin = read('src/Admin.jsx')
const overview = read('src/admin/AdminOverview.jsx')
const audience = read('src/AdminAudience.jsx')
const desk = read('src/AdminDesk.jsx')
const community = read('src/AdminCommunity.jsx')
const promos = read('src/AdminPromos.jsx')
const radar = read('src/AdminRadar.jsx')

test('a partly read queue card is «لسه ما اتحمّلش», never a dash, in both languages', () => {
  assert.equal(QUEUE_CARD_PARTIAL, 'لسه ما اتحمّلش')
  assert.equal(queueCardState({ queueTotal: 6, measured: 1, needs: 0 }).value, 'لسه ما اتحمّلش')
  assert.equal(queueCardState({ queueTotal: 6, measured: 1, needs: 0 }, 'en').value, 'Not loaded yet')
  assert.doesNotMatch(queueCardState({ queueTotal: 6, measured: 2, needs: 1 }).value, /—/)
})

test('unread numbers on the overview and shell read «لسه», not «مش متاح» or «—»', () => {
  assert.ok(overview.includes("item.value == null ? at('لسه')"), 'tokens count slot is لسه')
  assert.ok(!overview.includes("at('مش متاح')"), 'no مش متاح left in a value slot')
  assert.ok(!admin.includes("publishedRelease.version||'—'"), 'unread release version is not a dash')
  assert.ok(admin.includes('رقم الإصدار لسه ما اتقرأش'))
  assert.ok(!community.includes(":'—'}"), 'missing report status is named, not a dash')
  assert.ok(community.includes("at('غير مسجلة')"))
})

test('draft discards in Admin.jsx ask before they destroy typed work', () => {
  for (const title of ['استعادة أسماء الأقسام الافتراضية؟', 'استعادة هاشتاجات المجتمع الافتراضية؟', 'حذف الهاشتاج من المسودة؟', 'حذف الأفاتار من القائمة؟'])
    assert.ok(admin.includes(title), title)
  assert.ok(admin.includes("aria-label={at('حذف الأفاتار من القائمة')}"), 'icon-only delete has a name')
  assert.ok(admin.includes("setMsg(at('اكتب اسم الهاشتاج الأول"), 'empty hashtag add explains itself')
  assert.ok(!admin.includes('if(!lbl)return;'), 'no silent dead add button')
})

test('audience copy matches the paged reads and the pick button cannot be pressed twice', () => {
  assert.ok(!audience.includes('أحدث 500 تذكرة'), 'support history is not the old flat 500')
  // 2026-12-19 density pass (Muse: «تقليل الشرح والفراغات»): the same claim, shorter wording.
  assert.ok(audience.includes('تاريخ الدعم من تذاكر الشاشة دي بس'), 'support history still names the tickets loaded on this screen only')
  assert.ok(!audience.includes('DateTimeInput'), 'dead scheduling import is gone')
  assert.ok(audience.includes('disabled={picked.includes(o.id)}'))
  assert.ok(audience.includes("at('موجود في مجموعة الإرسال')"))
  assert.ok(audience.includes("at('[حالة غير معروفة] ')"), 'unknown ticket status is not labelled closed')
  // 2026-12-19 Muse spec: platform names render through platformText (android -> Android), so the same
  // claim is asserted on the formatter, and a missing platform is still named rather than left blank.
  assert.ok(audience.includes("platformText(o.platform)||at('منصة مش مسجلة')"))
})

test('desk never calls a future date «now» or «SLA excellent», and unknown states stay unknown', () => {
  assert.equal(desk.split("adminText(lang,'تاريخ لاحق لوقت الشاشة')").length - 1, 2, 'when() and slaBadge() both name a future stamp')
  assert.ok(!desk.includes('ST[x.status||\'open\']||ST.open'), 'unknown status does not borrow the open label')
  assert.ok(desk.includes("at('حالة غير معروفة')"))
  assert.ok(desk.includes('const history=cur?.uid?'), 'uid-less tickets do not count each other as one customer')
  assert.ok(desk.includes("at('مفيش معرّف عميل على التذكرة دي')"))
  assert.ok(desk.includes("at('نوع التطبيق مش مسجل')"), 'no device evidence is not asserted as web')
  assert.ok(desk.includes('{(cur.deviceModel || cur.device) && <span'), 'no empty device pill')
})

test('community edit cancels ask before discarding, and radar staging cannot double-fire', () => {
  assert.ok(community.includes("setDiscardAsk({kind:'postEdit'"))
  assert.ok(community.includes("setDiscardAsk({kind:'commentEdit'"))
  assert.ok(community.includes('disabled={radarStagingId===p.id}'))
  assert.ok(community.includes("p.status?<bdi dir=\"ltr\">{p.status}</bdi>:at('غير مسجلة')"), 'missing post status is named')
})

test('promos status buttons lock during a review and empty exports are disabled', () => {
  for (const label of ['بدء المراجعة', 'اطلب استكمال', 'رجّع للمراجعة'])
    assert.ok(promos.includes(`<Button disabled={!!reviewing} onClick={()=>updatePaymentStatus`) && promos.includes(label), label)
  assert.equal(promos.split('<Button disabled={!!reviewing} onClick={()=>updatePaymentStatus').length - 1, 3)
  assert.ok(promos.includes('!filteredCodes.length||updatingCode'), 'export of zero codes is disabled')
  assert.ok(promos.includes("{paymentLoad === 'error' && <p role=\"alert\""), 'payment load failure is an alert')
  assert.ok(promos.includes("{at('السجل المحمّل مش عدد كل التفعيلات.')}"), 'redemption scope line goes through i18n')
  assert.ok(promos.includes("at('من غير تاريخ تفعيل')"), 'undated redemption is named, not blank')
})

test('radar buttons explain an empty submit and the staged list has an empty state', () => {
  assert.ok(!radar.includes('if (!extractUrl.trim() && !extractRaw.trim()) return\n'), 'extraction is not a silent dead button')
  assert.ok(radar.includes("setMsg(at('الصق رابط أو نص الأول، مفيش استخراج بدأ.'))"))
  assert.ok(radar.includes("setMsg(at('اكتب المعلومة الجديدة الأول، مفيش تغيير اتسجل.'))"))
  assert.ok(radar.includes("at('مفيش تغييرات مسجلة في القراءة دي.')"))
  assert.ok(radar.includes('النموذج فيه كلام مكتوب هيتستبدل'), 'filling the form asks before overwriting typed text')
})

test('every new Arabic string has an English dashboard entry', () => {
  const fresh = [
    'موجود في مجموعة الإرسال', '[حالة غير معروفة] ', 'نوع التطبيق مش مسجل',
    'مفيش معرّف عميل على التذكرة دي', 'السجل المحمّل مش عدد كل التفعيلات.',
    'من غير تاريخ تفعيل', 'الصق رابط أو نص الأول، مفيش استخراج بدأ.',
    'اكتب المعلومة الجديدة الأول، مفيش تغيير اتسجل.', 'مفيش تغييرات مسجلة في القراءة دي.',
    'النموذج فيه كلام مكتوب هيتستبدل ببيانات النتيجة دي. تكمل؟',
  ]
  for (const ar of fresh) assert.notEqual(adminText('en', ar), ar, ar)
})
