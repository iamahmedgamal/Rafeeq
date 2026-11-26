import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {VARIANTS} from '../src/data/variants.js'
const before=JSON.parse(fs.readFileSync(new URL('../docs/government-inventory-20261126.json',import.meta.url),'utf8'))
test('government triage keeps all18 families and59 existing case identities without manufacturing record-wide checks',()=>{assert.equal(Object.keys(VARIANTS).length,18);const ids=Object.entries(VARIANTS).flatMap(([s,rows])=>rows.map(r=>s+'/'+r.id));assert.deepEqual(ids,before.cases.map(r=>r.serviceId+'/'+r.id));assert.equal(ids.length,59);for(const rows of Object.values(VARIANTS))for(const r of rows)assert.equal(r.verifiedAt,undefined)})
test('first national ID age is15 while the rest of the legacy list is explicitly not certified',()=>{const r=VARIANTS['id-card'][0];assert.equal(r.id,'first');assert.match(r.name,/15/);assert.ok(!r.name.includes('16'));assert.ok(r.note.includes('تأكيد للسن فقط'));assert.ok(r.note.includes('باقي القائمة من دليل قديم غير متحقق'))})
test('17 identified legacy cases do not borrow verification from their base service',()=>{const rows=JSON.parse(fs.readFileSync(new URL('../docs/government-triage-cases-20261126.json',import.meta.url),'utf8'));assert.equal(rows.length,17);for(const[s,id]of rows){const r=VARIANTS[s].find(r=>r.id===id);assert.ok(r.note.includes('وجود مصدر للخدمة الأساسية لا يؤكد تفاصيل الحالة'));assert.ok(r.note.includes('غير متحقق حاليًا'));assert.ok(!r.goto)}})

test('ration family join is not presented as unrestricted newborn or first registration',()=>{const r=VARIANTS['ration-card'].find(r=>r.id==='add');assert.ok(!r.name.includes('إضافة مولود'));assert.ok(r.steps.some(x=>x.includes('مسجلين ببطاقات أخرى')));assert.ok(r.steps.some(x=>x.includes('لم نختبر حسابًا')));assert.ok(r.note.includes('وصف الصفحة أوسع من شروطها'));assert.ok(r.note.includes('digital.gov.eg'))})
