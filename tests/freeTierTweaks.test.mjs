import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const community = fs.readFileSync(new URL('../src/components/Community.jsx', import.meta.url), 'utf8')
const ai = fs.readFileSync(new URL('../api/ai.js', import.meta.url), 'utf8')

test('presence heartbeat runs every 10 minutes and only while the app is visible', () => {
  assert.ok(app.includes('setInterval(tick,600000)'))
  assert.ok(app.includes("document.visibilityState!=='hidden'"))
  assert.ok(!app.includes('setInterval(ping,60000)'))
})

test('community feed reads 10 posts and skips the bookmarks query when the user has none', () => {
  assert.ok(community.includes('limit(10))'))
  assert.ok(community.includes('snap.docs.length===10'))
  assert.ok(community.includes('hasBookmarks.current'))
  assert.ok(community.includes("where('uid', '==', user.uid), limit(1)"))
})

test('Ask Rafeeq caches the services context instead of reading 60 docs per question', () => {
  assert.ok(ai.includes('SERVICES_CTX_CACHE'))
  assert.ok(ai.includes('30 * 60 * 1000'))
})
