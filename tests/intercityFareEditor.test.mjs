import assert from 'node:assert/strict'
import test from 'node:test'
import {INTERCITY_EDIT_FIELDS,INTERCITY_FARE_FIELDS,intercityForm,intercityDraft} from '../src/admin/intercityEditor.js'
import {OFFICIAL_OPERATORS,officialFareDomains,operatorOf,operatorOfUrl} from '../src/utils/officialSources.js'
import {VERIFIED_PORTAL_SOURCES} from '../src/utils/automationCatalog.js'
const TODAY='2026-12-07'
const row={company:'جو باص (Go Bus)',route:'القاهرة ← الإسكندرية',from:'القاهرة',to:'الإسكندرية',schedule:'قيام 07:00',duration:'3 ساعات',url:'https://go-bus.com/en',source:'https://go-bus.com/en',fare:'280-350 ج حسب الدرجة',fareVerifiedAt:'2026-12-03',fareSourceUrl:'https://go-bus.com/en',scheduleVerifiedAt:'2026-12-03'}
const edit=(patch,before=row)=>intercityDraft({...intercityForm(before),sourceUrl:'https://go-bus.com/fares',sourceDate:TODAY,...patch},before,TODAY)
const bare={...row,fare:undefined,currency:undefined,fareVerifiedAt:undefined,fareSourceUrl:undefined}

test('the six text fields keep their own identity and the fare is a separate, explicit pair',()=>{
 assert.deepEqual(Object.keys(INTERCITY_EDIT_FIELDS),['company','route','from','to','schedule','duration','url'])
 assert.deepEqual(Object.keys(INTERCITY_FARE_FIELDS),['fare','currency'])
 assert.equal(intercityForm(row).fare,row.fare)
 assert.equal(intercityForm(row).currency,'')
})

test('a fare nobody touched keeps its text, its stamp and its own source link while a schedule edit goes through',()=>{
 const after=edit({schedule:'قيام 08:00'})
 assert.equal(after.fare,row.fare)
 assert.equal(after.fareVerifiedAt,row.fareVerifiedAt)
 assert.equal(after.fareSourceUrl,row.fareSourceUrl)
 assert.deepEqual(after.contentEdit.fields,['schedule'])
 assert.equal(after.scheduleVerifiedAt,undefined)
 assert.equal(after.contentEdit.verification,'unconfirmed')
})

test('a plain amount is stored as written and stamped with the read date and the link it was read from',()=>{
 const after=edit({fare:'250',currency:'egp'})
 assert.equal(after.fare,'250')
 assert.equal(after.currency,'EGP')
 assert.equal(after.fareVerifiedAt,TODAY)
 assert.equal(after.fareSourceUrl,'https://go-bus.com/fares')
 assert.deepEqual(after.contentEdit.fields,['fare','currency'])
 assert.equal(after.scheduleVerifiedAt,row.scheduleVerifiedAt,'a fare edit does not un-verify a timetable nobody touched')
 assert.equal(edit({fare:'250.5'}).fare,'250.5')
 assert.equal(edit({fare:'0'}).fare,'0')
})

test('a range or a line with the class breakdown is kept exactly as it was read',()=>{
 const before={...row,fare:'999 ج'}
 for(const fare of ['280-350','280–350','280 - 350','280-350 ج حسب الدرجة','600 ج (Comfort) — عينة موقع الحجز الرسمي لرحلات 04/12/2026','250 ج']){
  const after=edit({fare},before)
  assert.equal(after.fare,fare)
  assert.equal(after.fareVerifiedAt,TODAY)
  assert.equal(after.fareSourceUrl,'https://go-bus.com/fares')
 }
})

test('a fare with no real number in it is refused',()=>{
 for(const fare of ['حسب الدرجة','abc','سوبر جيت','—'])assert.throws(()=>edit({fare}),/الأجرة لازم يكون فيها رقم حقيقي/)
})

test('a fare that is only a number in another script is refused, never converted',()=>{
 for(const fare of ['٢٥٠','٥٠٠٫٥','٢٥٠ ج','٢٨٠-٣٥٠ ج حسب الدرجة'])assert.throws(()=>edit({fare}),/الأرقام العربية-الهندية مش بنحوّلها/)
})

test('a number we would have to guess out of the text is refused instead of normalised',()=>{
 for(const fare of ['1,200','250,000.00','1,200-1,500','1e3','0x10','-5','+250','250.','.5','250.5.6','250--300','250 300']){
  assert.throws(()=>edit({fare}),/الأجرة فيها رقم مش مكتوب بشكل سليم/)
 }
})

test('a published fare cannot be wiped by clearing the box',()=>{
 assert.throws(()=>edit({fare:''}),/ما تتمسحش من هنا/)
 assert.throws(()=>edit({fare:'   '}),/ما تتمسحش من هنا/)
 assert.throws(()=>edit({fare:'2'.repeat(601)}),/الأجرة لحد600حرف/)
})

test('the currency is optional, and a currency-only change does not restamp the fare',()=>{
 const plain=edit({fare:'250'})
 assert.equal(plain.currency,undefined)
 assert.equal(plain.fareVerifiedAt,TODAY)
 const onlyCurrency=edit({currency:'EGP'})
 assert.equal(onlyCurrency.currency,'EGP')
 assert.equal(onlyCurrency.fare,row.fare)
 assert.equal(onlyCurrency.fareVerifiedAt,row.fareVerifiedAt)
 assert.equal(onlyCurrency.fareSourceUrl,row.fareSourceUrl)
 assert.deepEqual(onlyCurrency.contentEdit.fields,['currency'])
})

