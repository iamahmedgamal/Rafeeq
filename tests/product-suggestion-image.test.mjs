import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../src/components/ProductsDirectory.jsx',import.meta.url),'utf8')
test('suggestion uses bounded image preparer and submission lock',()=>{
  assert.match(source,/prepareProductImage\(picked,\{signal:controller.signal\}\)/)
  assert.match(source,/if\(suggestLock.current\|\|suggestImageBusy\|\|suggestRequest.current\)return/)
  assert.match(source,/suggestLock.current=true;setBusy\(true\)/)
  assert.match(source,/suggestLock.current=false;setBusy\(false\)/)
  assert.doesNotMatch(source,/function compressProductThumb/)
})
test('suggestion fences cancellation and unmount, leaves previous image on failure',()=>{
  assert.match(source,/suggestEpoch.current\+\+;suggestRequest.current\?\.abort/)
  assert.match(source,/if\(epoch!==suggestEpoch.current\)return/)
  assert.match(source,/cancelSuggestImage\(\);setShowSuggest\(false\);setSuggestTarget\(null\);setSuggestDirty\(false\); setSuggestImg\(''\)/)
  assert.match(source,/type="submit" disabled=\{busy\|\|suggestImageBusy\}/)
})
