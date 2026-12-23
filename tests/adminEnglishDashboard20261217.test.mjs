import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ADMIN_EN, adminText, adminDir } from '../src/admin/adminI18n.js'
const admin = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
test('every nav label and group has an English entry', () => {
  const nav = [...admin.matchAll(/\['([a-zA-Z]+)',['`]([^'`]+)['`],'(today|users|content|control)'/g)]
  assert.ok(nav.length >= 41, `nav entries ${nav.length}`)
  for (const [, key, label] of nav) assert.ok(ADMIN_EN[label], `${key}: ${label}`)
  for (const g of ['شغل اليوم','المستخدمون','المحتوى','التحكم']) assert.ok(ADMIN_EN[g], g)
})
test('language switcher persists and flips direction', () => {
  assert.match(admin, /getAdminLang/)
  assert.match(admin, /saveAdminLang/)
  assert.match(admin, /Switch to English/)
  assert.equal(adminDir('en'), 'ltr'); assert.equal(adminDir('ar'), 'rtl')
  assert.equal(adminText('en','نظرة عامة'), 'Overview')
  assert.equal(adminText('ar','نظرة عامة'), 'نظرة عامة')
})
test('no English dictionary value contains Arabic', () => {
  for (const [ar,en] of Object.entries(ADMIN_EN)) assert.doesNotMatch(en, /[؀-ۿ]/, ar)
})

// --- Community + App content screens (the two largest, 17 Dec 2026) ---
// Zero mixed screens: every Arabic string literal in these files must either be a dictionary key
// (wrapped in at('...') or a data-structure label translated at render) or be on the explicit
// allowlist of values sent to the server, which stay Arabic in storage/audit by design.
const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8')
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
const ARABIC = /[؀-ۿ]/
const quotedArabic = s => [...new Set(
  [...s.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)]
    .map(m => (m[1] ?? m[2]).replace(/\\n/g, '\n').replace(/\\t/g, '\t')).filter(x => ARABIC.test(x))
)]
const atLiterals = s => [...s.matchAll(/\bat\(\s*'((?:[^'\\]|\\.)*)'|\bat\(\s*"((?:[^"\\]|\\.)*)"/g)].map(m => (m[1] ?? m[2]).replace(/\\n/g, '\n').replace(/\\t/g, '\t'))
const jsxArabic = s => [...new Set(
  [...s.matchAll(/>([^<>{}]*[؀-ۿ][^<>{}]*)</g)].map(m => m[1].trim()).filter(Boolean)
)]
const SCREENS = [
  { file: '../src/AdminCommunity.jsx', minAt: 400, allow: [
    'مراجعة قبل الحذف', // dry-run purge reason sent to server
    'مراجعة قبل التصحيح', // dry-run counter reason sent to server
    'تعديل إداري من مراجعة ملف عضو المجتمع', // pointsReason stored in audit
    'مخالفة قواعد المجتمع', // ban reason stored on the member record
  ] },
  { file: '../src/admin/AdminAppContent.jsx', minAt: 80, allow: [] },
  // Radar + Catalog import screens (next largest, 17 Dec 2026). Stored Arabic values
  // (sourceName, previousInfo template, queue list name) are dictionary keys translated
  // at display, so no allowlist is needed.
  { file: '../src/AdminRadar.jsx', minAt: 150, allow: [] },
  // skipJsx: the >250 row-limit comparison makes the JSX-text regex span code lines;
  // every Arabic literal is still checked above.
  { file: '../src/admin/AdminCatalogImport.jsx', minAt: 150, allow: [], skipJsx: true },
  { file: '../src/admin/OfficeCatalogSync.jsx', minAt: 15, allow: [] },
  // Overview / Support desk / Audience screens (next largest, 17 Dec 2026).
  { file: '../src/admin/AdminOverview.jsx', minAt: 150, allow: [] },
  // Desk allowlist: push title/body sent to the customer stay Arabic; canned replies are
  // dictionary keys (label translated, draft text Arabic). skipJsx: a > comparison in
  // stateValue makes the JSX-text regex span code lines; literals are still checked.
  { file: '../src/AdminDesk.jsx', minAt: 100, allow: ['رد جديد من فريق رفيق', 'افتح الدعم الفني لقراءة الرد.'], skipJsx: true },
  // Audience allowlist: default message title stored/sent to users, and the audit-log
  // action value stored on the server. Both shown as-is by design.
  { file: '../src/AdminAudience.jsx', minAt: 150, allow: ['رفيق', 'إرسال رسالة'] },
  // AI assistant / Government services / Products / Live settings (next largest, 17 Dec 2026).
  // skipJsx on AI: a > comparison makes the JSX-text regex span code lines; literals checked.
  { file: '../src/admin/AdminAI.jsx', minAt: 130, allow: [], skipJsx: true },
  { file: '../src/admin/AdminServices.jsx', minAt: 110, allow: [] },
  { file: '../src/admin/AdminProducts.jsx', minAt: 85, allow: [] },
  { file: '../src/admin/AdminLiveSettings.jsx', minAt: 75, allow: [] },
  // Transit screen (next largest, 17 Dec 2026). Status/reason labels are dictionary
  // keys translated at display; rider text stays as written.
  { file: '../src/AdminTransit.jsx', minAt: 90, allow: [] },
  // Integrations & log screen (next largest, 17 Dec 2026). CSV headers are dictionary
  // keys translated at export; audit details stay as written.
  { file: '../src/AdminHealth.jsx', minAt: 65, allow: ['الوقت','المنفّذ','الإجراء','التفاصيل','المعرّف','معرّف الرسالة','طقس القاهرة','أسعار الصرف','رادار الأخبار','الإشعارات','عملية غير معروفة: '] },
  { file: '../src/admin/AgedPaymentsStatus.jsx', minAt: 5, allow: [], skipJsx: true },
  // Rafeeq cards studio (next largest, 17 Dec 2026).
  { file: '../src/admin/AdminCardsStudio.jsx', minAt: 60, allow: [] },
  // Adhan & tones screen (next largest, 17 Dec 2026). The default dhikr source is stored
  // content shown to users, so it stays Arabic in storage.
  { file: '../src/admin/AdminSchools.jsx', minAt: 70, allow: [] },
  { file: '../src/admin/SchoolHistory.jsx', minAt: 18, allow: [] },
  { file: '../src/admin/SchoolDirectoryForm.jsx', minAt: 12, allow: ['مصدر إدخال المدرسة HTTPS','تاريخ قراءة مصدر المدرسة'] },
  { file: '../src/admin/CatalogExactLookup.jsx', minAt: 8, allow: [] },
  { file: '../src/admin/LoadedDirectorySearch.jsx', minAt: 1, allow: [] },
  { file: '../src/AdminAutomation.jsx', minAt: 50, allow: [] },
  { file: '../src/admin/OsmSourceReview.jsx', minAt: 25, allow: ['الحالية','السابقة','قبل','بعد','© OpenStreetMap contributors، ODbL1.0'] },
  { file: '../src/admin/AdminRewards.jsx', minAt: 40, allow: ['تكلفة النقاط','مدة التفعيل بالأيام','الكمية الكلية (صفر بدون حد)','حد مرات الاستبدال لكل حساب','الحد الأدنى للسمعة','بداية الموسم','نهاية الموسم','أفاتار','إطار'] },
  { file: '../src/admin/BestAnswerPolicySettings.jsx', minAt: 25, allow: [] },
  { file: '../src/admin/AdminPrayerCard.jsx', minAt: 50, allow: ['كيلوبايت','مواقيت الصلاة'] },
  { file: '../src/admin/AdminCustomerExport.jsx', minAt: 40, allow: ['كل الأقسام','الحسابات والملفات الشخصية','الاشتراكات والمدفوعات','تذاكر الدعم ورسائلها','المجتمع والبلاغات','الإحالات والنقاط','النشاط والمواصلات','الإشعارات والأتمتة'] },
  { file: '../src/admin/AdminTransitRecords.jsx', minAt: 45, allow: [] },
  { file: '../src/admin/TransportHistory.jsx', minAt: 18, allow: [] },
  { file: '../src/admin/AdminBundledBusCorrection.jsx', minAt: 22, allow: [] },
  { file: '../src/admin/AdminStaff.jsx', minAt: 35, allow: ['المالك','مدير عام','مشرف','مراقب','مشرف مجتمع','دعم فني','مراجع','قراءة فقط','دعم فني فقط','محرر محتوى','صلاحيات كاملة'] },
  { file: '../src/admin/AdminOwnerGrants.jsx', minAt: 20, allow: [] },
  { file: '../src/AdminPrices.jsx', minAt: 40, allow: ['تحديث سعر'] },
  { file: '../src/admin/AdminPacks.jsx', minAt: 35, allow: [] },
  { file: '../src/admin/AdminProfileAssets.jsx', minAt: 40, allow: ['شراع النيل','بوصلة النعناع','أفق النيل','معاينة'] },
  { file: '../src/admin/AdminSiteContent.jsx', minAt: 45, allow: ['المصالح الحكومية','المواصلات','الصلاة والمصحف','بطاقات رفيق','دليل المنتجات','مساعد رفيق','العنوان بالعربي','العنوان بالإنجليزي','الوصف بالعربي','الوصف بالإنجليزي'] },
  { file: '../src/admin/AdminHijri.jsx', minAt: 25, allow: [' و '] },
  { file: '../src/admin/OrphanContentEditor.jsx', minAt: 12, allow: [] },
  { file: '../src/admin/AdminUsers.jsx', minAt: 40, allow: [], skipJsx: true },
  { file: '../src/admin/AdminCoverage.jsx', minAt: 3, allow: ['الخدمات والأسعار والأوراق','الأسعار / الرادار / الاستيراد','التعديل بيتدمج فوق بيانات التطبيق. حالات الخدمة المتفرعة ليها نص خاص ممكن مايتأثرش.','دليل المدارس (القائمة)','المدارس / الاستيراد','القراءة على دفعات 100 سجل. البحث في الدفعات المحمّلة. إزالة السجل السحابي بمراجعة تعارض، مش إخفاء المدرسة من كل المصادر.','المواصلات والقطارات والخطوط','المواصلات','المنتجات','الصلاة والإعدادات','الإعدادات','كروت الموقع ورسائل القطارات','محتوى الموقع','سبع كروت وملاحظات القطارات فقط.','خطوات الخدمات المتفرعة (variants)','محتوى التطبيق','نصوص وأوراق وخطوات ولوجستيات للموجود، وإنشاء حالات إضافية بمصدر وتاريخ تحت خدمة موجودة. الإضافات تحتاج نسخة تطبيق تدعمها، مش معنى وجود النموذج إنها منشورة.','أدلة التأشيرات وفحوص السفارات والسفر','حقول الجهات والتواصل والأوراق والخطوات والأهلية والتكلفة النصية للموجود، وإنشاء دولة أو نوع بمصدر وتاريخ. رسوم وفحص الحالة الجديدة غير مؤكدة. الإضافات تحتاج نسخة تدعمها، مش توثيق تلقائي أو اعتماد مركز.','خطوات دليل المدارس والتقديم','محتوى التطبيق / المدارس','نص السن والخطوات للمسارات الأربعة، وعناوين ونقاط دليل التعليم فقط. إضافة وتعديل بنود أوراق المسارات الموجودة وتصنيفها وروابط خدماتها بمصدر وتاريخ. تفاصيل STEM المؤرخة منفصلة. الإضافات تحتاج نسخة تدعمها.','الأماكن والمكاتب (places)','عنوان ومواعيد وهاتف ورابط للهويات الموجودة. مش نقل دبوس أو إضافة مكتب تلقائيًا.','عينات القطارات والسوبر جيت','المواصلات والاستيراد','النصوص والسجلات السحابية المدعومة. عينات الأسعار الرسمية المؤرخة وهوية المحطات منفصلة، مش تحديث ضمني لكل المواعيد.','أرقام الطوارئ، بوابات المدارس، روابط المصريين بالخارج، أسعار اشتراكات المترو','الاسم والوصف فقط للطوارئ (الرقم ثابت). الروابط HTTPS ومن مواقع رسمية. سعر الاشتراك نص رقمي بالجنيه بمصدر وتاريخ. الإضافات تحتاج نسخة تدعمها. باقي بيانات المترو والخطوط والمحطات إصدار فقط.','مرجع علامات المقاطعة','قائمة المقاطعة','شاشة مرجع العلامات مفتوحة في تبويب «قائمة المقاطعة» (Admin.jsx:1451، بصلاحية الإعدادات). تعديل صف بيمر على مراجعة قبل الحفظ، والشاشة بتبدأ من الملفات المنشورة.','الصفحة الرئيسية للموقع: العنوان والأسئلة والتحميل والتذييل','الموقع / الإعدادات / الإصدارات','الحقول المعروضة فقط. صفحات الخصوصية والحذف والقوالب المولدة تحتاج نشر ويب، مش APK.'] },
  { file: '../src/admin/AdminDeletionQueue.jsx', minAt: 20, allow: ['مستني التنفيذ','بيتنفذ دلوقتي','اتنفذ','اتلغى','فشل — محتاج تدخل'] },
  { file: '../src/admin/AuthDirectory.jsx', minAt: 18, allow: [] },
  { file: '../src/admin/ServiceRequestCasesEditor.jsx', minAt: 12, allow: ['هوية الحالة custom- ثابتة','اسم الحالة السحابية','أوراق الحالة السحابية، سطر لكل ورقة','خطوات الحالة السحابية، سطر لكل خطوة','تنبيه وحدود مصدر الحالة','رابط مصدر الحالة HTTPS','تاريخ قراءة مصدر الحالة','طريقة تقديم الحالة السحابية','مدة الحالة السحابية','رسوم الحالة السحابية: الوصف:المبلغ، سطر لكل رسم','مصدر لوجستيات الحالة HTTPS','تاريخ مصدر لوجستيات الحالة'] },
  { file: '../src/admin/AdminBrandReference.jsx', minAt: 25, allow: ['جديد','بيستبدل صف موجود','من غير تغيير','، '] },
  { file: '../src/admin/BarcodeMissesPanel.jsx', minAt: 15, allow: ['شكراً من رفيق'] },
  { file: '../src/admin/VaultAlertSettings.jsx', minAt: 12, allow: [] },
  { file: '../src/admin/DirectorySearch.jsx', minAt: 15, allow: [] },
  { file: '../src/admin/UserDirectory.jsx', minAt: 15, allow: [] },
  { file: '../src/admin/AdminNotifications.jsx', minAt: 20, allow: ['بعد الحفظ:','(نص مخصص محفوظ):','(نص الكود):'] },
  { file: '../src/admin/SchoolDocumentEditor.jsx', minAt: 15, allow: ['بند جديد'] },
  { file: '../src/admin/VisaPracticalEditor.jsx', minAt: 15, allow: ['غير متاح','رسم أساسي','موعد، مش فحص','إضافي','إجمالي مذكور بالمصدر، مش محسوب','أخرى'] },
  { file: '../src/admin/VisaCreateEditor.jsx', minAt: 10, allow: ['معرّف الدولة الجديدة custom-','اسم الدولة بالعربي','اسم الدولة بالإنجليزي','حدود دليل الدولة','معرّف نوع التأشيرة custom-','اسم نوع التأشيرة','شروط التقديم حسب المصدر، ليست قرار أهلية','أوراق التأشيرة الجديدة، سطر لكل ورقة','خطوات التأشيرة الجديدة، سطر لكل خطوة','جهات تقديم التأشيرة الجديدة، سطر لكل جهة','تنبيهات التأشيرة الجديدة، سطر لكل تنبيه','مصدر إنشاء التأشيرة HTTPS','تاريخ مصدر إنشاء التأشيرة'] },
  { file: '../src/admin/VisaDocumentEditor.jsx', minAt: 15, allow: [] },
  { file: '../src/admin/TravelReferenceEditor.jsx', minAt: 8, allow: ['مقدمة الدولة','ملاحظة فروع التأشيرة','اسم المركز','مدينة المركز','العنوان','تنبيه العنوان','الهاتف','البريد الإلكتروني','أيام استقبال الطلبات','فترات المواعيد (سطر لكل فترة HH:MM-HH:MM)','ملاحظة التواصل','مقدمة الدولة وملاحظة الفروع','بيانات مركز موجود','تواصل البعثة المرتبط بالتأشيرة','فحص','تأشيرة'] },
  { file: '../src/admin/VariantLogisticsEditor.jsx', minAt: 12, allow: ['غير مؤكدة','غير مؤرخة','تعارض','مصدر صحفي','الجهة مش ناشرة تعريفة','مبلغ مؤرّخ من مصدر رسمي'] },
  { file: '../src/admin/PlaceCreateEditor.jsx', minAt: 8, allow: ['هوية المكتب custom-office-','اسم المكتب الجديد','عنوان المكتب الجديد','مواعيد المكتب حسب المصدر','هاتف المكتب الجديد','موقع المكتب HTTPS','خط العرض التقريبي','خط الطول التقريبي','مصدر المكتب HTTPS','تاريخ مصدر المكتب'] },
  { file: '../src/admin/PlaceServicesEditor.jsx', minAt: 6, allow: [] },
  { file: '../src/admin/VariantCreateEditor.jsx', minAt: 8, allow: ['معرّف ثابت يبدأ بـ custom-','اسم الحالة','الأوراق، سطر لكل ورقة','الخطوات، سطر لكل خطوة','حدود المصدر وتنبيهات الحالة','رابط المصدر HTTPS','تاريخ قراءة المصدر'] },
  { file: '../src/admin/SchoolTextEditor.jsx', minAt: 6, allow: ['شروط السن أو القبول','خطوات التقديم','عنوان الدليل','نقاط الدليل'] },
  { file: '../src/admin/UiTextEditor.jsx', minAt: 6, allow: [] },
  { file: '../src/admin/ConsularGuideEditor.jsx', minAt: 8, allow: ['أوراق الخدمة القنصلية','خطوات الخدمة القنصلية (سطر لكل خطوة)','ملاحظة الخدمة القنصلية'] },
  { file: '../src/admin/VisaEligibilityEditor.jsx', minAt: 8, allow: [] },
  { file: '../src/admin/VisaProcedureEditor.jsx', minAt: 8, allow: [] },
  { file: '../src/admin/ContentEditorPicker.jsx', minAt: 8, allow: [] },
  { file: '../src/admin/WebsiteFaqEditor.jsx', minAt: 8, allow: ['السؤال بالعربي','الإجابة بالعربي','السؤال بالإنجليزي','الإجابة بالإنجليزي'] },
  { file: '../src/admin/AdminCairoBusFares.jsx', minAt: 20, allow: [] },
  { file: '../src/admin/AdminSuggestions.jsx', minAt: 25, allow: ['باركود مش موجود'] },
  { file: '../src/admin/ProductReview.jsx', minAt: 12, allow: ['الاسم العربي','الاسم الإنجليزي','الباركود','العلامة التجارية','الشركة الأم','بلد المنشأ','بلد التصنيع','بلد الملكية','مصدر بيانات المنتج','تاريخ التحقق','الحملة أو الحملات المراجعة','مصدر الحملة','سبب التصنيف ونطاق المراجعة','صورة المنتج','معندناش معلومات كفاية لتحديد موقفه','غير مدرج ضمن الحملات المراجعة','مدرج ضمن حملة موثقة','، '] },
  { file: '../src/admin/ProductHistory.jsx', minAt: 10, allow: [] },
  { file: '../src/admin/SummaryStrip.jsx', minAt: 15, allow: [] },
  { file: '../src/admin/AdminAudio.jsx', minAt: 60, allow: ['أذكار رفيق','الأذكار','الصيام','الخدمات','عام','يفتح: صلاتك والأذكار','يفتح: خلّص ورقك','يفتح: فواتيرك','يفتح: الخزنة','يفتح: المواصلات','يفتح: المجتمع','يومياً','كل أحد (تذكير صيام الاثنين)','كل أربعاء (تذكير صيام الخميس)','كل جمعة (الكهف والصلاة على النبي)'] },
]
for (const { file, minAt, allow, skipJsx } of SCREENS) {
  test(`${file}: every Arabic literal is translated or explicitly server-bound`, () => {
    const src = stripComments(read(file))
    const ats = atLiterals(src)
    assert.ok(ats.length >= minAt, `at() call sites ${ats.length} < ${minAt}`)
    for (const key of new Set(ats)) assert.ok(ADMIN_EN[key], `missing dictionary entry: ${key}`)
    const untranslated = quotedArabic(src).filter(x => !(x in ADMIN_EN) && !allow.includes(x))
    assert.deepEqual(untranslated, [], `untranslated Arabic literals in ${file}`)
    if (!skipJsx) assert.deepEqual(jsxArabic(src), [], `raw Arabic JSX text in ${file}`)
    assert.match(src, /dir=\{adminDir\(lang\)\}/, `${file} root/portal direction follows lang`)
  })
}
test('Admin.jsx passes lang to Community and App content; modals follow direction', () => {
  assert.match(admin, /<AdminCommunity[^>]*lang=\{lang\}/)
  assert.match(admin, /<AdminAppContent lang=\{lang\}/)
  assert.match(admin, /<AdminRadar[^>]*lang=\{lang\}/)
  assert.match(admin, /<AdminCatalogImport[^>]*lang=\{lang\}/)
  assert.match(admin, /<AdminAI lang=\{lang\}/)
  assert.match(admin, /<AdminServices[^>]*lang=\{lang\}/)
  assert.match(admin, /<AdminProducts lang=\{lang\}/)
  assert.equal((admin.match(/<AdminLiveSettings[^>]*lang=\{lang\}/g) || []).length, 2)
  const community = read('../src/AdminCommunity.jsx')
  const modals = community.match(/<ConfirmModal/g) || []
  const directed = community.match(/<ConfirmModal[^>]*dir=\{adminDir\(lang\)\}/g) || []
  assert.ok(modals.length >= 15)
  assert.equal(directed.length, modals.length)
  assert.match(read('../src/components/ui/ConfirmModal.jsx'), /dir = dir \?\? adminDir\(lang\)/)
})
test('adminText substitutes {vars} in both languages and placeholders match', () => {
  assert.equal(adminText('en', '{count} نوع طلب. الرسوم مش بتتعدّل من هنا.', { count: 5 }), '5 application types. Fees cannot be edited here.')
  assert.equal(adminText('ar', '{count} نوع طلب. الرسوم مش بتتعدّل من هنا.', { count: 5 }), '5 نوع طلب. الرسوم مش بتتعدّل من هنا.')
  for (const [ar, en] of Object.entries(ADMIN_EN)) {
    const names = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join()
    assert.equal(names(en), names(ar), `placeholder mismatch: ${ar}`)
  }
})

