import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const s=readFileSync('src/admin/AdminSchools.jsx','utf8'),admin=readFileSync('src/Admin.jsx','utf8')
test('actual dashboard Schools route uses paged server-backed school manager',()=>{assert.match(admin,/<AdminSchools canEdit=/);assert(!admin.includes('setSchoolsList'));assert.match(s,/getDocsFromServer\(q\)/);assert.match(s,/orderBy\('__name__'\)/);assert.match(s,/startAfter\(cursor\)/);assert.match(s,/limit\(101\)/);assert.match(s,/slice\(0,100\)/)})
test('school removal compares full fresh source and atomically retains exact-target audit',()=>{assert.match(s,/runTransaction/);assert.match(s,/sameService\(fresh.data\(\),picked.data\)/);assert.match(s,/tx.delete\(ref\)/);assert.match(s,/tx.set\(doc\(collection\(db,'auditLog'\)\)/);assert.match(s,/action:'school_override_remove',target:picked.id/);assert.match(s,/confirmDisabled=\{busy\|\|!!error\|\|state!=='ready'\}/)})
test('school manager labels source boundary and partial search rather than complete catalog deletion',()=>{for(const text of ['البحث في السجلات المحمّلة فقط','مش إخفاء شامل','قراءة المدارس فشلت','سجل التدقيق'])assert(s.includes(text));assert.match(s,/useAdminDraftProtection\(!!editing,busy\)/)})
