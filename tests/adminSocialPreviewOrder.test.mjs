import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the social-card preview effect is declared after the state it reads', () => {
  const declBody = src.indexOf('const [socialPostBody,setSocialPostBody]')
  const declTag = src.indexOf('const [socialPostTag,setSocialPostTag]')
  const effect = src.indexOf('},[socialPostTag,socialPostTitle,socialPostBody])')
  assert.ok(declBody > 0 && declTag > 0 && effect > 0, 'all three pieces must still be in Admin.jsx')
  assert.ok(effect > declBody && effect > declTag,
    'a useEffect dependency array is read while rendering, so state declared below it throws "Cannot access before initialization"')
})
