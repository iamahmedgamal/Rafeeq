import test from 'node:test'
import assert from 'node:assert/strict'
import {SCHOOLS} from '../src/data/schools.js'
import {mergeSchoolDirectory} from '../src/utils/catalogBrowse.js'
test('seven EJS campus addresses bind exact ministry branch rows without promoting phone or coordinates',()=>{
 const rows=SCHOOLS.filter(s=>s.fieldSources?.address?.url==='https://ejs4students.moe.gov.eg/programs/')
 assert.equal(rows.length,7)
 for(const r of rows){assert.equal(r.fieldSources.address.checkedAt,'2026-11-23');assert(!r.fieldSources.phone);assert(!r.coordinatesVerified);const m=mergeSchoolDirectory([r],[{name:r.name,area:r.area,address:'old',url:'https://example.test'}])[0];assert.equal(m.address,r.address);assert.equal(m.url,r.url)}
 assert(rows.find(s=>s.name.includes('ببنها')).address.includes('الجزء الجنوبي'))
 assert(rows.find(s=>s.name.includes('حدائق أكتوبر')).address.includes('دهشور'))
 assert(rows.find(s=>s.name.includes('التجمع الخامس')).address.includes('جاردينيا'))
})
test('unresolved EJS branches are not forced into matching campus identities',()=>{
 for(const name of ['المدرسة المصرية اليابانية بزهراء مدينة نصر (EJS Nasr City)','المدرسة المصرية اليابانية بالسويس (عتاقة)'])assert(!SCHOOLS.find(s=>s.name===name).fieldSources)
})
test('Victoria Alexandria school network contact does not borrow Maadi identity or verify pins',()=>{
 const r=SCHOOLS.find(s=>s.name==='مدرسة فيكتوريا كوليدج بالإسكندرية');assert.equal(r.phone,'+201220624563');assert.match(r.address,/8 شارع الميثاق/);assert.equal(r.fieldSources.phone.url,'https://gani.edu.eg/schools/1774532549019');assert(!r.coordinatesVerified)
})
test('Banha reviewed area and address survive the actual legacy area cache without a duplicate',()=>{
 const r=SCHOOLS.find(s=>s.name==='المدرسة المصرية اليابانية ببنها');const old={name:r.name,area:'القليوبية · بنها (الرملة)',address:'قرية الرملة، بنها، القليوبية',url:'https://ejs4students.moe.gov.eg/'};
 const reverse=mergeSchoolDirectory([old],[r]);assert.equal(reverse.length,1);assert.equal(reverse[0].area,r.area);
 const rows=mergeSchoolDirectory([r],[old]);assert.equal(rows.length,1);assert.equal(rows[0].area,'القليوبية · بنها');assert.equal(rows[0].address,r.address);assert.equal(rows[0].fieldSources.area.url,'https://ejs4students.moe.gov.eg/programs/');
 const other={...old,area:'القليوبية · الخانكة'};assert.equal(mergeSchoolDirectory([r],[other]).length,2)
})
