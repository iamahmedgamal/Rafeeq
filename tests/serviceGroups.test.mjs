import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BUILTIN as SERVICES } from '../src/data/services.js'
const app = readFileSync('src/App.jsx', 'utf8')
const groups = Function(`return ${/const SVC_GROUPS=(\{.*\})\n/.exec(app)[1]}`)()
test('paperwork regroup is a view layer over existing ids: 16 groups with the criminal-record entry alone', () => {
  const ids = new Set(SERVICES.map(s => s.id))
  assert.equal(Object.keys(groups).length + 1, 16)
  const seen = new Set()
  for (const [lead, members] of Object.entries(groups)) {
    assert.ok(ids.has(lead), lead)
    for (const m of members) { assert.ok(ids.has(m), m); assert.ok(!seen.has(m), 'dup ' + m); seen.add(m); assert.notEqual(m, lead) }
  }
  for (const lead of Object.keys(groups)) assert.ok(!seen.has(lead), 'lead is also a member ' + lead)
  assert.ok(ids.has('criminal-record') && !seen.has('criminal-record'))
  assert.deepEqual(groups['tax-card'].slice(0, 1), ['tax-card-extract'])
})
test('ID card, birth certificate and passport come first', () => {
  const m = /const SVC_PRIORITY=\[([^\]]*)\]/.exec(app)[1].replace(/'/g, '').split(',')
  assert.deepEqual(m.slice(0, 3), ['id-card', 'birth-cert', 'passport'])
})
