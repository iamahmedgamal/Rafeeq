import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_BUSES} from '../src/data/transit.js'
const get=no=>PUBLIC_BUSES.find(x=>x.no==='نقل جماعي '+no)

// The March 2026 tariff expired on 9-10 December 2026 and the owner's rule is that an old number is worse than no
// number, so these rows now carry no fare at all. The assertion is the absence of the field, not "not the old string":
// a fare reintroduced later fails here, and the row keeps the document and page it came from.
const ROUTES_DOCUMENT = 'https://www.cairo.gov.eg/media/m4iicmrn/nakl_gama3y.pdf'
const assertNoFare = r => {
  assert.equal(Object.prototype.hasOwnProperty.call(r, 'fare'), false, `row ${r.no} carries a fare`)
  assert.equal(r.source, ROUTES_DOCUMENT, `row ${r.no} lost its source document`)
}
test('ten exact collective family route corrections retain source page/date and no fare upgrade',()=>{for(const no of ['4','7','10','13','49','50','51','52','53','57']){const r=get(no);assert.equal(r.source,'https://www.cairo.gov.eg/media/m4iicmrn/nakl_gama3y.pdf');assert.equal(r.sourceDocumentDate,'2026-03-12');assert.equal(r.reviewedAt,'2026-11-22');assert.equal(r.currentOperationConfirmed,false);assert.equal(r.fareVerifiedAt,undefined);assert.ok(r.sourcePage>=1&&r.sourcePage<=9)}assert.equal(get('4').from,'الهايكستب');assert.ok(get('7').route.includes('شيخون'));assert.ok(get('10').route.includes('عرابي'));assert.ok(get('13').route.includes('صبحي حسين'));assert.equal(get('49').from,'زنين');assert.equal(get('50').from,'زنين');assert.ok(get('50').route.includes('كوبري الفطيم'));assert.equal(get('51').to,'زنين');assert.ok(get('52').route.includes('زنين'));assert.ok(get('53').route.includes('زنين'));assert.ok(get('57').route.includes('زنين'))})
// 626 moved to 638: 13 rows added and one duplicate dropped across the Cairo and Giza collective corrections.
// Corridor 910 was merged into 912 because the 2021 and 2025 editions printed the same route twice, removed rather than hidden.
test('96 Cairo and Giza dated route additions do not invent current operations, fares, pins or schedules',()=>{const rows=PUBLIC_BUSES.filter(x=>x.id?.startsWith('cairo_collective_'));assert.equal(rows.length,96);assert.ok(PUBLIC_BUSES.length>=637,`bus rows dropped to ${PUBLIC_BUSES.length}`);assert.equal(new Set(rows.map(x=>x.id)).size,96);for(const r of rows){assert.equal(r.currentOperationConfirmed,false);assertNoFare(r);assert.equal(r.lat,undefined);assert.equal(r.dep,undefined);assert.equal(r.schedule,undefined);assert.equal(r.sourceDocumentDate,'2026-03-12');assert.ok(r.route.includes(r.from));assert.ok(r.route.includes(r.to));assert.equal(PUBLIC_BUSES.filter(x=>x.no===r.no).length,1)}assert.equal(get('G1').from,'حدائق أكتوبر');assert.equal(get('G2').from,'حدائق أكتوبر');assert.equal(get('2001').to,'غرب شبرا الخيمة');assert.equal(get('2002').to,'هضبة الهرم');assert.equal(get('74').reviewedAt,'2026-11-26');assertNoFare(get('74'))})
test('unbound operator route conflicts are not silently merged by number',()=>{
  assert.equal(PUBLIC_BUSES.filter(x=>x.no==='M7').length,1)
  // 15 December 2026: the five M lines kept their numbers but their routes were wrong, so the published corridor
  // replaced them and the old route is kept in routePrevious. The assertion follows the correction instead of
  // pinning the corridor that was never published.
  const m7=PUBLIC_BUSES.find(x=>x.no==='M7')
  assert.ok(m7.route.includes('حدائق الأهرام'))
  assert.ok(m7.routePrevious.includes('الرحاب'))
  assert.equal(m7.sources.length,3)
  assert.equal(PUBLIC_BUSES.find(x=>x.no==='M10').sourceDocumentDate,undefined)
})