// Promos / Guide / Growth screens (17 Dec 2026): zero mixed screens in English.
import { usageText } from '../src/admin/paymentRowText.js'
import { orderLine } from '../src/admin/listOrder.js'
import { priceSanityWarnings } from '../src/admin/priceSanity.js'
import { familySyncNotice, serverFailureLine } from '../src/utils/adminNotice.js'
import { promoCreateReview, promoExtendReview } from '../src/admin/promoReview.js'
import { releaseFormError, notificationAcceptance } from '../src/admin/releaseMetrics.js'
import { pageFootText, lastReadText } from '../src/admin/pagedSources.js'
import { paymentStatusReview } from '../src/admin/paymentStatusReview.js'
import { promoAvailability } from '../src/admin/promoAvailability.js'
import { RELEASE_MODE_LABELS } from '../src/admin/releaseReadiness.js'
import { sourceMessage } from '../src/admin/sourceStatus.js'

const readScreen = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const PROMO_GUIDE_GROWTH_SCREENS = ['../src/AdminPromos.jsx', '../src/admin/AdminGuide.jsx', '../src/admin/AdminGrowth.jsx', '../src/admin/PlayPurchasesSection.jsx']
const AR_RE = /[؀-ۿ]/

test('every at() key on the promos/guide/growth screens has an English entry', () => {
  for (const f of PROMO_GUIDE_GROWTH_SCREENS) {
    const src = readScreen(f)
    for (const m of src.matchAll(/at\('((?:[^'\\]|\\.)*)'/g)) {
      if (AR_RE.test(m[1])) assert.ok(ADMIN_EN[m[1]], `${f}: ${m[1]}`)
    }
  }
})

