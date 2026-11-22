import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isValidIsoDate } from '../src/utils/dataValidation.js'
import { normalizeSiteContent, siteTrainDraftIssues } from '../src/utils/siteContent.js'
test('content source dates reject nonexistent calendar days',()=>{
 for(const day of ['2026-02-31','2026-04-31','2025-02-29','2026-13-01','not-a-date'])assert.equal(isValidIsoDate(day),false)
 assert.equal(isValidIsoDate('2024-02-29'),true)
 assert.deepEqual(normalizeSiteContent({trainNotes:{'1':{note:'Local test',reviewedAt:'2026-02-31'}}}).trainNotes,{})
})
test('content draft cannot silently discard a source, duplicate train row or note without a train',()=>{
 const notes=[{no:'1',source:'http://example.test',note:'Test'},{no:' 1 ',source:''},{no:'',note:'Unsaved note'}, {no:'',note:'',source:'',reviewedAt:''}]
 assert.deepEqual(siteTrainDraftIssues(notes).map(row=>row.code),['invalid-source','duplicate-number','missing-number'])
 assert.deepEqual(siteTrainDraftIssues([{no:'12',source:'https://example.test/source'}]),[])
})
test('both content editors preserve post-save feedback and app content exposes a retry',()=>{
 for(const file of ['AdminSiteContent.jsx','AdminAppContent.jsx']){
  const source=readFileSync('src/admin/'+file,'utf8')
  assert.match(source,/preserveMessage = false/);assert.match(source,/load\(\{ preserveMessage: true \}\)/)
 }
 assert.match(readFileSync('src/admin/AdminAppContent.jsx','utf8'),/إعادة تحميل المحتوى/)
})
