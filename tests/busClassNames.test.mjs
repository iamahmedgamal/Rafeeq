// Bus class names on the web screens.
//
// Ahmed's data owner, 20 Dec 2026: 4 of the 22 bus classes have an Arabic name the operator publishes; the rest are
// officially Latin. The rule is "the operator's name or nothing" - Arabic when it publishes one, the published name
// as it is when it does not, and no translation from us. A row whose class has no entry must print the source
// spelling, never a guess and never a blank.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolveBusClassName } from '../src/utils/busClassNames.js'

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

const table = [
  { operator: 'Go Bus', raw: 'GoMini', ar: 'جو ميني', status: 'published', source: 'go-bus.com' },
  { operator: 'Go Bus', raw: 'Super Go D', ar: 'سوبر جو', status: 'published', source: 'go-bus.com' },
  { operator: 'Go Bus', raw: 'Aero First Class', ar: '', status: 'latin', source: 'go-bus.com' },
]

test('a class the operator publishes in Arabic is shown in Arabic', () => {
  assert.equal(resolveBusClassName(table, 'gomini', 'Go Bus'), 'جو ميني')
  // The rows carry the class normalized; the table carries the operator's own spelling.
  assert.equal(resolveBusClassName(table, 'Super Go D', 'Go Bus'), 'سوبر جو')
})

test('a class with no published Arabic name keeps the published name, never a translation', () => {
  assert.equal(resolveBusClassName(table, 'aerofirstclassm', 'Go Bus'), 'aerofirstclassm')
  assert.equal(resolveBusClassName(table, 'elitebusinessclassv', 'Go Bus'), 'elitebusinessclassv')
  assert.equal(resolveBusClassName(table, 'notinthetable', 'Go Bus'), 'notinthetable')
})

test('an operator entry wins over another operator publishing the same raw name', () => {
  const shared = [
    { operator: 'Blue Bus', raw: 'VIP', ar: 'في آي بي', status: 'published' },
    { operator: 'Super Jet', raw: 'VIP', ar: 'في أي بي', status: 'published' },
  ]
  assert.equal(resolveBusClassName(shared, 'vip', 'Super Jet'), 'في أي بي')
  assert.equal(resolveBusClassName(shared, 'vip', 'Blue Bus'), 'في آي بي')
  // An operator the table does not name still resolves through the class name it does carry.
  assert.equal(resolveBusClassName(shared, 'vip', 'Someone Else'), 'في آي بي')
})

test('no class name prints nothing, and an empty table changes no screen', () => {
  assert.equal(resolveBusClassName(table, '', 'Go Bus'), '')
  assert.equal(resolveBusClassName(table, null, 'Go Bus'), '')
  assert.equal(resolveBusClassName([], 'supergod', 'Go Bus'), 'supergod')
})

test('the shipped table is the data owner\'s rule: every Arabic entry names where it came from', () => {
  const shipped = JSON.parse(read('src/data/busClassNames.json'))
  assert.ok(Array.isArray(shipped.classes), 'the shipped table is not a list of classes')
  for (const row of shipped.classes) {
    assert.ok(row.raw, 'an entry with no raw name')
    // An entry that carries Arabic must say where the Arabic came from: the operator's own page, never us.
    if (row.ar) assert.ok(row.source, `no source on the Arabic name for ${row.raw}`)
  }
})
