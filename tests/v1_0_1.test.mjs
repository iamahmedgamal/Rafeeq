import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('v1.0.1 firestore.rules calls only defined helper functions', () => {
  const r = read('firestore.rules').replace(/\/\/.*$/gm, '')
  // every helper called in the rules must be defined in the rules (built-ins excluded)
  const defined = new Set([...r.matchAll(/function\s+(\w+)\s*\(/g)].map(m => m[1]))
  const builtins = new Set(['exists', 'get', 'getAfter', 'existsAfter', 'function', 'if', 'path', 'matches', 'size', 'keys', 'hasOnly', 'hasAll', 'hasAny', 'diff', 'affectedKeys', 'lower', 'value', 'string', 'int', 'float', 'list', 'map', 'timestamp', 'duration', 'math', 'in', 'is'])
  const called = [...r.matchAll(/(?<![.\w])(\w+)\s*\(/g)].map(m => m[1]).filter(n => !builtins.has(n))
  for (const n of called) assert.ok(defined.has(n), `rules call undefined function ${n}()`)
})
test('v1.0.1 community.js defines toFsDoc used by notifyMentions', () => {
  const src = read('api/community.js')
  assert.ok(/import \{[^}]*\btoFsDoc\b[^}]*\} from '\.\.\/server\/_firebaseAdmin\.js'/.test(src))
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
test('v1.0.1 APK workflow copies only the prayer voices into the android res/raw folder (no adhan.mp3)', () => {
  const y = existsSync(new URL('../.github/workflows/android-apk.yml', import.meta.url)) ? read('.github/workflows/android-apk.yml') : read('.github/workflows/main.yml')
  assert.ok(!y.includes('mkdir -p /raw'))
  assert.ok(!y.includes('adhan.mp3') && !y.includes('adhan_') && !y.includes('rafeeq_*.mp3'))
  assert.ok(y.includes('prayer_*.mp3') && y.includes('$R/raw/'))
})
test('v1.0.1 places.js has a single ration-card key that keeps the supply dataset', () => {
  const t = read('src/data/places.js')
  assert.equal((t.match(/'ration-card'\s*:/g) || []).length, 1)
  assert.ok(t.includes('...supply'))
})
