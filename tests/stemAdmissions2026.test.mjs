import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {STEM_2026_GUIDE as guide} from '../src/data/stemAdmissions.js'
import {EDUCATION_GUIDE} from '../src/data/schools.js'
test('official STEM circular summary is explicitly a past cycle, not admission guarantee or current opening',()=>{
 assert.equal(guide.cycle,'2026/2027');assert.equal(guide.sourceUrl,'https://exls.emis.gov.eg/stem.pdf')
 for(const value of ['260 من 280','92.8%','مش ضمان قبول','ولا شروط الدورة الجاية','غير متاحة'])assert(guide.summary.includes(value))
 const text=guide.points.join(' ');for(const value of ['400','مش إجمالي تكلفة','20%','مواعيد سابقة','مستندات إضافية','عين شمس'])assert(text.includes(value))
})
test('wizard and shared education guide use the same dated STEM source, without old unread claim',()=>{
 const row=EDUCATION_GUIDE.find(g=>g.id==='stem-tech');assert.equal(row.points[0],guide.summary);assert.equal(row.url,guide.sourceUrl)
 const ui=readFileSync('src/components/Schools.jsx','utf8');assert.match(readFileSync('src/data/schoolFlows.js','utf8'),/STEM_2026_GUIDE.summary/);assert.match(ui,/stem-cycle-evidence/);assert(!ui.includes('ملف الشروط ما اتقراش كامل'))
 assert(row.points.at(-1).includes('غير مؤكدة'))
})
