import test from 'node:test'
import assert from 'node:assert/strict'
import {SCHOOLS} from '../src/data/schools.js'
import {mergeSchoolDirectory} from '../src/utils/catalogBrowse.js'
test('four school contact corrections remain campus-specific and field-scoped',()=>{
 const rows=[['مدرسة المتفوقين STEM الإسماعيلية','+20643119610','قوات الأمن'],['مدرسة القاهرة الدولية الحديثة (CMIS)','+201001781924','التجمع الأول'],['كلية سان مارك بالإسكندرية','+2035974322','بورسعيد']]
 for(const [name,phone,address]of rows){const r=SCHOOLS.find(x=>x.name===name);assert.equal(r.phone,phone);assert(r.address.includes(address));assert(r.fieldSources.phone);assert(r.fieldSources.address);assert(!r.coordinatesVerified);assert(!r.sourceUrl);const m=mergeSchoolDirectory([r],[{name:r.name,area:r.area,address:'old',phone:'old'}])[0];assert.equal(m.phone,phone);assert.equal(m.address,r.address)}
 const h=SCHOOLS.find(x=>x.name==='مدرسة ليسيه الحرية بالمعادي');assert(h.address.includes('13 شارع 87'));assert(!h.fieldSources.phone);assert.equal(h.phone,'+20223581200')
})
test('similarly named unbound campuses are not merged from search results',()=>{
 assert(SCHOOLS.find(x=>x.name.includes('NGIS')).address.includes('التوسعات الشمالية'))
 assert(SCHOOLS.find(x=>x.name.includes('Eagles')).address==='الجيزة، مصر')
 assert(SCHOOLS.find(x=>x.name.includes('Cairo International School')).address.includes('حدائق الأهرام'))
})
