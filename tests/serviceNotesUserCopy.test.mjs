import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

const row = id => BUILTIN.find(service => service.id === id)

// 9 ديسمبر 2026: قرار أحمد على بند «أسعار وورق مطلوب من المصدر» — رقم من غير جهة أغلى من مفيش رقم.
// دوّرنا على حدود يناير 2027 على صفحات الهيئة القومية للتأمين الاجتماعي ووزارة التضامن في 9 ديسمبر 2026
// وملقيناش رقم منشور؛ اللي فيه الرقم صفحة محافظة منقولة عن بوابة الأهرام. فالتغطية اتقلبت: اللي متثبت
// هو إن الرقم مش على الشاشة، وإن اللي اتفحص متسجل في الخريطة بمصادره.
test('حدود يناير 2027: مفيش رقم على الشاشة، والفحص متسجل بمصادره في الخريطة', () => {
  const service = row('social-insurance-limits')
  assert.ok(!/2080/.test(service.note), 'الرقم رجع لنص الشاشة')
  assert.ok(!/٢٠٨٠/.test(service.note), 'الرقم رجع بأرقام عربية')
  assert.ok(/مفيش صفحة للهيئة ولا للوزارة/.test(service.note), 'الجملة مش بتقول إن مفيش صفحة جهة بالأرقام')
  const provenance = service.fieldProvenance['january-2027-minimum-pension'] || ''
  assert.ok(/https:\/\/www\.nosi\.gov\.eg\//.test(provenance), 'الفحص مش مسجّل على صفحة الهيئة بالـURL الكامل')
  assert.ok(/https:\/\/www\.moss\.gov\.eg\//.test(provenance), 'الفحص مش مسجّل على صفحة الوزارة بالـURL الكامل')
  assert.ok(/9 ديسمبر 2026/.test(provenance), 'تاريخ القراءة مش مكتوب')
  assert.ok(service.unresolvedFields.includes('january-2027-minimum-pension'), 'الحقل اتقفل من غير صفحة جهة')
})

// 9 ديسمبر 2026: قرار أحمد على نفس البند — الـnote كلام مستخدم مش نص قانون ملزوق. اللي بيفيده فضل
// (الترخيص، التجديد السنوي، مشتل واحد للشخص، ٣ قيراط، مديرية الزراعة، الفحص الدوري)، والحشو والنقل
// الحرفي للمادتين ٥ و٦ وطريقة السداد اتشالوا من الشاشة وفضلوا في الخريطة.
test('ترخيص المشتل: النص نص مستخدم، مش قرار ملزوق', () => {
  const service = row('dg-3116c4f8')
  const note = service.note
  for (const pasted of ['وذلك نقدا', 'مادة ٦', 'الوقائع المصرية', 'قرار وزير الزراعة رقم 166 لسنة 2012 (قانوني)']) {
    assert.ok(!note.includes(pasted), `النص الملزوق لسه على الشاشة: ${pasted}`)
  }
  assert.ok(note.length < 700, 'الـnote لسه طويل: ' + note.length)
  assert.ok(/قرار وزير الزراعة رقم 166 لسنة 2012/.test(note), 'القرار المنظّم اتشال')
  assert.ok(/بيتجدد سنوي/.test(note), 'التجديد السنوي مش مذكور')
  assert.ok(/٣ قيراط/.test(note), 'حد المساحة مش مذكور')
  assert.ok(/مديرية الزراعة/.test(note), 'مكان التقديم مش مذكور')
  const provenance = (service.fieldProvenance || {})['requirements-and-fees'] || ''
  assert.ok(/^[^]*https:\/\/digital\.gov\.eg\/categories\/terms\//.test(provenance), 'الخريطة مش فيها URL الصفحة الكامل')
  assert.ok(/7 ديسمبر 2026/.test(provenance), 'تاريخ القراءة مش مكتوب في الخريطة')
})
