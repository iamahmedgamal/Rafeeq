import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { classifyReading, normalizeReading } from '../src/utils/vitals.js'

const R = o => normalizeReading({ memberId: 'c', at: 1, ...o })
const t = (v, o) => classifyReading(R({ type: 'temp', v }), o)

test('under 2 months: 38 or more is red and under 35.5 is red', () => {
  assert.equal(t(38, { adult: false, ageMonths: 1 }).level, 'red')
  assert.equal(t(39.4, { adult: false, ageMonths: 0 }).level, 'red')
  assert.equal(t(35.4, { adult: false, ageMonths: 1 }).level, 'red')
  assert.ok(t(38, { adult: false, ageMonths: 1 }).red.length > 0)
})

test('under 2 months: the sourced cut-offs take precedence over the adult bands', () => {
  // 38 to 39 is only "watch" on the adult bands; for a newborn it is red.
  assert.equal(t(38.4, { adult: true }).level, 'watch')
  assert.equal(t(38.4, { adult: false, ageMonths: 1 }).level, 'red')
})

test('the child red flags are kept, not downgraded', () => {
  assert.equal(t(40.5, { adult: false, ageMonths: 36 }).level, 'red')
  assert.equal(t(39.5, { adult: false, ageMonths: 36 }).level, 'high')
  assert.equal(t(37.9, { adult: false, ageMonths: 36 }).level, 'watch')
  assert.equal(classifyReading(R({ type: 'spo2', v: 89 }), { adult: false, ageMonths: 36 }).level, 'red')
  assert.equal(classifyReading(R({ type: 'spo2', v: 93 }), { adult: false, ageMonths: 36 }).level, 'watch')
  assert.equal(classifyReading(R({ type: 'spo2', v: 89 }), { adult: false, ageMonths: 1 }).level, 'red')
})

test('an unknown age is never treated as a newborn', () => {
  assert.equal(t(38.5, { adult: false, ageMonths: null }).level, 'watch')
  assert.equal(t(38.5, { adult: false }).level, 'watch')
  assert.equal(t(38.5, { adult: false, ageMonths: NaN }).level, 'watch')
})

test('a child is still ungraded for pressure, sugar and pulse', () => {
  assert.equal(classifyReading(R({ type: 'bp', sys: 150, dia: 95 }), { adult: false, ageMonths: 1 }).level, 'none')
  assert.equal(classifyReading(R({ type: 'sugar', v: 50, ctx: 'fasting' }), { adult: false, ageMonths: 1 }).level, 'none')
  assert.equal(classifyReading(R({ type: 'pulse', v: 200 }), { adult: false, ageMonths: 1 }).level, 'none')
})

test('adults are graded exactly as before', () => {
  assert.equal(t(36.8).level, 'ok'); assert.equal(t(38.2).level, 'watch'); assert.equal(t(39.2).level, 'high'); assert.equal(t(40.1).level, 'red')
  assert.equal(t(34.9, { adult: true }).level, 'red'); assert.equal(t(35.4, { adult: true }).level, 'watch')
  assert.equal(classifyReading(R({ type: 'spo2', v: 92 })).level, 'red')
  assert.equal(classifyReading(R({ type: 'spo2', v: 93 })).level, 'watch')
})

test('the screen passes the age through on every reading it grades', () => {
  const vl = readFileSync(new URL('../src/components/VitalsLog.jsx', import.meta.url), 'utf8')
  const fam = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')
  assert.equal((vl.match(/\{ adult, ageMonths \}/g) || []).length, 3)
  assert.ok(fam.includes('ageMonths={active.birthDate&&!calcAge(active.birthDate).invalid?calcAge(active.birthDate).months:null}'))
})