test('guide data strings all have English entries', () => {
  const src = readScreen('../src/admin/AdminGuide.jsx')
  for (const m of src.matchAll(/'([^'\n]*[؀-ۿ][^'\n]*)'/g)) assert.ok(ADMIN_EN[m[1]], m[1])
})

test('no Arabic UI text outside at() on promos/growth/play screens', () => {
  // Allowed Arabic: the pricing note default (user-facing content stored as data),
  // the release announcement sent to app users, and PAYMENT_TABS labels (translated at render).
  const allowed = [
    'حوّل قيمة الباقة على InstaPay أو PayPal، وبعدها ارفع صورة الإيصال من هنا في التطبيق — مفيش داعي تبعت حاجة على الإيميل.',
    'نسخة جديدة فيها تحسينات وإصلاحات.', 'تحديث رفيق',
    // 19 Dec 2026: the push body the announce button sends when the release notes are empty. It is content that
    // arrives on an Arabic user's phone, not dashboard chrome, so translating it would put an English notification
    // in front of Arabic users; the test's own allow-list already carries that category. If this body ever becomes
    // dashboard copy, it belongs in at(), not here.
    'نسخة جديدة من رفيق متاحة للتحديث.',
    'مستنية المراجعة', 'اتفعّلت', 'الكود اتبعت', 'مرفوضة', 'مستردة', 'الكل',
    // bare fallbacks translated by the enclosing at():
    'غير محددة', 'نعم', 'لا',
  ]
  for (const f of ['../src/AdminPromos.jsx', '../src/admin/AdminGrowth.jsx', '../src/admin/PlayPurchasesSection.jsx']) {
    let src = readScreen(f).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => !l.trim().startsWith('//')).join('\n')
    src = src.replace(/at\('(?:[^'\\]|\\.)*'/g, "at(''")
    for (const a of allowed) src = src.split(a).join('')
    const leftovers = [...src.matchAll(/'([^'\n]*[؀-ۿ][^'\n]*)'|"([^"\n]*[؀-ۿ][^"\n]*)"|`([^`\n]*[؀-ۿ][^`\n]*)`|>([^<>{}\n]*[؀-ۿ][^<>{}\n]*)</g)]
      .map(m => (m[1] || m[2] || m[3] || m[4] || '').trim()).filter(Boolean)
    assert.deepEqual(leftovers, [], `${f}: ${leftovers.join(' | ')}`)
  }
})

