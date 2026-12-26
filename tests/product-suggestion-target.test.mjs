import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const s=readFileSync(new URL('../src/components/ProductsDirectory.jsx',import.meta.url),'utf8')
test('suggestion captures target once instead of binding hidden id to changing visible list',()=>{
 assert.match(s,/setSuggestTarget\(\{productId:/)
 assert.match(s,/name="productId" value=\{suggestTarget\?\.productId\|\|''\}/)
 assert.match(s,/defaultValue=\{suggestTarget\?\.name\|\|''\}/)
 assert.match(s,/defaultValue=\{suggestTarget\?\.gtin\|\|''\}/)
 // The source field is optional only if the user supplies a valid barcode:
 // the server validates the either/or rule instead of HTML forcing a link.
 assert.doesNotMatch(s,/name="source"[^>]*required=/)
 assert.match(s,/اكتب رابط HTTPS أو باركود صحيح/)
 const server=readFileSync(new URL('../server/_products.js', import.meta.url),'utf8')
 assert.match(server,/\(!source && !gtin\)/)
 assert.match(s,/productId:suggestTarget\?\.productId\|\|''/)
 assert.doesNotMatch(s,/value=\{visible.length===1\?visible\[0\].id/)
})
test('suggestion discard is explicit and resets fields only after accepted close or successful send',()=>{
 assert.match(s,/suggestDirty\|\|suggestImg\|\|suggestImageBusy/)
 assert.match(s,/askConfirm\(\{message:tr\('فيه اقتراح/)
 assert.match(s,/setSuggestTarget\(null\);setSuggestDirty\(false\)/)
 assert.match(s,/onChange=\{\(\)=>setSuggestDirty\(true\)\}/)
})
