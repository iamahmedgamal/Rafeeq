import test from 'node:test';import assert from 'node:assert/strict';
import {VISA_GUIDES} from '../src/data/visaGuides.js';import{EMBASSIES}from'../src/data/abroad.js';import{EMBASSY_CHECKS}from'../src/data/embassyChecks.js';
const country=id=>VISA_GUIDES.find(c=>c.id===id),kind=(c,id)=>country(c).types.find(t=>t.id===id);
test('Saudi new sponsor and employer steps are separate from unknown applicant totals',()=>{
 assert(kind('sa','family').eligibility.src.includes('mofa-family-conditions'));assert(kind('sa','work').steps[0].src.includes('hrsd-visa'));const workTotal=kind('sa','work').costs.find(x=>x.label==='الإجمالي');assert.ok(workTotal&&workTotal.amount.includes('مش مؤكد'));assert.ok(kind('sa','work').costs.filter(x=>x.unknown).every(x=>x.amount&&x.amount!=='غير متاح'),'unknown rows carry a sentence, never the bare word');
 const cost=kind('sa','tourist').costs;assert.equal(cost.length,1,'one line, not a stack of unknowns');assert(!cost[0].unknown);assert(cost[0].amount.startsWith('300 ريال سعودي'));assert(cost[0].amount.includes('مش مؤكدة عندنا'));assert(!cost.some(x=>x.kind==='total'),'no row claims a total');
});
test('Umrah directory query is not an endorsement and1447 reference is not current-season verification',()=>{
 assert(kind('sa','umrah').where.some(x=>x.src.includes('nusuk-agent-query')));assert(kind('sa','umrah').where.some(x=>x.src.includes('egypt-umrah-companies')));const old=country('sa').sources.find(s=>s.id==='moh-umrah-1447');assert.equal(old.currentSeasonVerified,false);assert.equal(old.season,'1447H (2026)');assert(kind('sa','umrah').medical.text.includes('1448'));
});
test('Dubai exam package is working-hours source-specific extra, not a visa total',()=>{
 for(const id of ['work','student']){const row=kind('ae',id),price=row.costs.find(c=>c.src?.includes('dubaihealth-packages'));assert.equal(price.kind,'extra');assert.equal(price.amount,'270 درهمًا إماراتيًا');assert(price.note.includes('24 ساعة عمل'));assert(price.note.includes('الضريبة'));assert(row.medical.src.includes('dubaihealth-exam'));}
});
test('Turkish contact gap closed without inventing appointment mechanism or fees',()=>{
 const row=kind('tr','work');assert(row.where[0].src.includes('cairo-mission'));assert.equal(row.contact.phone,'+20227978400');assert.equal(row.contact.email,'embassy.cairo@mfa.gov.tr');assert.equal(row.costs.length,1);assert.ok(row.costs[0].amount.includes('مش مؤكدة'));assert.ok(row.costs[0].unknown===true&&row.costs[0].amount!=='غير متاح','unpublished fee stays flagged unknown with its sentence');
});
test('Manama official field match does not verify inherited coordinates or hours',()=>{
 const row=EMBASSIES.find(x=>x.cityEn==='Manama');assert(row.address.includes('الماحوز'));assert.equal(row.phone,'+97317720005');assert.equal(EMBASSY_CHECKS.Manama.status,'matched');assert(EMBASSY_CHECKS.Manama.hideMap);assert(EMBASSY_CHECKS.Manama.hoursUnverified);
});
