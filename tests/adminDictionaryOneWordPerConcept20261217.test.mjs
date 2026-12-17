// 2026-12-17: the English dashboard dictionary is spread from 40 files, so the same Arabic key can be declared in
// more than one of them and the last spread silently wins. Measured that day: 588 keys were declared twice or more,
// and 137 of them carried two different English words for one concept («المواصلات» was Transit in three files and
// Transport in two, «الكل» was All and Everyone, «مش مسجّل» was "Not recorded" and "not recorded"). Muse's rule is one
// word per concept, so the same key must never carry two English strings.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

const files = readdirSync(new URL('../src/admin/', import.meta.url))
  .filter(name => /^adminI18n.*\.js$/.test(name))
  .sort()

const declarations = new Map()
for (const name of files) {
  const src = readFileSync(new URL(`../src/admin/${name}`, import.meta.url), 'utf8')
  for (const m of src.matchAll(/^\s*(['"])([^'"\n]{1,400})\1\s*:\s*(['"])((?:\\.|(?!\3)[^\n])*)\3/gm)) {
    const key = m[2], value = m[4]
    if (!declarations.has(key)) declarations.set(key, [])
    declarations.get(key).push({ file: name, value })
  }
}

test('one Arabic key never carries two different English strings', () => {
  assert.ok(files.length > 30, `expected the dictionary files, found ${files.length}`)
  assert.ok(declarations.size > 4000, `expected the dictionary, found ${declarations.size} keys`)
  const conflicts = [...declarations.entries()]
    .filter(([, list]) => new Set(list.map(item => item.value)).size > 1)
    .map(([key, list]) => `${key} -> ${list.map(item => `${item.file}: ${item.value}`).join(' | ')}`)
  assert.deepEqual(conflicts, [], 'the same key is translated two ways')
})
