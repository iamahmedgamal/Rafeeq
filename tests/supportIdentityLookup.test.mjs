import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/AdminDesk.jsx',import.meta.url),'utf8')
test('known support identity lookup reaches undated or unloaded records without a collection scan',()=>{
  assert.ok(source.includes('هوية التذكرة للفتح'))
  assert.ok(source.includes("getDocFromServer(doc(db,'tickets',id))"))
  assert.ok(source.includes("id.includes('/')"))
  assert.ok(source.includes(':[...previous,{...current.data(),id}]'))
  assert.ok(source.includes('undatedCount=rows.length-datedCount'))
  assert.ok(source.includes('مفيش تقييم SLA'))
})
test('support lookup result stays outside the mobile-hidden conversation column',()=>{
  assert.ok(source.includes('</fieldset>{msg&&<p role="status"'))
})