test('admin shell passes lang to promos, guide, referrals, releases and notify tools', () => {
  for (const tag of ['<AdminPromos lang={lang}', '<AdminGuide lang={lang}/>', '<AdminReferrals lang={lang}', '<AdminReleases d={d} setMsg={setMsg} lang={lang}/>', '<NotifyTools setMsg={setMsg} lang={lang}/>'])
    assert.ok(admin.includes(tag), tag)
  assert.match(admin, /dir=\{adminDir\(lang\)\}/)
})

test('adminText fills placeholders in both languages', () => {
  assert.equal(adminText('en', 'تم إنشاء {n} كود بنجاح.', { n: 3 }), 'Created 3 codes successfully.')
  assert.equal(adminText('ar', 'تم إنشاء {n} كود بنجاح.', { n: 3 }), 'تم إنشاء 3 كود بنجاح.')
})

test('helper outputs shown on these screens are English in English mode', () => {
  const outs = [
    usageText({ usedCount: 2, maxUses: 5 }, 'en'), usageText({}, 'en'),
    orderLine({ page: 1, count: 3, more: true, lang: 'en' }),
    ...priceSanityWarnings({ monthlyEgp: 10, quarterlyEgp: 40, yearlyEgp: 200 }, 'en'),
    familySyncNotice(false, 'en'),
    serverFailureLine(new Error('رسالة خادم عربية'), 'Fallback.', 'en'),
    releaseFormError({ latestVersion: 'x' }, null, 'en'),
    releaseFormError({ latestVersion: '1.2.3', latestBuild: 5, apkUrl: 'https://x.co/a.apk', minSupportedBuild: '', updateMode: 'optional', showWhatsNew: true, apkSha256: '', releaseNotesAr: '', releaseNotesEn: '' }, { state: 'ready', build: 6, apkSha256: '' }, 'en'),
    notificationAcceptance({ sent: 2 }, 'en'), notificationAcceptance({ skipped: true }, 'en'),
    pageFootText({ loaded: 5, total: 9, hasMore: true }, 'en'), lastReadText(0, 'en'),
    paymentStatusReview({ id: 1, uid: 'u', amount: 5, currency: 'EGP', status: 'pending', days: 30 }, { status: 'refunded' }, 'reason', 'en'),
    ...['loading','not_requested','forbidden','offline','timeout','configuration','provisioning','unavailable','invalid','empty','quota','error']
      .map(st => adminText('en', sourceMessage(st))),
    ...Object.values(RELEASE_MODE_LABELS).map(v => adminText('en', v)),
    adminText('en', promoAvailability({ revoked: true }).label),
    adminText('en', promoAvailability({ active: true, usedCount: 0, maxUses: 1 }).label),
  ]
  for (const o of outs) assert.doesNotMatch(o, AR_RE, o)
  for (const fn of [() => promoCreateReview({ codes: [] }, Date.now(), 'en'), () => promoExtendReview('', 0, 'en')]) {
    try { fn(); assert.fail('should throw') } catch (e) { assert.doesNotMatch(e.message, AR_RE, e.message) }
  }
})

