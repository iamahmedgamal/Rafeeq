import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminStaff.jsx', import.meta.url), 'utf8')
test('the staff screen names every role in Arabic, never the stored key', () => {
  for (const latin of ['>Super Admin<', '>Admin<', '>Moderator<', '>أدمن مجتمع<']) {
    assert.ok(!src.includes(latin), `the role select no longer shows ${latin}`)
  }
  assert.match(src, /community_mod:'مشرف مجتمع'/)
  assert.match(src, /<span>\{at\(roleLabel\(row\.role\)\)\}<\/span>/)
  assert.match(src, /\{at\(roleLabel\(form\.role\)\)\} · \{at\('دور قديم غير مدعوم للتعديل'\)\}/)
})
