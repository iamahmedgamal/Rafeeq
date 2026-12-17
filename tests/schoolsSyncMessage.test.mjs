// The school sync success message named its source in Latin inside an Arabic sentence.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
test('the school sync success sentence has no Latin source name', () => {
  const line = src.split('\n').find(l => l.includes('مدرسة من') && l.includes('تمت مزامنة'))
  assert.ok(line, 'the success sentence exists')
  const sentence = line.match(/at\('([^']*)'[,)]/)[1].replace(/\{[^}]*\}/g, "")
  assert.doesNotMatch(sentence, /[A-Za-z]/)
})
