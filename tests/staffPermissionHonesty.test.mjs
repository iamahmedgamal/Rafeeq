// A permission the server requires but the panel cannot grant is invisible from the screen: the control is either
// hidden forever or refused with no explanation. This pins the two lists to each other.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { STAFF_PERMS, STAFF_PRESETS } from '../src/admin/staffEditor.js'

function permissionLiterals(dir) {
  const found = new Set()
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.js')) continue
    const source = readFileSync(new URL(`../${dir}/${name}`, import.meta.url), 'utf8')
    for (const match of source.matchAll(/requireStaff\(\s*req\s*(?:,\s*([^)]+))?\)/g)) {
      const arg = (match[1] || '').trim()
      if (!arg || arg === 'null') continue
      for (const literal of arg.matchAll(/'([a-z]+)'/g)) found.add(literal[1])
    }
  }
  return found
}

// The community endpoint names its permissions in one map instead of in the call, so the scan reads the map too;
// otherwise the actions it guards would drop out of this check silently.
function communityActionPermissions() {
  const source = readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
  const start = source.indexOf('export const STAFF_PERM')
  const block = source.slice(start, source.indexOf('\n}', start))
  return new Set([...block.matchAll(/'([a-z]+)'/g)].map(match => match[1]))
}

test('every permission the server asks for can be granted from the staff screen', () => {
  const required = new Set([...permissionLiterals('api'), ...permissionLiterals('server'), ...communityActionPermissions()])
  assert.ok(required.size > 5, 'the scan found the handlers')
  const missing = [...required].filter(permission => !(permission in STAFF_PERMS))
  assert.deepEqual(missing, [], `not grantable from the panel: ${missing.join(', ')}`)
})

test('the community permission is a deliberate grant, not part of a preset', () => {
  assert.ok('community' in STAFF_PERMS)
  for (const [name, preset] of Object.entries(STAFF_PRESETS)) {
    assert.notEqual(preset.community, true, `preset ${name} must not hand out the community permission`)
  }
})

test('the staff screen says the role is a label and that community needs tickets', () => {
  const screen = readFileSync(new URL('../src/admin/AdminStaff.jsx', import.meta.url), 'utf8')
  assert.match(screen, /الدور اسم للعرض بس\. الوصول الحقيقي بييجي من صناديق الصلاحيات اللي تحت\./)
  assert.match(screen, /دور المجتمع لوحده مش بيفتح شاشة المجتمع\. علّم صلاحية التذاكر معاه/)
})
