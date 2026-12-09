import test from 'node:test'
import assert from 'node:assert/strict'
import {BUILTIN} from '../src/data/services.js'
import {VARIANTS} from '../src/data/variants.js'
import {getServiceGovernance} from '../src/data/governance.js'
test('criminal public guidance separates the read online terms and the documented in-person list from the still-open items',()=>{
 const s=BUILTIN.find(x=>x.id==='criminal-record'),v=VARIANTS['criminal-record'];// Re-pinned 9 ديسمبر 2026: the ministry page was read again that day and its own table, 220 site count and
 // 24-hour completion are now verified facts on the screen, so they are asserted below instead of banned.
 assert.equal(s.checkedAt,'2026-12-09');assert.ok(s.sourceUrl.startsWith('https://digital.gov.eg/categories/terms/'));assert.ok(s.checkedFields.includes('online-public-terms'));assert.ok(s.checkedFields.includes('published-in-person-documents'));assert.ok(!s.unresolvedFields.includes('fees'));assert.ok(s.steps.some(x=>/220/.test(x))&&s.steps.some(x=>/24 ساعة/.test(x)),'the ministry page\'s own 220 sites and 24 hours are on the screen now that the page is the source');assert.ok(!s.docs.concat(s.steps).some(x=>/من غير صورة/.test(x)));assert.ok(s.steps.some(x=>/مش مدة توصيل مضمونة/.test(x)));for(const row of [s,...v])for(const f of row.fees)assert.ok(['unconfirmed','undated'].includes(f.state));assert.ok(v.find(x=>x.id==='work').docs.some(x=>/الرقم القومي/.test(x)));assert.ok(v.find(x=>x.id==='work-online').steps.some(x=>/داخل مصر/.test(x)));const g=getServiceGovernance(s.id);assert.equal(g.feeType,'undated');assert.equal(g.lastVerified,null);assert.equal(g.status,'needs-review')
})
