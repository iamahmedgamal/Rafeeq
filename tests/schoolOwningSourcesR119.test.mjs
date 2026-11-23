import test from 'node:test'
import assert from 'node:assert/strict'
import { SCHOOLS } from '../src/data/schools.js'
import { mergeSchoolDirectory } from '../src/utils/catalogBrowse.js'
test('owning-source Horus fields replace wrong phone/address without verifying other fields',()=>{
 const row=SCHOOLS.find(s=>s.name.includes('Horus'))
 assert.equal(row.phone,'+20222725768');assert.match(row.address,/عبد الحميد لطفي/);assert.equal(row.url,'https://horusschools.com/')
 for(const k of ['phone','address','url'])assert.equal(row.fieldSources[k].checkedAt,'2026-11-23')
 assert(!row.coordinatesVerified);assert(!row.verifiedAt);assert.match(row.fees,/غير مؤكد/)
 const merged=mergeSchoolDirectory([row],[{...row,phone:'0222716974',address:'old',url:'https://egyptschools.info/',fieldSources:undefined}])[0]
 assert.equal(merged.phone,row.phone);assert.equal(merged.address,row.address);assert.equal(merged.url,row.url)
})
test('WE Cairo own branch address stays field-scoped and old support number is not verified',()=>{
 const row=SCHOOLS.find(s=>s.name==='مدرسة WE للتكنولوجيا التطبيقية بمدينة نصر')
 assert.match(row.address,/75 شارع ابن المهدي/);assert.equal(row.fieldSources.address.url,'https://we-ats.com/school-locations/')
 assert(!row.fieldSources.phone);assert(!row.coordinatesVerified);assert(!row.sourceUrl)
})
