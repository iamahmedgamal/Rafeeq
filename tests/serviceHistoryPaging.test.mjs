import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminServices.jsx',import.meta.url),'utf8')
test('service per-record versions continue via shared identity cursor without truncation',()=>{
 assert.ok(source.includes("collectionName:'serviceVersions',field:'serviceId',target:row.id"))
 assert.ok(source.includes('after:append?history?.cursor:null'))
 assert.ok(source.includes('mergeVersionEntries('))
 assert.ok(source.includes('finally{historyLock.current=false}'))
 assert.ok(source.includes('النتائج السابقة والمؤشر محفوظين'))
 assert.ok(source.includes('تحميل 50 نسخة إضافية للخدمة'))
 assert.ok(!source.includes('limit(101)'))
})
