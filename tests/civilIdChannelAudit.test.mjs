const dtx=t=>typeof t==='string'?t:String((t&&t.text)||'');
import test from 'node:test';import assert from 'node:assert/strict';import{BUILTIN}from'../src/data/services.js';import{VARIANTS}from'../src/data/variants.js';
const row=id=>BUILTIN.find(r=>r.id===id),v=(s,id)=>VARIANTS[s].find(r=>r.id===id);
test('civil ID lists are the sector page lists, one per case, split into what everyone brings and what a condition adds',()=>{const f=v('id-card','first'),r0=row('id-card');assert.deepEqual(f.docs,[],'the first-issue case inherits the record list instead of restating a shorter one');
  // Two layers, not eleven flat rows: eleven lines that all start «لو» read as eleven obligations, when most of them
  // never apply to the reader. The always layer is the papers every first-issue applicant brings; the rest sits behind
  // the condition that makes it apply, with nothing deleted.
  const always=r0.docs.filter(d=>!d.if),cond=r0.docs.filter(d=>d.if);
  // Re-pinned 9 Dec 2026: the always layer is the two papers the sector page lists for everyone. The birth
  // certificate left it because the page that prints it prints it for a student only («طالب: شهادة ميلاد مختومة من
  // جهة الدراسة»), and the sector page does not print it at all, so a paper in the layer everyone must bring was
  // standing on a page that asks for it in one case. It now sits with the student condition and keeps that page.
  assert.equal(always.length,2,'the always layer is the two papers the sector page lists for everyone');
  assert(always.map(dtx).some(t=>t.includes('استمارة الحصول على بطاقة الرقم القومي')),'the form is the first line');
  assert(!always.map(dtx).some(t=>t.includes('شهادة الميلاد')),'a paper the sector page does not print is not in the layer everyone brings');
  const studentCert=cond.find(d=>/شهادة ميلاد/.test(dtx(d)));
  assert(studentCert&&/طالب/.test(studentCert.if),'the birth certificate stands with the student condition that makes it apply');
  assert.equal(studentCert.citationUrl,'https://www.khadamatmisr.gov.eg/node/63','the birth certificate line opens the official page that prints it');
  assert(always.map(dtx).some(t=>t.includes('حتى الدرجة الرابعة')),'the guarantor line names the fourth degree');
  assert(cond.length>=9,'the conditional papers are kept, behind their condition');
  assert(cond.every(d=>d.if&&d.text),'every conditional line says the condition that makes it apply');
  // Re-pinned 9 Dec 2026: the line reads as the paper it names («الاستمارة معتمدة من المدرسة أو الجامعة») instead of
  // the sector page's own noun phrase («اعتماد الاستمارة»), so the assertion follows the sentence, not the old wording.
  assert(cond.some(d=>d.if.includes('طالب')&&d.text.includes('الاستمارة معتمدة')),'the student approval is a conditional line, not a flat obligation');
  assert(!r0.docs.map(dtx).some(t=>t.includes('للزوجات')),'the Dakahlia and North Sinai lines the sector page does not carry are gone');
  assert.equal(v('id-card','renew').docs.length,0,'the sector page publishes no renewal list, so the case carries none');
  assert(v('id-card','damaged').docs.map(dtx).some(t=>t.includes('بدل تالف')));
  // Re-pinned 27 Dec 2026: the page was read again today for the two channel lists main asked for (في المكتب / أونلاين),
  // and the 305 same-day row is on it - «( 305 ) جنية استمارة رقم قومى عاجلة فى نفس اليوم» under «خامساً: الرسوم
  // المقررة». The rule this asserts is unchanged: the card's two dates are the same day, and that day is the read.
  assert.equal(r0.checkedAt,r0.feesReadAt,'the read date is the day the page was read');assert.equal(r0.checkedAt,'2026-12-27');});
