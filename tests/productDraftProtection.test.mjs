import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const s=fs.readFileSync(new URL('../src/admin/AdminProducts.jsx',import.meta.url),'utf8')
test('product draft criteria and batch are protected from refresh selection and tab changes',()=>{
 assert.match(s,/useAdminDraftProtection\(dirty,busy\)/);assert.match(s,/JSON.stringify\(draft\)!==JSON.stringify\(draftBase\)/);assert.match(s,/!!batchText.trim\(\)/);assert.match(s,/JSON.stringify\(candidateCriteria\)!==JSON.stringify/)
 assert.match(s,/setDraftBase\(record\)/);assert.match(s,/if\(!\(await abandon\(\)\)\)return/);assert.match(s,/if\(await abandon\(\)\)pick\(productLookupRecord\(/)
 assert.match(s,/تستبدل مسودة الدفعة/)
})
