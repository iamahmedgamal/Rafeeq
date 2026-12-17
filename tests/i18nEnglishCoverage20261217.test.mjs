import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { trEn, EN_SERVICES, EN_EMERGENCY } from '../src/utils/i18nContent.js'
import { DICT } from '../src/utils/i18nData.js'
import { BUILTIN, EMERGENCY } from '../src/data/services.js'

const ARABIC = /[\u0600-\u06FF]/
const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/

function sourceFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path))
    else if (/\.(jsx|js)$/.test(name)) out.push(path)
  }
  return out
}

test('every Arabic trEn literal has an English entry (no Arabic leak)', () => {
  const literals = new Set()
  for (const file of sourceFiles('src')) {
    if (file.includes('i18nContent')) continue
    const text = readFileSync(file, 'utf8')
    for (const m of text.matchAll(/trEn\(\s*'((?:[^'\\]|\\.)*)'/g)) literals.add(m[1].replace(/\\'/g, "'"))
    for (const m of text.matchAll(/trEn\(\s*"((?:[^"\\]|\\.)*)"/g)) literals.add(m[1])
  }
  const missing = [...literals].filter(t => ARABIC.test(t) && trEn(t, 'en') === t)
  assert.deepEqual(missing, [])
})

test('DICT ar/en keys match and English values carry no Arabic or Arabic-Indic digits', () => {
  assert.deepEqual(Object.keys(DICT.en).sort(), Object.keys(DICT.ar).sort())
  for (const [key, value] of Object.entries(DICT.en)) {
    if (key === 'langLabel') continue // bilingual label by design
    assert.ok(!ARABIC.test(value), `Arabic leaked into DICT.en.${key}`)
    assert.ok(!ARABIC_DIGITS.test(value), `Arabic-Indic digits in DICT.en.${key}`)
  }
})

test('EN_SERVICES keys are current service ids and emergency numbers all translated', () => {
  const ids = new Set(BUILTIN.map(s => s.id))
  // Known legacy entries with no current service row; do not grow this list.
  const legacy = new Set(['poison-centers', 'state-treatment', 'marriage-divorce-extract', 'universal-health', 'premarital-health'])
  for (const id of Object.keys(EN_SERVICES)) {
    assert.ok(ids.has(id) || legacy.has(id), `stale EN_SERVICES id: ${id}`)
    for (const value of Object.values(EN_SERVICES[id])) {
      assert.ok(!ARABIC.test(value), `Arabic leaked into EN_SERVICES.${id}`)
    }
  }
  for (const row of EMERGENCY) {
    assert.ok(EN_EMERGENCY[row[1]], `missing English emergency entry for ${row[1]}`)
  }
})
