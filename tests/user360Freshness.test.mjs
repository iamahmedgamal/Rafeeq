import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8')
test('all User360 entry points default to fresh server source and late/account-stale reads are fenced',()=>{
 const open=source.slice(source.indexOf('const openUser360=async'),source.indexOf('const changeUserSubscription='))
 assert.match(open,/getDocFromServer/);assert.match(open,/\['users','communityProfiles','subscriptions'\]/);assert.match(open,/epoch!==u360OpenEpoch.current/);assert.match(open,/auth.currentUser\?\.uid!==accountUid/);assert.doesNotMatch(open,/d\.users|d\.cProfs/);assert.match(open,/if\(user360\)/)
})
test('User360 missing community source stays unknown and linked metrics stay sample-scoped',()=>{
 assert.ok(source.includes('مفيش ملف مجتمع في القراءة دي. الباقة والنقاط والتوثيق غير معروفين'));assert.ok(source.includes("user360.cp?.points??at('مش معروفة')"));/* missing points say they are unknown; the exact word may change, a bare dash may not */assert.doesNotMatch(source,/user360\.cp\?\.points\?\?'—'/);assert.ok(source.includes('دعوات مطابقة في العينة'));assert.ok(source.includes('الأرقام المرتبطة أدناه من العينات الموضحة'));assert.ok(source.includes('إعادة قراءة الملف من الخادم هتستبدل مسودة الملف الحالية'))
})