// Shell (Admin.jsx gate/header/drawer) + Overview + LastReadLine (17 Dec 2026)
import { headlineNumbers } from '../src/admin/homeHeadline.js'
import { queueCardState } from '../src/admin/queueCardState.js'
import { scopeFoot, usersScope } from '../src/admin/usersScope.js'
import { waitText, largeSampleLabel } from '../src/admin/refreshPolicy.js'

const SHELL_OVERVIEW_FILES = [
  '../src/admin/AdminOverview.jsx', '../src/admin/LastReadLine.jsx',
  '../src/admin/ActivityTimeline.jsx', '../src/admin/ManualPresence.jsx',
  '../src/admin/ConnectionNotice.jsx', '../src/admin/SectionFinder.jsx',
  '../src/components/ui/RoleSourceError.jsx', '../src/components/ui/ConfirmModal.jsx',
]
test('overview and shell components: every at() key translated, no raw Arabic JSX', () => {
  for (const f of SHELL_OVERVIEW_FILES) {
    const src = stripComments(read(f))
    for (const key of new Set(atLiterals(src))) {
      if (ARABIC.test(key)) assert.ok(ADMIN_EN[key], `${f}: missing dictionary entry: ${key}`)
    }
    assert.deepEqual(jsxArabic(src.replace(/\bat\(\s*'((?:[^'\\]|\\.)*)'/g, "at('')")), [], `raw Arabic JSX text in ${f}`)
  }
  const overview = read('../src/admin/AdminOverview.jsx')
  assert.ok(atLiterals(overview).length >= 150, 'overview at() call sites')
  assert.match(overview, /dir=\{adminDir\(lang\)\}/)
  assert.ok(overview.includes('<ManualPresence lang={lang}'))
  assert.ok(overview.includes('lang={lang} />') && overview.includes('<ActivityTimeline'))
})

test('Admin.jsx shell segment is wrapped; only server-bound Arabic stays raw', () => {
  // Start on a line boundary: a fixed character offset lands inside a string once the shell is edited above it,
  // and a slice that begins mid-string pairs every later quote with the wrong partner (a translated label then
  // reads as an untranslated fragment). The marker and the end marker are unchanged.
  const segFrom = Math.max(0, admin.lastIndexOf('\n', admin.indexOf('admin-attention-bar') - 2000) + 1)
  const seg = admin.slice(segFrom, admin.indexOf("{tab==='services'"))
  const ats = atLiterals(seg)
  assert.ok(ats.length >= 140, `shell at() call sites ${ats.length}`)
  for (const key of new Set(ats)) if (ARABIC.test(key)) assert.ok(ADMIN_EN[key], `shell missing: ${key}`)
  const serverBound = [
    'رسالة من رفيق', // push title sent to the user
    'افتح رفيق لقراءة الرسالة.', // push body sent to the user
    'تعديل إداري من لوحة التحكم ملف المستخدم', // pointsReason stored in audit
    'التبديل للعربية', 'العربية', // language switcher names itself in Arabic
  ]
  const untranslated = quotedArabic(stripComments(seg).replace(/\bat\(\s*'((?:[^'\\]|\\.)*)'/g, "at('')")).filter(x => !(x in ADMIN_EN) && !serverBound.includes(x))
  assert.deepEqual(untranslated, [], `untranslated shell literals: ${untranslated.join(' | ')}`)
  assert.deepEqual(jsxArabic(stripComments(seg).replace(/\bat\(\s*'((?:[^'\\]|\\.)*)'/g, "at('')")), [], 'raw Arabic JSX in shell segment')
  // gate + header + drawer wiring
  assert.match(admin, /<RoleSourceError retry=\{s\.retry\} lang=\{lang\}\/>/)
  assert.match(admin, /<ConnectionNotice lang=\{lang\}\/>/)
  assert.ok(admin.includes('onClose={()=>setCmdOpen(false)} lang={lang}/>'))
  assert.match(admin, /<ConfirmModal lang=\{lang\} open=\{!!settingsReview\}/)
  assert.match(admin, /<ConfirmModal lang=\{lang\} open=\{!!confirmDlg\}/)
  assert.ok(admin.includes('onOpen={()=>openTab(tab)} lang={lang}/>'))
})

test('LastReadLine follows lang at every call site', () => {
  const line = read('../src/admin/LastReadLine.jsx')
  assert.match(line, /lang = 'ar'/)
  assert.match(line, /adminText\(lang, state === 'error'/)
  assert.equal(adminText('en', 'آخر قراءة: '), 'Last read: ')
  assert.equal(adminText('en', 'آخر قراءة ناجحة: '), 'Last successful read: ')
  for (const f of ['../src/AdminRadar.jsx', '../src/AdminTransit.jsx', '../src/admin/AdminCustomerExport.jsx', '../src/admin/AdminHijri.jsx', '../src/admin/AdminRewards.jsx'])
    assert.match(read(f), /<LastRead[^>]*lang=\{lang\}/, f)
  for (const tag of ['<AdminTransit go={go} publishedBuild={latestBuild} lang={lang}/>', '<AdminCustomerExport lang={lang}/>', '<AdminRewards lang={lang}/>', '<AdminHijri lang={lang}/>'])
    assert.ok(admin.includes(tag), tag)
})

test('overview helper outputs are English in English mode, Arabic by default', () => {
  const en = [
    headlineNumbers({ downloads: { value: 5 }, versionCompare: { installs: 10, latestCount: 4, previous: { v: '1.0', n: 2 } }, published: { version: '2.0' }, newestBuild: null }, 'en').downloadsFoot,
    headlineNumbers({ downloads: { value: 5 }, versionCompare: { installs: 10, latestCount: 4, previous: { v: '1.0', n: 2 } }, published: { version: '2.0' }, newestBuild: null }, 'en').latestFoot,
    queueCardState({ queueTotal: 6, measured: 2, needs: 1 }, 'en').foot,
    queueCardState({ queueTotal: 6, measured: 0, needs: 0 }, 'en').value,
    scopeFoot(usersScope(50, 426), 'whole', 'not all accounts', 'en'),
    waitText(5 * 6e4, 'en'), largeSampleLabel('en'),
  ]
  for (const o of en) assert.doesNotMatch(o, AR_RE, o)
  assert.match(headlineNumbers({ downloads: { value: 5 } }).downloadsFoot, AR_RE)
  assert.equal(waitText(30e3), 'بعد دقيقة')
})

test('Admin.jsx passes lang to Overview, Desk and Audience; overview children follow', () => {
  assert.ok(admin.includes('lang={lang}/>') && admin.includes('<AdminOverview'))
  assert.match(admin, /<AdminDesk lang=\{lang\}/)
  assert.match(admin, /<AdminAudience lang=\{lang\}/)
  const overview = read('../src/admin/AdminOverview.jsx')
  assert.match(overview, /<ManualPresence lang=\{lang\}/)
  assert.ok(overview.includes('lang={lang} />') && overview.includes('<ActivityTimeline'))
})

// 18 Dec: the sidebar carries the product name and its subtitle from adminApps.js through adminText, and the
// subtitle «لوحة التحكم» had no English entry, so every English screen kept one Arabic word above it while the
// screen itself measured zero. The guard asks the question at the source: every string adminApps.js renders
// through adminText must have an English entry.
test('the sidebar app name and subtitle are translated', () => {
  const apps = fs.readFileSync(new URL('../src/admin/adminApps.js', import.meta.url), 'utf8')
  const strings = [...apps.matchAll(/(?:name|subtitle):\s*'([^']+)'/g)].map(m => m[1])
  assert.ok(strings.length >= 2, `app strings found: ${strings.length}`)
  for (const s of strings) assert.ok(ADMIN_EN[s], `no English entry for the sidebar string: ${s}`)
})

// Ahmed's plan, section 6: an empty catch in Admin.jsx hid the reason a read failed. The published-release read is the
// one the update card depends on, so a failure there must not look like a read still in flight.
test('a failed published-release read says so instead of saying "not read yet"', async () => {
  const { readFileSync } = await import('node:fs')
  const source = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
  const effect = source.slice(source.indexOf('readPublishedRelease()\n      .then(r=>'), source.indexOf('return()=>{live=false}\n  },[])'))
  assert.ok(effect.length > 0, 'the published-release effect was not found')
  assert.match(effect, /setPublishedReleaseState\('error'\)/, 'a failed read does not record that it failed')
  assert.match(source, /تعذّرت قراءته دلوقتي/, 'the card has no words for a failed read')
  assert.doesNotMatch(source, /readPublishedRelease\(\)\.then\(r=>\{if\(live\)setPublishedRelease\(r\)\}\)\.catch\(\(\)=>\{\}\)/, 'the silent catch is back')
})

// Ahmed's plan, section 6 item 3: the campaign confirmation was ten paragraphs in a dialog whose buttons could sit off
// the bottom of a phone screen. The five lines a reviewer decides on stay open, the rest folds away, and the dialog's
// buttons stay put while the message scrolls.
test('the campaign dialog keeps its decision lines open, folds the rest, and keeps its buttons in place', async () => {
  const { readFileSync } = await import('node:fs')
  const audience = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')
  const modal = readFileSync(new URL('../src/components/ui/ConfirmModal.jsx', import.meta.url), 'utf8')
  assert.match(audience, /<details className="block"><summary[^>]*>\{at\('تفاصيل الإرسال'\)\}<\/summary>/, 'the long lines are not folded')
  assert.match(audience, /<\/details>/, 'the folded block is never closed')
  assert.match(modal, /sticky bottom-0/, 'the confirm buttons do not stay on screen')
  assert.match(modal, /max-h-\[90dvh\]/, 'the dialog has no height ceiling, so a long message pushes the buttons away')
  assert.match(modal, /min-h-0 flex-1 overflow-y-auto/, 'the message does not scroll inside the dialog')
})