test('page-eight airport, Giza and October references keep explicit source date without current fare claims',()=>{for(const no of ['333','380','381','404','421','424','505','555','606','700','701','702','705','706','707','755']){const r=get(no);assert.equal(r.sourcePage,8);assert.equal(r.sourceDocumentDate,'2026-03-12');assert.equal(r.currentOperationConfirmed,false);assertNoFare(r);assert.equal(r.fareVerifiedAt,undefined);assert.equal(PUBLIC_BUSES.filter(x=>x.no===r.no).length,1)}assert.equal(get('606').from,'البراجيل');assert.ok(get('606').route.includes('محطة قطارات بشتيل'));assert.equal(get('381').from,'مطار القاهرة');assert.equal(get('700').to,'الحي السادس بمدينة 6 أكتوبر');assert.equal(get('701').to,'مطار القاهرة');assert.equal(get('707').to,'ميدان الجيزة')})

test('twelve additional page2 and page6 routes preserve the dated owning reference and operator namespace',()=>{for(const no of ['37','44','45','46','153','162','165','203','210','211','212','219']){const r=get(no);assert.equal(r.currentOperationConfirmed,false);assertNoFare(r);assert.equal(r.sourceDocumentDate,'2026-03-12');assert.equal(r.reviewedAt,'2026-11-23');assert.ok([2,6].includes(r.sourcePage));assert.equal(PUBLIC_BUSES.filter(x=>x.no===r.no).length,1)}assert.equal(get('219').to,'موقف السلام النموذجي');assert.equal(get('212').from,'كفر طهرمس');assert.ok(get('44').to.includes('الهايكستب'));assert.equal(get('46').to,'الجيزة موتسيان')})

test('eight further Giza-crossing references retain page provenance and no new wallet-bearing claims',()=>{for(const no of ['85','90','113','119','121','125','132','329']){const r=get(no);assert.equal(r.currentOperationConfirmed,false);assertNoFare(r);assert.equal(r.sourceDocumentDate,'2026-03-12');assert.equal(r.reviewedAt,'2026-11-23');assert.ok([4,5,7].includes(r.sourcePage));assert.equal(PUBLIC_BUSES.filter(x=>x.no===r.no).length,1)}assert.equal(get('119').from,'بشتيل');assert.equal(get('125').from,'ميدان لبنان');assert.equal(get('113').to,'إمبابة');assert.equal(get('329').to,'بولاق الدكرور')})

// The March 2026 tariff expired on 9-10 December 2026. The first patch cleared 130 rows and left 13 behind; the owner's
// rule is that an old number is worse than no number, so those 13 went with them. This asserts the whole file, not the
// 96-row sample above: no row anywhere may still print the expired string, and no row dated from that document may
// carry any fare at all. Rows dated 2025-10-20 are a different document and are deliberately not in scope.
test('the expired March 2026 collective fare is gone from every row, not from 130 of them',()=>{
  const MARCH='19 ج.م عادي / 25 ج.م مكيف (وثيقة محافظة القاهرة 2026)'
  assert.equal(PUBLIC_BUSES.filter(r=>r.fare===MARCH).length,0)
  assert.equal(PUBLIC_BUSES.filter(r=>r.sourceDocumentDate==='2026-03-12'&&Object.prototype.hasOwnProperty.call(r,'fare')).length,0)
  assert.equal(PUBLIC_BUSES.filter(r=>r.sourceDocumentDate==='2026-03-12').length,146)
  assert.ok(PUBLIC_BUSES.length>=637,`bus rows dropped to ${PUBLIC_BUSES.length}`)
})
