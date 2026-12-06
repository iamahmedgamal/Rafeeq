import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/FamilyHousehold.jsx', import.meta.url), 'utf8')
test('medLogs read is newest first and bounded to 100', () => {
  assert.ok(src.includes("collection(db, 'families', familyId, 'medLogs'), orderBy('administeredAt', 'desc'), limit(100))"))
})
test('the screen shows only the newest 6 and no total of the loaded list', () => {
  assert.ok(src.includes('medLogs.slice(0, 6)'))
  assert.ok(!/medLogs\.length\s*[}<)]*\s*(سجل|جرعة)/.test(src))
})
