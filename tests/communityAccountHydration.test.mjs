import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('src/components/Community.jsx','utf8')
test('account profile and admin reads fence late results against live scope and cleanup',()=>{
 const block=source.slice(source.indexOf('let active = true'),source.indexOf('const loadFeed'))
 assert.match(block,/active && savedState.current === scope && auth.currentUser\?\.uid === user\?\.uid/)
 assert.match(block,/if \(current\(\)\) setIsAdminUser/)
 assert.match(block,/if \(!current\(\)\) return/)
 assert.match(block,/active = false/)
 assert.match(source,/setProfile\(null\); setIsAdminUser\(false\); setLiveProfiles\(\{\}\); setMyVotes\(\{\}\)/)
 assert.match(source,/valid.length && savedState.current === scope/)
})
