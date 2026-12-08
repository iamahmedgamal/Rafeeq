import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { VISA_GUIDES } from '../src/data/visaGuides.js'
test('official Wafid options remain alternatives, separate from unknown clinic and visa totals',()=>{
 const sa=VISA_GUIDES.find(g=>g.id==='sa'),work=sa.types.find(t=>t.id==='work'),fees=work.costs.filter(c=>c.kind==='appointment')
 assert.equal(fees.length,2);assert.ok(fees[0].amount.includes('10'));assert.ok(fees[1].amount.includes('25'))
 const total=work.costs.find(c=>c.label==='الإجمالي');assert.ok(total&&total.amount.includes('سعر الفحص'));assert.ok(!work.costs.some(c=>c.amount==='غير متاح'),'no bare unknown placeholder')
 assert.equal(new URL(sa.sources.find(s=>s.id==='wafid-list').url).hostname,'wafid.com');assert.equal(sa.medicalCenters.length,42)
 assert.equal(new Set(sa.medicalCenters.map(m=>JSON.stringify([m.name,m.city,m.address]))).size,42)
 const corrected=sa.medicalCenters.find(m=>m.name.toLowerCase().replace(/[^a-z]/g,'')==='alsafahospital');assert.ok(corrected.address.startsWith('5 '))
 const ui=fs.readFileSync(new URL('../src/components/VisaGuide.jsx',import.meta.url),'utf8');assert.ok(ui.includes('m.addressNote'));assert.ok(!ui.includes('فالقائمة للمعرفة مش للاختيار'))
})