test('a written currency must be three latin letters, and a currency without a fare is refused',()=>{
 for(const currency of ['EG','EGPT','ج.م','12','E G'])assert.throws(()=>edit({fare:'250',currency}),/ثلاث حروف لاتينية/)
 assert.throws(()=>intercityDraft({...intercityForm(bare),currency:'EGP',sourceUrl:'https://go-bus.com/fares',sourceDate:TODAY},bare,TODAY),/العملة معناها مبلغ مكتوب/)
})

test('a fare takes the services fee rule: it needs an HTTPS source',()=>{
 for(const sourceUrl of ['','http://go-bus.com/fares','go-bus.com/fares','ftp://go-bus.com/fares']){
  assert.throws(()=>edit({fare:'300 ج',sourceUrl}),(error)=>error.message==='تعديل سعر أو رسم محتاج رابط HTTPS للمصدر. حطه في خانة المصدر، أو سيب الأجرة زي ما هي.')
 }
})

test('a fare needs the operator own site, not a newspaper and not another operator',()=>{
 for(const sourceUrl of ['https://vetogate.com/news/12345','https://shaffl.com/trip/1','https://bluebus.com.eg/en','https://www.superjet.com.eg/fares']){
  assert.throws(()=>edit({fare:'300 ج',sourceUrl}),(error)=>error.message==='تعديل سعر أو رسم محتاج رابط HTTPS من موقع الشركة نفسها: go-bus.com. الخبر أو الموقع التاني مش مصدر لسعر.')
 }
 const own=edit({fare:'300 ج',sourceUrl:'https://www.go-bus.com/en/fares'})
 assert.equal(own.fareSourceUrl,'https://www.go-bus.com/en/fares')
})

test('a company the official list cannot place gets no fare until it is on the list',()=>{
 const unknown={...row,company:'شرق الدلتا للنقل والسياحة',url:'https://shaffl.com'}
 assert.throws(()=>edit({fare:'300 ج',sourceUrl:'https://shaffl.com/x'},unknown),(error)=>error.message.startsWith('تعديل سعر أو رسم محتاج مصدر رسمي من الشركة نفسها.')&&error.message.includes('شرق الدلتا'))
})

test('the registry is one list, read by the fare gate and by the automation portal list',()=>{
 assert.deepEqual(OFFICIAL_OPERATORS.map(operator=>operator.domain),['go-bus.com','bluebus.com.eg','whitebusegypt.com','superjet.com.eg','goldenhorse-eg.com'])
 assert.equal(operatorOf('جو باص (Go Bus)').id,'gobus')
 assert.equal(operatorOf('سوبر جيت (الاتحاد العربي)').id,'superjet')
 assert.equal(operatorOf('الحصان الذهبي (Golden Horse)').id,'goldenhourse')
 assert.equal(operatorOf('شرق الدلتا للنقل والسياحة'),null)
 assert.equal(operatorOfUrl('https://booking.bluebus.com.eg/en').id,'bluebus')
 assert.equal(operatorOfUrl('https://www.superjet.com.eg/fares').id,'superjet')
 assert.equal(operatorOfUrl('https://superjet.transport-ticket.com'),null)
 assert.equal(operatorOfUrl('https://vetogate.com/news'),null)
 assert.equal(operatorOfUrl('https://shaffl.com'),null)
 assert.deepEqual(officialFareDomains(operatorOf('بلو باص (Blue Bus)')),['bluebus.com.eg'])
 for(const operator of OFFICIAL_OPERATORS){
  assert.ok(VERIFIED_PORTAL_SOURCES.some(row=>row.domain===operator.domain&&row.category==='intercity_bus'&&row.url==='https://'+operator.domain),operator.domain)
 }
})

test('a fare change with a read date that is not a real past date is refused',()=>{
 assert.throws(()=>edit({fare:'250',sourceDate:'2099-01-01'}),/اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي/)
 assert.throws(()=>edit({fare:'250',sourceDate:'2026-02-30'}),/اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي/)
})

test('an independent row may carry a descriptive fare, stamped by the read that produced it',()=>{
 const form={company:'سوبر جيت (الاتحاد العربي)',route:'القاهرة ← أسوان',from:'القاهرة',to:'أسوان',schedule:'',duration:'',url:'',fare:'700-900 ج حسب الدرجة',currency:'',sourceUrl:'https://www.superjet.com.eg/fares',sourceDate:TODAY}
 const after=intercityDraft(form,null,TODAY)
 assert.equal(after.fare,'700-900 ج حسب الدرجة')
 assert.equal(after.currency,undefined)
 assert.equal(after.fareVerifiedAt,TODAY)
 assert.equal(after.fareSourceUrl,'https://www.superjet.com.eg/fares')
 assert.ok(after.contentEdit.fields.includes('fare'))
 assert.equal(after.scheduleVerifiedAt,undefined)
})

test('a row with no fare keeps none, and a numeric fare left untouched stays a number',()=>{
 const kept=intercityDraft({...intercityForm(bare),schedule:'قيام 09:00',sourceUrl:'https://go-bus.com/new',sourceDate:TODAY},bare,TODAY)
 assert.equal(kept.fare,undefined)
 assert.equal(kept.fareVerifiedAt,undefined)
 const numeric={...row,fare:250,currency:'EGP',fareVerifiedAt:TODAY,fareSourceUrl:'https://go-bus.com/en'}
 const untouched=intercityDraft({...intercityForm(numeric),schedule:'قيام 09:00',sourceUrl:'https://go-bus.com/new',sourceDate:TODAY},numeric,TODAY)
 assert.equal(untouched.fare,250)
 assert.equal(untouched.currency,'EGP')
 assert.equal(untouched.fareVerifiedAt,TODAY)
 assert.equal(untouched.fareSourceUrl,'https://go-bus.com/en')
})
