import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The AI usage strip printed the same «—» for three different situations: the stats never arrived, the seven-day
// window has no requests at all, and there is no valid latency sample. A dash cannot be read as any of them.
const source = readFileSync(new URL('../src/admin/AdminAI.jsx', import.meta.url), 'utf8')

test('a missing read and a zero window are named differently', () => {
  assert.match(source, /usage == null \? 'مش مقروء' : !\(usage\.total > 0\) \? 'مفيش طلبات في الفترة'/)
})

test('a missing latency sample is named', () => {
  assert.match(source, /const latencyValue = usage == null \? 'مش مقروء' : usage\.avgMs == null \? 'مفيش قياس صالح'/)
})

test('the latency card uses the named value, not a dash', () => {
  assert.match(source, /label="متوسط زمن مسجّل صالح" value=\{latencyValue\}/)
  assert.doesNotMatch(source, /avgMs==null\?'—'/)
})

test('the old dash shapes are gone from the usage strip', () => {
  assert.doesNotMatch(source, /avgMs==null\?'—'/)
  assert.doesNotMatch(source, /usage\?\.total > 0 \? \$\{pct\(count, usage\.total\)\}% : '—'/)
})

test('the fallback card does not print the source identifier', () => {
  assert.doesNotMatch(source, /fallbackUsed = true/)
  assert.match(source, /الردود اللي رجعت للرد البديل/)
})
