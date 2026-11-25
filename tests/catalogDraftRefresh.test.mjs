import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
for(const name of['AdminFamilyGuides','AdminTransitRecords'])test(name+' refresh discards only after confirmed replacement and freezes draft while pending',()=>{
 const s=fs.readFileSync(new URL('../src/admin/'+name+'.jsx',import.meta.url),'utf8')
 assert.match(s,/const abandon=\(\)=>!lock.current&&!busy&&state!=='loading'/)
 assert.match(s,/if\(lock.current\|\|!append&&!abandon\(\)\)return/)
 assert.match(s,/setState\('ready'\);failedRequest.current=null;if\(!append\)\{setEditing\(null\);setForm\(null\)\}/)
 assert.doesNotMatch(s,/setEditing\(null\);setForm\(null\);load\(false\)/)
 assert.match(s,/useAdminDraftProtection\(dirty\|\|historyReview,busy\|\|state==='loading'\)/)
 assert.match(s,/disabled=\{historyReview\|\|busy\|\|state==='loading'\|\|!!review\} className="my-4/)
})
