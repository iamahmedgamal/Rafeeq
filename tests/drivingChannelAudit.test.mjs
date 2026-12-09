import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTIN} from '../src/data/services.js';
import {VARIANTS} from '../src/data/variants.js';
const service=id=>BUILTIN.find(row=>row.id===id);
test('driving replacement separates online declaration and electronic-unit police memo',()=>{
 const lost=service('lost-driving-license');
 // 9 Dec 2026: the record was read again for the four fields closed that day (fees, delivery, duration,
 // individual-application-eligibility), so the day it carries moved with the reading.
 assert.equal(lost.checkedAt,'2026-12-09');
 assert.match(lost.sourceUrl,/traffic\.moi\.gov\.eg.*drivinglicense-replacement-of-lost/);
 assert(lost.steps.some(text=>text.startsWith('للفاقد فقط')&&text.includes('يقوم مقام مذكرة الفقد')));
 assert(!lost.office.includes('مصر الرقمية'));assert.match(lost.office,/العادية غير محسومة/);
 assert(lost.steps.some(text=>text.includes('بتطلب مذكرة فقد صادرة من قسم الشرطة')));
 assert(lost.steps.some(text=>text.includes('للفاقد والتالف')&&text.includes('سارية')));
 for(const id of ['lost','damaged']){
  const row=VARIANTS.driving.find(item=>item.id===id);
  assert.match(row.online,/سارية مش تصريح/);
  assert(row.note.includes('القناة المذكورة'));
  assert(!row.steps.some(text=>text.includes('شروط الخدمة: لا يوجد')));
 }
 // 9 Dec 2026: the ordinary-unit requirements are answered as «not published on the official site», with the
 // page and the day in fieldProvenance, so the field is answered rather than left open.
 assert(!lost.unresolvedFields.includes('ordinary-unit-requirements'));assert(lost.fieldProvenance['ordinary-unit-requirements']);
 assert(lost.fees.every(row=>row.state==='unconfirmed'||(row.state==='not_published'&&row.price===''&&row.verdictText)));
});
test('vehicle licence delivery has three exclusions without conflating delivery with renewal',()=>{
 const row=service('car-license-renewal');
 assert.match(row.online,/فحص.*حظر.*ملصق إلكتروني/);
 assert.match(row.online,/شروط للتوصيل مش حكم بإلغاء التجديد/);
 assert.match(row.online,/2030/);assert(!row.office.includes('مصر الرقمية'));assert.match(row.office,/بوابة مرور مصر/);
 assert(row.checkedFields.includes('delivery-exclusions-inspection-ban-no-sticker'));
 // Closed on 9 Dec 2026: صفحة تفاصيل الخدمة (ServiceID=5) publishes the interval — «فحص المركبة سنويا عدا
 // السيارات الملاكي والدراجات النارية والجرار الزراعي فيتم فحصها كل ثلاث سنوات» — and the portal's terms tie
 // delivery to it («لا يجوز توصيل الرخصة فى حالة وجوب الفحص الفني»). The field now carries that page and day.
 assert(!row.unresolvedFields.includes('inspection-requirements'));
 assert(row.checkedFields.includes('inspection-requirements'));
 assert.match(row.fieldProvenance['inspection-requirements'],/9 ديسمبر 2026/);
 // A fee row either carries a figure with its own source, or states the absence in its own
 // sentence. It never carries an empty amount and no words.
 assert(row.fees.some(item=>item.state==='not_published'&&item.price===''&&item.verdictText));
 for(const item of row.fees) assert(item.state==='not_published'?item.price===''&&item.verdictText:item.price&&item.source);
});
test('unresolved first licence and professional cases are not recertified by replacement audit',()=>{
 for(const id of ['driving','driving-renew']){
  const row=service(id);assert(row.unverified);
  // 9 Dec 2026: current-tariff, delivery-time, medical-provider, online-completion and unit-implementation
  // were closed on that day's reading; training stays open because no page answers it.
  assert.equal(row.checkedAt,'2026-12-09');assert(!row.unresolvedFields.includes('current-national-checklist'));
  for(const item of VARIANTS[id].filter(item=>!item.goto&&!['lost','damaged'].includes(item.id)))assert.match(item.note,/غير متحقق حاليًا|غير مؤرخة|traffic\.moi\.gov\.eg/);
 }
});