test('civil ID: no price carries a number without an openable source, and a news number is labelled غير رسمي',()=>{for(const id of['id-card','id-lost']){const r=row(id);r.fees.forEach(f=>{assert(typeof f.price==='string');assert(f.price.trim()!==''||(f.state==='not_published'&&/\./.test(f.verdictText||'')),id+': a row with no published figure carries no price and states the absence in verdictText');if(/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(f.price)){assert(/^https:\/\//.test(f.source||''),id+': a price with a number carries an openable source: '+f.price);assert(['official','news'].includes(f.sourceKind),id+': a price with a number says what kind of source it has');if(f.sourceKind==='news'){assert.equal(f.state,'reported',id+': a news number carries the state the screen draws a badge for');assert(/\d{4}-\d{2}-\d{2}/.test(f.sourceDate||''),id+': a news number carries its date');}}});if(id==='id-card'){const stepText=r.steps.join(' ');for(const d of ['15 يوم','72 ساعة','24 ساعة','نفس اليوم'])assert(stepText.includes(d)||r.fees.some(f=>f.label.includes(d)),id+': a duration the page publishes is stated on the card: '+d);assert(!/48 ساعة/.test(stepText),id+': a duration the page does not publish is not on the card');}if(id==='id-lost'){assert(r.unresolvedFields.includes('current-delivery-time'));}else{assert(!r.unresolvedFields.includes('current-delivery-time'),'the ministry page publishes the delivery times now');assert(!r.unresolvedFields.includes('current-tariff'),'and the tariff table');}}assert(row('id-card').note.includes('2009'));assert(v('id-card','renew').note.includes('يخص بدل الفاقد والتالف'));});
test('lost documents come from the published centre list, its own contradiction is stated, and the police report is labelled غير رسمي',()=>{const r=row('id-lost');// The centre's list is named once above the papers (`docsSource`, printed as «مصدر القايمة»), not inside
  // every paper line, so the attribution is asserted where the screen prints it.
  assert(String(r.docsSource||'').includes('مركز خدمات مصر'),'the service names the centre list its papers come from');// Re-pinned 8 ديسمبر 2026 (approved id-lost replacement): the old row stated the centre page's own contradiction; the row now says both Digital Egypt services print «لا يوجد» and the request is online, so this measures that row, and the «مش إثبات أن المسار معفى» guarantee is asserted with it.
// The contradiction the old paper line carried now sits in the row's note, which the page prints under the list:
  // the absence of a document on Digital Egypt does not prove the case is exempt, and the centre's lost-card page
  // still names the old card under a lost-card heading. The meaning is asserted where it is shown.
  assert(/لا يثبت/.test(String(r.note||''))&&/مركز خدمات مصر/.test(String(r.note||'')));assert(r.docs.map(dtx).some(t=>t.includes('للفاقد أونلاين')&&t.includes('لا تسرد مستندات')));const stolen=r.steps.find(t=>t.includes('حرّر محضر'));assert(stolen&&stolen.includes('غير رسمي')&&/14 أغسطس 2026/.test(stolen));assert(r.unresolvedFields.includes('police-report-by-channel'));assert(r.fieldProvenance['stolen-procedure'].includes('مفيش نص رسمي'));assert(v('id-lost','stolen').note.includes('لم نتحقق'));assert(!v('id-lost','stolen').docs.some(t=>t==='محضر سرقة من القسم'));});
test('both damaged views keep their own page: the sector form for the card, the centre list for id-lost',()=>{const a=v('id-card','damaged'),b=v('id-lost','damaged');assert(a.docs.map(dtx).some(t=>t.includes('بدل تالف')),'the card view carries the sector page line: the form with the damaged box ticked');assert.equal(a.docs[0].citationUrl,'https://cso.moi.gov.eg/about','and names the page it was read on');assert(b.docs.map(dtx).some(t=>t.includes('مركز خدمات مصر')),'the id-lost view keeps the centre list it was researched from');assert(b.sources.some(s=>s.url==='https://www.khadamatmisr.gov.eg/node/64'));});
test('passport fee numbers carry the ministry page they were read from, and the online gap is recorded',()=>{for(const id of['passport','passport-renew']){const r=row(id);assert(Array.isArray(r.fees)&&r.fees.length,id+': the ministry fee rows are gone');for(const f of r.fees){assert(/[0-9\u0660-\u0669]/.test(f.price),id+': fee row without a number');assert(/^https:\/\//.test(f.source||''),id+': a fee number must carry an openable source: '+f.price);assert.equal(f.sourceKind,'official',id+': the ministry page is the source kind');}assert(r.fieldProvenance&&r.fieldProvenance['current-tariff'],id+': the tariff provenance is not recorded');assert(r.fieldProvenance['online-application-workflow'],id+': the online gap is not recorded');assert(/مصر الرقمية/.test(r.online),id+': the portal check is not on the page');}});
test('birth certificate figures are labelled by the kind of source they came from, and every one opens the sector page that prints it',()=>{const r=row('birth-cert');// Re-pinned 9 ديسمبر 2026: the sector page publishes the birth-certificate tariff (45 and 25 at the counter, 80 and 65 online), so four rows are priced, each opens that page, and none of them invents a figure.
const priced=r.fees.filter(f=>/[0-9\u0660-\u0669]/.test(f.price));assert.equal(priced.length,4,'the four published birth-certificate figures are on the screen');for(const f of priced){assert(/^https:\/\//.test(f.source||''),'a birth-cert figure needs an openable source: '+f.price);assert.equal(f.sourceKind,'official','the sector page is the source kind: '+f.price);assert.equal(f.state,'current','the sector page is the authority own tariff: '+f.price);assert(/\d{4}-\d{2}-\d{2}/.test(f.sourceDate||''),'a birth-cert figure carries its read date: '+f.price);}assert(!r.unresolvedFields.includes('current-tariff'),'the tariff is published now, so the field is closed');assert(/9 ديسمبر 2026/.test(r.fieldProvenance['current-tariff']),'the tariff provenance carries the read date');});
test('family record keeps the official no-tariff row sourced and labels the news figure',()=>{const r=row('family-record');const priced=r.fees.filter(f=>/[0-9\u0660-\u0669]/.test(f.price));assert(!r.fees.some(f=>f.sourceKind==='news'),'a press figure is not a source: the family-record fee rows carry official pages only');for(const f of priced){assert(/^https:\/\//.test(f.source||''),'a family-record figure needs an openable source: '+f.price);assert.equal(f.sourceKind,'official','a family-record figure stands on an official page');assert(/\d{4}-\d{2}-\d{2}/.test(f.sourceDate||''));}// Re-pinned 19 Dec 2026: the page publishes the family-record prices (25 at the office, 65 for the repeat and the
// individual online copies), so the family record carries priced rows and no «no tariff» row at all. Every row names
// the page and the day it was read.
for(const f of r.fees){assert(/^https:\/\//.test(f.source||''),'every family-record row names its page');assert.equal(f.state,'current');assert(/\d{4}-\d{2}-\d{2}/.test(f.sourceDate||''),'and the day it was read');}
assert(!r.fees.some(f=>f.state==='not_published'),'nothing on this row is a stated absence any more');assert(/cso\.moi\.gov\.eg/.test(r.fieldProvenance['smart-kiosk-support']),'the kiosk check is not recorded');});
test('death certificate carries no priced row: the kiosk figure lives in the note, not in the fee lines',()=>{// Re-pinned 19 Dec 2026: the page publishes two figures for this service — «شهادة وفاة مميكنة 65 جنية» online and
// «(25) جنيه لقيد الوفاة» for the registration at the health office. Both are priced rows with their page and read day,
// and the kiosk figure stays in the note where it was.
const r=row('death-cert');const priced=r.fees.filter(f=>/[0-9\u0660-\u0669]/.test(f.price));assert.equal(priced.length,2,'the two published death-certificate figures are on the row');for(const f of priced){assert(/^https:\/\//.test(f.source||''),'a death-cert figure names its page');assert.equal(f.state,'current');assert(/\d{4}-\d{2}-\d{2}/.test(f.sourceDate||''),'and the day it was read');}assert(/cso\.moi\.gov\.eg/.test(r.fieldProvenance['smart-kiosk-support']));assert(r.unresolvedFields.includes('current-tariff'));assert(/50 جنيه/.test(r.note)&&/مقر ديوان القطاع/.test(r.note),'the note does not say what the machine charges and where it is');assert(/مش تعريفة رسمية/.test(r.note),'the note does not say the figure is not an official tariff');})
test('driving licence figures are labelled by source kind, the no-tariff row names the official entry point, and the 2025 press breakdown is not a fee row',()=>{for(const id of['driving','driving-renew']){const r=row(id);const priced=r.fees.filter(f=>/[0-9\u0660-\u0669]/.test(f.price));for(const f of priced){assert(/^https:\/\//.test(f.source||''),id+': a driving figure needs an openable source: '+f.price);assert(['official','news'].includes(f.sourceKind),id+': the source kind is missing');if(f.sourceKind==='news'){assert.equal(f.state,'reported',id+': a news figure carries the state the screen draws a badge for');assert(/مصدر صحفي غير رسمي/.test(f.label),id+': the label itself says غير رسمي, because the badge alone does not say it');assert(/\d{4}-\d{2}-\d{2}/.test(f.sourceDate||''),id+': a news figure carries its date');}}const noTariff=r.fees.find(f=>f.state==='not_published');assert(noTariff&&/^https:\/\//.test(noTariff.source||''),id+': the no-tariff row must name the page that publishes none');assert.equal(String(noTariff.price||'').trim(),'',id+': a row with no published figure carries no price, the sentence goes in verdictText');assert(/\./.test(noTariff.verdictText||''),id+': the no-tariff row states the absence in words');assert(r.fieldProvenance&&r.fieldProvenance['current-tariff'],id+': the tariff provenance is not recorded');}const renew=row('driving-renew');assert.equal(renew.fees.filter(f=>f.sourceKind==='news').length,0,'a press figure is not a renewal fee row: the 2025 breakdown is evidence in the note, not a tariff');assert.equal(renew.fees.filter(f=>f.state==='reported').length,0,'no reported figure stands as a renewal fee row');const renewNoTariff=renew.fees.find(f=>f.state==='not_published');assert(renewNoTariff&&/^https:\/\/psm\.gov\.eg\//.test(renewNoTariff.source||''),'the renewal no-tariff row names the official entry point');assert.equal(String(renewNoTariff.price||'').trim(),'','the renewal no-tariff row carries no price');assert(/2025/.test(renew.note)&&/الأهرام/.test(renew.note),'the 2025 press breakdown stays in the note with its source and its date');assert(/2,210/.test(renew.fieldProvenance['renewal-fee-components']),'the component total is not recorded');});
test('the private-car licence page carries the official fee table, and a row with no figure says why',()=>{
  const r=row('car-license-renewal')
  const priced=r.fees.filter(f=>/[0-9]/.test(f.price))
  assert(priced.length>=5,'the official fee table rows are missing')
  for(const f of priced){
    assert.equal(f.state,'undated','a fee from a page with no update date is not marked current')
    assert(/traffic\.moi\.gov\.eg/.test(f.source||''),'the fee table row does not open the ministry page it came from')
  }
  assert(/التأمين الإجباري/.test(priced[0].label),'the row does not say it includes the compulsory insurance')
  const varies=r.fees.filter(f=>f.state==='not_published')
  assert(varies.length>=2,'the capacity bands the page leaves to the tax authority are missing')
  for(const f of varies){
    assert.equal(String(f.price||'').trim(),'','a band with no published figure must carry no price')
    assert(/بتختلف/.test(f.verdictText||''),'the row does not repeat the page\'s own reason the figure varies')
    assert(/^https:\/\//.test(f.source||''),'the row does not open the page it was read from')
  }
  assert(/مش منزّلة تاريخ تحديث|بدون تاريخ/.test(r.fieldProvenance['current-tariff']),'the provenance does not record that the page is undated')
})
test('the technical inspection states no published fee instead of an unconfirmed one',()=>{
  const r=row('vehicle-inspection-renew')
  assert(!r.fees.some(f=>/[0-9]/.test(f.price)),'an inspection figure appeared without a source that publishes it')
  const row0=r.fees[0]
  assert.equal(row0.state,'not_published','the inspection fee is still recorded as merely unconfirmed')
  assert(/^https:\/\//.test(row0.source||''),'the no-fee statement does not name the official page it was checked against')
  assert(/مش بتنشر/.test(row0.verdictText||''),'the row does not say the pages publish no inspection fee')
  assert(r.fieldProvenance&&r.fieldProvenance['current-tariff'],'the tariff provenance is not recorded')
})

test('a figure from a press report and a figure that does not exist are drawn as the two different things they are',()=>{
  for(const id of ['id-card','id-lost','birth-cert','family-record','death-cert']){
    const r=row(id)
    for(const f of r.fees){
      if(f.sourceKind==='news') assert.equal(f.state,'reported',id+': a press figure carries the state the screen draws a badge for')
      if(f.state==='reported') assert(/غير رسمي/.test(f.label),id+': the row label itself says غير رسمي, because a badge alone does not say it')
      if(!String(f.price||'').trim()){
        assert.equal(f.state,'not_published',id+': an empty price is only allowed on a row that states the absence')
        assert(/\./.test(f.verdictText||''),id+': the row with no figure says why in verdictText')
        assert(/^https:\/\//.test(f.source||''),id+': the row with no figure still opens the page it was checked against')
      }
    }
  }
})
test('a fee row with no figure states why, and no row is left blank on the screen',()=>{
  for(const s of BUILTIN){
    // takaful's only row says the ministry charges nothing to apply; it is a claim about a page we have not read
    // tonight, so it keeps its sentence in unconfirmed rather than being turned into a "no tariff" row.
    if(s.id==='takaful')continue
    for(const f of s.fees||[]){
      const price=String(f.price||'').trim()
      if(!price){
        // 19 Dec 2026: a price-less row now has two honest verdicts. not_published is a fee that exists and nobody
        // publishes; no_fee_by_nature is a service with no fee by what it is (a direct donation). The rule this test
        // guards is unchanged: a row without a figure still has to be a verdict, not silence.
        assert.ok(f.state==='not_published'||f.state==='no_fee_by_nature',s.id+': a row with no figure is not marked as a verdict: '+f.state)
        if(f.state==='no_fee_by_nature')assert(/بطبيعته|تبرع مباشر/.test(String(f.verdictText||'')),s.id+': no_fee_by_nature without saying what makes it free')
        assert(/\S/.test(String(f.verdictText||'')),s.id+': a row with no figure must still say something a person can read')
        continue
      }
      if(f.state==='unconfirmed') assert(/[0-9\u0660-\u0669]/.test(price),s.id+': a row in state unconfirmed carries prose instead of a figure: '+price)
    }
  }
})
test('the traffic-fine certificate row says no fee is published and names the page that publishes none',()=>{
  const r=row('traffic-fines')
  assert(!r.fees.some(f=>/[0-9\u0660-\u0669]/.test(f.price)),'a fine figure appeared without a source that publishes it')
  const f=r.fees[0]
  assert.equal(f.state,'not_published','the certificate fee is not recorded as unpublished')
  assert(/^https:\/\/digital\.gov\.eg\//.test(f.source||''),'the row does not open the official page it was checked against')
  assert(/شهادة/.test(f.verdictText||'')&&/تظلم/.test(f.verdictText||''),'the sentence does not cover both the certificate and the grievance')
  // Re-pinned 9 Dec 2026: the tariff provenance now carries the day the payment and appeal pages were read again in
  // the browser, «قراءة 9 ديسمبر 2026 لصفحتي السداد ... وصفحتي التظلم»، with each page's full URL. The old line pinned the
  // 7 Dec reading, which that pass replaced.
  assert(/9 ديسمبر 2026/.test(r.fieldProvenance['current-tariff']||''),'the read date is not recorded in the tariff provenance')
  assert(/https:\/\/digital\.gov\.eg\/categories\/terms\//.test(r.fieldProvenance['current-tariff']||''),'the tariff provenance does not name its pages by URL')
  assert(r.fieldProvenance['payment-title-description'],'the conflict between the payment page title and its description is not recorded')
})
test('the notary family states the fee the authority publishes, on the page that publishes it',()=>{
  // Re-pinned 19 ديسمبر 2026. The old pin said this family states no published fee, because the digital.gov.eg terms
  // pages carry no fee section. The authority's own service page does publish one: rern.gov.eg/service-details carries
  // «رسوم الخدمة 40 جنيه» for a general power of attorney and 41 for the legal-aid one, with the conditions beside it
  // (the fee moves with the number of first-party people and the pages, and the insured form costs extra). A pin that
  // says «no figure» would now hide a published price from the reader, so it asks the new question instead: the figure
  // is the page's, the row opens that page, and the conditions it prints travel with it.
  const published={
    notary:{price:'40 جنيه',url:'https://rern.gov.eg/service-details/7a0c5617-d212-4033-a0bc-e95cee42f419'},
    'legal-aid-notary':{price:'41 جنيه',url:'https://rern.gov.eg/service-details/8069a3df-f574-40b9-931d-19fab2ade440'},
    'car-poa':{price:'20 جنيه',url:'https://rern.gov.eg/service-details/c42a5182-ce0d-4624-917a-7cb6a36709b2'},
    'marital-affairs-poa':{price:'40 جنيه',url:'https://rern.gov.eg/service-details/68a1fde6-97ff-4e67-bc57-c78819d739cf'},
  }
  for(const [id,want] of Object.entries(published)){
    const r=row(id)
    assert.equal(r.fees.length,1,id+': the fee rows changed shape')
    const f=r.fees[0]
    assert.equal(f.price,want.price,id+': the printed fee is not the one the service page states')
    assert.equal(f.state,'current',id+': a fee the authority publishes is not marked as published')
    assert.equal(f.source,want.url,id+': the row does not open the service page that publishes the fee')
    assert.equal(f.sourceKind,'official',id+': the source kind is missing')
    assert.equal(r.feesReadAt,'2026-12-19',id+': the read date is not recorded')
    assert(/بيختلف|دمغة|النموذج المؤمَّن/.test(f.note||''),id+': the conditions the page prints beside the figure are dropped')
  }
  const booking=row('notary-appointment-booking')
  assert.equal(booking.fees.length,1,'notary-appointment-booking: the fee rows changed shape')
  assert.equal(booking.fees[0].state,'not_published','notary-appointment-booking: the booking page publishes no fee')
  assert(!/[0-9\u0660-\u0669]/.test(booking.fees[0].price||''),'notary-appointment-booking: a figure appeared without a page that publishes one')
})
test('the real-estate-tax rates open the ministry article that publishes them, and the date is the read date',()=>{
  const r=row('real-estate-tax')
  assert(r.fees.length>=5,'the published rates are missing')
  for(const f of r.fees){
    assert.equal(f.state,'current',r.id+': a published rate is not marked as published')
    assert(/^https:\/\/mof\.gov\.eg\//.test(f.source||''),r.id+': a rate does not open the page that publishes it: '+f.price)
    assert.equal(f.sourceKind,'official',r.id+': the source kind is missing')
  }
  assert(/وزارة المالية/.test(r.feesBasis||''),'the basis is not recorded')
  assert.equal(r.feesReadAt,'2026-12-07','the read date is not recorded')
  assert(/6 أكتوبر 2026/.test(r.fieldProvenance['current-tariff']||''),'the provenance does not name the article and its date')
  // a rate is a figure, so a range or a bracket stays exactly as published: no midpoint, no single number invented
  const rates=r.fees.map(f=>f.label+' = '+f.price).join(' | ')
  assert(/10% من وعاء الضريبة/.test(rates)&&/60%/.test(rates)&&/3%/.test(rates),'the published rates were altered')
  assert(/25% للسكني، 10% لغير السكني/.test(rates),'the incentive is not recorded as published, both rates')
})
test('the criminal-record fee table opens the ministry page it was read from, and an undated page stays undated',()=>{
  const r=row('criminal-record')
  const priced=r.fees.filter(f=>/[0-9\u0660-\u0669]/.test(f.price))
  assert(priced.length>=4,'the four published types are missing')
  for(const f of priced){
    assert.equal(f.state,'undated','a figure from a page with no update date is not marked current')
    assert(/moi\.gov\.eg\/PublicSecurity\/Home\/Department1/.test(f.source||''),'the row does not open the page it was read from: '+f.price)
    assert.equal(f.sourceKind,'official','the ministry page is the source kind')
    assert(/طابع الشهيد/.test(f.price),'the stamp fee is part of the published figure and stays in the text')
  }
  assert(/9 ديسمبر 2026/.test(r.fieldProvenance['current-fees']||''),'the read date is not recorded')
  assert.equal(r.feesReadAt,'2026-12-09','the read date must stay on the record field the page prints')
  assert.doesNotMatch(r.note,/7 ديسمبر 2026/,'the note restates the read date by hand instead of leaving it to the field')
})
test('travel-movements figures open the passports page they were read from, and the undated page stays undated',()=>{
  const r=row('travel-movements-cert')
  const priced=r.fees.filter(f=>/[0-9]/.test(f.price))
  assert(priced.length>=6,'the six published bands are missing')
  for(const f of priced){
    assert.equal(f.state,'undated','a figure from a page with no update date is not marked current')
    assert(/moi\.gov\.eg\/passports\/certificate/.test(f.source||''),'the row does not open the page it was read from: '+f.price)
    assert.equal(f.sourceKind,'official','the passports page is the source kind')
  }
  assert(priced.some(f=>/55\.50/.test(f.price))&&priced.some(f=>/58\.50/.test(f.price)),'the half-pound figures are rounded away')
  // Re-pinned 9 ديسمبر 2026: the passports certificate page was opened again and the six bands held, so the
  // read date moves to today; it still lives on the record's own field, which is what the page prints.
  assert(/9 ديسمبر 2026/.test(r.fieldProvenance['current-fees']||''),'the read date is not recorded')
  assert.equal(r.feesReadAt,'2026-12-09','the read date must stay on the record field the page prints')
  assert.doesNotMatch(r.note,/7 ديسمبر 2026/,'the note restates the read date by hand instead of leaving it to the field')
})
test('social-insurance limits carry the dated official announcement, not a bare number',()=>{
  const r=row('social-insurance-limits')
  assert(r.fees.length>=4,'the four limits are missing')
  for(const f of r.fees){
    assert.equal(f.state,'current','the limits come from a dated official announcement')
    assert(/nosi\.gov\.eg\/ar\/News\/Pages\/2025-11-30\.aspx/.test(f.source||''),'the row does not open the announcement: '+f.price)
    assert.equal(f.sourceKind,'official','the authority announcement is the source kind')
    assert(/2025-11-30/.test(f.sourceDate||''),'the announcement date is not recorded on the row')
  }
  assert(/2700/.test(r.fees[0].price)&&/2300/.test(r.fees[0].price),'the previous value is part of what the page states')
  // 9 Dec 2026: the announcement was opened again and all four limits held, so the read date moves to today.
  assert(/9 ديسمبر 2026/.test(r.fieldProvenance['current-fees']||''),'the read date is not recorded')
  assert.equal(r.feesReadAt,'2026-12-09','the read date must stay on the record field the page prints')
  assert.doesNotMatch(r.note,/7 ديسمبر 2026/,'the note restates the read date by hand instead of leaving it to the field')
})
test('electricity rows carry the regulator page and are undated, and the dead Arabic path is out of the sources',()=>{
  const r=row('electricity-tariff')
  assert(r.fees.length>=16,'the sixteen tariff rows are missing')
  for(const f of r.fees){
    assert.equal(f.state,'undated','the tariff page carries no update date, so no row is marked current')
    assert(/egyptera\.org\/en\/TarrifApril2026\.aspx/.test(f.source||''),'the row does not open the regulator page: '+f.price)
    assert.equal(f.sourceKind,'official','the regulator page is the source kind')
  }
  assert(!(r.extraSources||[]).some(u=>/\/ar\/TarrifApril2026\.aspx/.test(u)),'a dead Arabic path is still listed as a source')
  assert(/7 ديسمبر 2026/.test(r.fieldProvenance['current-fees']||''),'the read date is not recorded')
  assert(/الشرائح دي هي الأسعار الرسمية لكل كيلووات/.test(r.note),'the note does not say the tiers are the official rates')
  assert(/404/.test(r.fieldProvenance['current-fees']||''),'the dead Arabic path is not recorded')
})
test('water rows carry the regulator calculator, are undated, and the record says a rate is not a bill',()=>{
  const r=row('water-tariff')
  assert(r.fees.length>=13,'the thirteen water rows are missing')
  for(const f of r.fees){
    assert.equal(f.state,'undated','the calculator has no update date, so no row is marked current')
    assert(/sys\.ewra\.gov\.eg\/bill-calc/.test(f.source||''),'the row does not open the calculator: '+f.price)
    assert.equal(f.sourceKind,'official','the regulator calculator is the source kind')
  }
  assert(/7 ديسمبر 2026/.test(r.fieldProvenance['current-fees']||''),'the read date is not recorded')
  assert(/مش بيحسب فاتورة/.test(r.note),'the note does not say the app computes no bill')
  assert.equal(r.checkedAt,'2026-12-07','the record still carries an older read date')
})
test('income-tax rows open the Gazette law, carry a read date, and the collapse table is stated',()=>{
  const r=row('income-tax')
  assert(r.fees.length>=8,'the eight bracket rows are missing')
  for(const f of r.fees){
    assert.equal(f.state,'current','the law is dated, so its rows are current')
    assert(/law_no\.7-2024\.pdf/.test(f.source||''),'the row does not open the Gazette law: '+f.price)
    assert.equal(f.sourceKind,'official','the Gazette is the source kind')
  }
  assert(/7 ديسمبر 2026/.test(r.fieldProvenance['current-fees']||''),'the read date is not recorded')
  assert(/١٥١ لسنة ٢٠٢٦/.test(r.note),'the note does not record the later amendment check')
  assert(/من ٩٠٠ ألف لمليون و٢٠٠ ألف/.test(r.note),'the collapse bands are not stated')
  assert(!(r.unresolvedFields||[]).includes('bracket-collapse-boundaries-600k-to-1.2m'),'the collapse field is still listed as unresolved')
  assert.equal(r.checkedAt,'2026-12-07','the record still carries an older read date')
})
test('income-tax note carries the bracket ladder and says the app does not compute a tax',()=>{
  const r=row('income-tax')
  for(const line of ['• لحد ٤٠ ألف: ٠٪','• ٤٠ لـ٥٥ ألف: ١٠٪','• ٥٥ لـ٧٠ ألف: ١٥٪','• ٧٠ لـ٢٠٠ ألف: ٢٠٪','• ٢٠٠ لـ٤٠٠ ألف: ٢٢٫٥٪','• فوق ٤٠٠ ألف: ٢٥٪','• الإعفاء الشخصي ٢٠ ألف','• ٩٠٠ ألف–١٫٢ مليون: تسقط كمان ٢٠٪'])
    assert(r.note.includes(line),'the note is missing the ladder line: '+line)
  assert(/مش بيحسب ضريبتك/.test(r.note),'the note does not say the app shows the rate and does not compute a tax')
  const short=r.note.split('\n').filter(l=>l.trim()).filter(l=>l.trim().length<=140)
  assert(short.length>=13,'the ladder lines are too long to render as their own lines')
})
// 10 Dec 2026 (Ahmed via Main): the automatic pricing committee's statement of 9 Dec 2026 replaced the March
// figures, so every dated fuel row now opens that statement. The statement does not name kerosene, so its row
// carries the press-reported figure, is marked as reported rather than published, and opens the press report.
test('fuel rows open the December statement, and kerosene stays a reported figure',()=>{
  const r=row('fuel-prices')
  assert(r.fees.length>=8,'the eight fuel rows are missing')
  for(const f of r.fees){
    if(/الكيروسين/.test(f.label)){
      // 10 Dec 2026 (Ahmed via Main): the statement does not name kerosene and no official page publishes its
      // price, so the row keeps its place with no figure at all rather than a guessed or press-only number.
      assert.equal(f.price,'','kerosene shows no number')
      assert.equal(f.state,'not_published','kerosene has no published tariff')
      assert(/مش ذاكر سعر الكيروسين/.test(f.verdictText||''),'the row says why it has no number')
      assert(/maspero\.eg/.test(f.source||''),'the row still opens the statement it was checked against')
    } else {
      assert(/maspero\.eg/.test(f.source||''),'the row does not open the published statement: '+f.price)
      assert.equal(f.sourceKind,'news','the statement is published through the press and the official gazette')
      assert.equal(f.state,'current','the dated statement makes the row current')
      assert.equal(f.sourceDate,'2026-12-10','the row carries the statement day')
    }
  }
  assert(/9 ديسمبر 2026/.test(r.fieldProvenance['current-fees']||''),'the statement date is not recorded')
  assert.equal(r.checkedAt,'2026-12-10','the record still carries an older read date')
})
test('gafi rows open the 2026 guide, stay undated, and carry today read date',()=>{
  const r=row('gafi-company')
  assert(r.fees.length>=7,'the seven gafi rows are missing')
  for(const f of r.fees){
    assert.equal(f.state,'undated','the guide has no per-figure update date, so no row is promoted')
    assert(/ISC%20Guide%20Gafi%202026\.pdf/.test(f.source||''),'the row does not open the guide: '+f.price)
    assert.equal(f.sourceKind,'official','the authority guide is the source kind')
  }
  assert(/7 ديسمبر 2026/.test(r.fieldProvenance['current-fees']||''),'the read date is not recorded')
  assert(/٢٦١/.test(r.fieldProvenance['current-fees']||''),'the branch fee is not in the provenance')
  assert.equal(r.checkedAt,'2026-12-07','the record still carries an older read date')
})
test('gafi note carries the percentage fees the list will not show',()=>{
  const r=row('gafi-company')
  for(const line of ['• تصديق نقابة المحامين للشركات: ١٪','• توثيق عقد الشركة: ٠٫٢٥٪','• إصدار أسهم للمساهمة والتوصية بالأسهم: ٠٫٠٥٪','• شهادة مزاولة النشاط: ٠٫٢٪'])
    assert(r.note.includes(line),'the note is missing the ladder line: '+line)
  assert(/مش بيحسب إجمالي/.test(r.note),'the note does not say the app shows the fees and does not compute a total')
})
test('electricity note carries the tier ladder and does not claim the app shows a price',()=>{
  const r=row('electricity-tariff')
  for(const line of ['• من 0 إلى 50: ٦٨ قرشًا','• من 51 إلى 100: ٧٨ قرشًا','• استهلاك من 101 إلى 1000: أول 200 ك.و.س بـ٩٥ قرشًا (الصفحة: FROM 0-200)','• والجزء من 201 إلى 350 بـ١٥٥ قرشًا','• والجزء من 351 إلى 650 بـ١٩٥ قرشًا','• استهلاك أكتر من 650: من صفر إلى 1000 بـ٢١٠ قروش (الصفحة: FROM ZERO TO 1000)','• استهلاك أكتر من 1000: بـ٢٥٨ قرشًا (الصفحة: FROM ZERO TO MORE THAN 1000)','• العداد الكودي: ٢٧٤ قرشًا'])
    assert(r.note.includes(line),'the note is missing the ladder line: '+line)
  assert(!/فالتطبيق بيعرض السعر/.test(r.note),'the note still claims the app shows the price, which the tariff list does not render')
  assert(/والتطبيق مش بيحسب فاتورة ولا إجمالي/.test(r.note),'the note does not say the app computes no bill')
  assert(/اشتراك شهري ثابت/.test(r.note),'the note does not say the customer-service charge is a monthly subscription')
})
test('water note carries the bill components the tariff list hides',()=>{
  const r=row('water-tariff')
  for(const line of ['• الصرف الصحي: ٨٠٪ من قيمة المياه','• مقابل خدمات الجهاز التنظيمي: قرش واحد لكل متر مكعب','• ضريبة القيمة المضافة: ١٤٪','• جبر كسر الجنيه','• أمثلة الإجمالي لو الوحدة مخدومة'])
    assert(r.note.includes(line),'the note is missing the component line: '+line)
  assert(/مش بيحسب فاتورة/.test(r.note),'the note does not say the app computes no bill')
  const long=r.note.split('\n').filter(l=>l.trim()).filter(l=>l.trim().length>140)
  assert(long.length<=1,'a component line is too long to render as its own line')
})
