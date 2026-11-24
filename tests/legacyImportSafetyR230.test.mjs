import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {AUTOMATION_JOBS} from '../src/utils/automationJobs.js'
test('general settings import paths use reviewed catalog instead of unreviewed batch with invented provenance',()=>{
 const s=fs.readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8'),catalog=fs.readFileSync(new URL('../src/admin/AdminCatalogImport.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(s,/writeCatalogBatch|applyJsonPatch|importCatalog|verifiedAt:today\(\)/)
 assert.match(s,/فتح استيراد ومراجعة الدليل/);assert.match(catalog,/JSON للمراجعة/);assert.match(catalog,/preview\(new File/);assert.match(catalog,/catalog_preview/)
})
test('automation labels do not promise unimplemented live health or daily alerts',()=>{
 assert.match(AUTOMATION_JOBS.find(j=>j.id==='system_health').description,/إعدادات.*فقط/)
 assert.match(AUTOMATION_JOBS.find(j=>j.id==='ai_usage_monitor').description,/مفيش تنبيه/)
})
