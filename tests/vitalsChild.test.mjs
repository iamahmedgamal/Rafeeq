import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { classifyReading, normalizeReading } from '../src/utils/vitals.js'

const R = o => normalizeReading({ memberId: 'c', at: 1, ...o })
const t = (v, o) => classifyReading(R({ type: 'temp', v }), o)
const ox = (v, o) => classifyReading(R({ type: 'spo2', v }), o)

test('under 2 months: 38 or more is red and under 35.5 is red', () => {
  assert.equal(t(38, { adult: false, ageMonths: 1 }).level, 'red')
  assert.equal(t(39.4, { adult: false, ageMonths: 0 }).level, 'red')
  assert.equal(t(35.4, { adult: false, ageMonths: 1 }).level, 'red')
  assert.ok(t(38, { adult: false, ageMonths: 1 }).red.length > 0)
})

test('the WHO young-infant chart is the one child grade left, and it carries its source and read date', () => {
  const src = readFileSync(new URL('../src/utils/vitals.js', import.meta.url), 'utf8')
  assert.match(src, /WHO IMCI young-infant chart booklet \(2019\)/)
  assert.match(src, /read 2026-12-06/)
})

test('every other child temperature is ungraded, at the adult cut-offs and around them', () => {
  const values = [35, 35.4, 36.1, 36.5, 37.6, 38, 38.4, 39, 39.5, 40, 41]
  for (const age of [2, 6, 36, 120]) for (const v of values) {
    assert.equal(t(v, { adult: false, ageMonths: age }).level, 'none', `age ${age} at ${v}`)
  }
  // a newborn outside the two danger grades is ungraded as well
  assert.equal(t(37.2, { adult: false, ageMonths: 1 }).level, 'none')
  assert.equal(t(36.8, { adult: false, ageMonths: 0 }).level, 'none')
})

test('child oxygen is ungraded at every value, including the adult 94 and 92 lines', () => {
  for (const v of [88, 89, 92, 93, 94, 95, 97, 100]) {
    assert.equal(ox(v, { adult: false, ageMonths: 36 }).level, 'none', `age 36 at ${v}`)
    assert.equal(ox(v, { adult: false, ageMonths: 1 }).level, 'none', `newborn at ${v}`)
  }
})

test('an ungraded child reading still tells the parent to call a paediatrician', () => {
  assert.match(t(39, { adult: false, ageMonths: 36 }).note, /دكتور أطفال/)
  assert.match(ox(93, { adult: false, ageMonths: 36 }).note, /دكتور أطفال/)
})

test('an unknown age is never treated as a newborn, and never graded', () => {
  assert.equal(t(38.5, { adult: false, ageMonths: null }).level, 'none')
  assert.equal(t(38.5, { adult: false }).level, 'none')
  assert.equal(t(38.5, { adult: false, ageMonths: NaN }).level, 'none')
})

test('a child is ungraded for pressure, sugar and pulse too', () => {
  assert.equal(classifyReading(R({ type: 'bp', sys: 150, dia: 95 }), { adult: false, ageMonths: 1 }).level, 'none')
  assert.equal(classifyReading(R({ type: 'sugar', v: 50, ctx: 'fasting' }), { adult: false, ageMonths: 1 }).level, 'none')
  assert.equal(classifyReading(R({ type: 'pulse', v: 200 }), { adult: false, ageMonths: 1 }).level, 'none')
})

test('adults are graded exactly as before', () => {
  assert.equal(t(36.8).level, 'ok'); assert.equal(t(38.2).level, 'watch'); assert.equal(t(39.2).level, 'high'); assert.equal(t(40.1).level, 'red')
  assert.equal(t(34.9, { adult: true }).level, 'red'); assert.equal(t(35.4, { adult: true }).level, 'watch')
  assert.equal(ox(92).level, 'red'); assert.equal(ox(93).level, 'watch'); assert.equal(ox(97).level, 'ok')
})

test('no child path can reach an adult threshold: the child guard returns before every adult band', () => {
  const src = readFileSync(new URL('../src/utils/vitals.js', import.meta.url), 'utf8')
  assert.equal((src.match(/if \(!adult\)/g) || []).length, 1, 'there is one child guard, and it returns')
  const guard = src.indexOf('if (!adult) {')
  assert.ok(guard > -1, 'the child guard is missing')
  for (const band of ["if (r.type === 'temp') {", "if (r.type === 'spo2') {", "if (r.type === 'bp') {", "if (r.type === 'sugar') {", "if (r.type === 'pulse') {"]) {
    const at = src.indexOf(band)
    assert.ok(at > -1, band)
    assert.ok(guard < at, 'the child guard must come before ' + band)
  }
})

test('the screen passes the age through on every reading it grades', () => {
  const vl = readFileSync(new URL('../src/components/VitalsLog.jsx', import.meta.url), 'utf8')
  const fam = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')
  assert.equal((vl.match(/\{ adult, ageMonths \}/g) || []).length, 3)
  assert.ok(fam.includes('ageMonths={active.birthDate&&!calcAge(active.birthDate).invalid?calcAge(active.birthDate).months:null}'))
})
