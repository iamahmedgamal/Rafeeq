import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('explicit inactive response blocks initial and pagination fallback, both read paths browse bundled data',()=>{
 const s=read('src/components/ProductsDirectory.jsx')
 assert.match(s,/'section_inactive':'section-inactive'/);assert.match(s,/if\(state==='inactive'\)return/)
 assert.match(s,/catch\(error\)\{if\(termRef.current===requestKey\)\{if\(error.code==='section-inactive'\)/)
 assert.doesNotMatch(s,/if\(!browsing\|\|browseFallback/)
 assert.match(s,/setCatalogLimit\(25\)/)
})
test('radio cancels connecting attempt without stale native completion issuing global stop',()=>{
 const s=read('src/components/Worship.jsx');assert.match(s,/\(radioConnectingRef.current \|\| radioUnknown\) && forceIdx === null/)
 assert.doesNotMatch(s,/if \(!current\(\)\) \{ if \(!radioConnectingRef.current\) syncMediaPlaybackNotif\(false\)/)
 assert.match(s,/const command = syncMediaPlaybackNotif\(true,[\s\S]*?await Promise\.race\([\s\S]*?if \(!current\(\)\) return/)
 assert.doesNotMatch(read('src/firebase.js'),/persistentSingleTabManager/)
})
