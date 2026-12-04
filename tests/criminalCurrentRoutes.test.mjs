import test from 'node:test'
import assert from 'node:assert/strict'
import {BUILTIN} from '../src/data/services.js'
import {VARIANTS} from '../src/data/variants.js'
import {getServiceGovernance} from '../src/data/governance.js'
test('criminal public guidance separates the read online terms and the documented in-person list from the still-open items',()=>{
 const s=BUILTIN.find(x=>x.id==='criminal-record'),v=VARIANTS['criminal-record'];assert.equal(s.checkedAt,'2026-12-04');assert.ok(s.sourceUrl.startsWith('https://digital.gov.eg/categories/terms/'));assert.ok(s.checkedFields.includes('online-public-terms'));assert.ok(s.checkedFields.includes('published-in-person-documents'));assert.ok(!s.unresolvedFields.includes('fees'));assert.ok(!s.docs.concat(s.steps).some(x=>/220|24 ساعة|من غير صورة/.test(x)));assert.ok(s.steps.some(x=>/مش مدة توصيل مضمونة/.test(x)));for(const row of [s,...v])for(const f of row.fees)assert.ok(['unconfirmed','undated'].includes(f.state));assert.ok(v.find(x=>x.id==='work').docs.some(x=>/الرقم القومي/.test(x)));assert.ok(v.find(x=>x.id==='work-online').steps.some(x=>/داخل مصر/.test(x)));const g=getServiceGovernance(s.id);assert.equal(g.feeType,'unconfirmed');assert.equal(g.lastVerified,null);assert.equal(g.status,'needs-review')
})
