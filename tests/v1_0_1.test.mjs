import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('v1.0.1 firestore.rules calls only defined helper functions', () => {
  const r = read('firestore.rules')
  assert.ok(!r.includes('signedIn('))
  assert.ok(!/[^.\w]uid\(\)/.test(r))
})
test('v1.0.1 community.js defines toFsDoc used by notifyMentions', () => {
  assert.ok(read('api/community.js').includes('const toFsDoc'))
})
test('v1.0.1 promo.js audit logs use service-account headers and in-scope vars', () => {
  const p = read('api/promo.js')
  assert.ok(!p.includes("'Bearer ' + token"))
  assert.ok(!p.includes('targetUid'))
})
test('v1.0.1 Worship defines todayPrayers and togglePrayerDone', () => {
  const w = read('src/components/Worship.jsx')
  assert.ok(w.includes('const todayPrayers') && w.includes('const togglePrayerDone'))
})
test('v1.0.1 APK workflow puts adhan.mp3 inside the android res/raw folder', () => {
  const y = existsSync(new URL('../.github/workflows/android-apk.yml', import.meta.url)) ? read('.github/workflows/android-apk.yml') : read('.github/workflows/main.yml')
  assert.ok(!y.includes('mkdir -p /raw'))
  assert.ok(y.includes('$R/raw/adhan.mp3'))
})
test('v1.0.1 places.js has a single ration-card key that keeps the supply dataset', () => {
  const t = read('src/data/places.js')
  assert.equal((t.match(/'ration-card'\s*:/g) || []).length, 1)
  assert.ok(t.includes('...supply'))
})
