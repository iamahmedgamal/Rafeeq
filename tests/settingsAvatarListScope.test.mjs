import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the avatar count says it counts this session, not the published list', () => {
  assert.match(src, /at\('أفاتارات مخصصة من الداشبورد \(\{n\} في الجلسة دي\)',\{n:customAvatars\.length\}\)/)
})

test('an empty avatar list says the published list was not read here', () => {
  assert.match(src, /القائمة المنشورة على الخادم مش بتتحمّل في الشاشة دي/)
})

test('the settings read never seeds customAvatars, which is why the note is needed', () => {
  const load = src.slice(src.indexOf("if(Object.hasOwn(result,'settings')"))
  const block = load.slice(0, load.indexOf('if(Object.hasOwn(result,'))
  assert.doesNotMatch(block, /setCustomAvatars\(/)
})
