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
  { operator: 'Go Bus', raw: 'GoMini', arabic: 'جو ميني', status: 'published', source: 'go-bus.com' },
  { operator: 'Go Bus', raw: 'Super Go D', arabic: 'سوبر جو', status: 'published', source: 'go-bus.com' },
  { operator: 'Go Bus', raw: 'Aero First Class', arabic: null, status: 'latin', source: 'go-bus.com' },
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
    { operator: 'Blue Bus', raw: 'VIP', arabic: 'في آي بي', status: 'published' },
    { operator: 'Super Jet', raw: 'VIP', arabic: 'في أي بي', status: 'published' },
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
    if (row.arabic) assert.ok(row.source, `no source on the Arabic name for ${row.raw}`)
  }
})

test('the shipped table is the data owner\'s 22 classes, and the 4 published names land on the real rows', () => {
  const shipped = JSON.parse(read('src/data/busClassNames.json')).classes
  assert.equal(shipped.length, 22)
  assert.equal(shipped.filter(c => c.arabic).length, 4)
  // The classes Go Bus actually answered with on 21 Dec 2026, as the rows carry them.
  assert.equal(resolveBusClassName(shipped, 'supergod', 'Go Bus'), 'سوبر جو')
  assert.equal(resolveBusClassName(shipped, 'gomini', 'Go Bus'), 'جو ميني')
  assert.equal(resolveBusClassName(shipped, 'elitebusinessclassm', 'Go Bus'), 'إيليت بيزنس')
  assert.equal(resolveBusClassName(shipped, 'aerofirstclass', 'Go Bus'), 'إيرو')
  // No published Arabic name: the operator's own spelling, untouched.
  for (const raw of ['royal', 'businessclassdd', 'gomini-tawfeer', 'elitebusinessclassv', 'gominiplus']) {
    assert.equal(resolveBusClassName(shipped, raw, 'Go Bus'), raw)
  }
  // A class a row carries as null prints nothing at all, and an operator whose data is already Arabic is left alone.
  assert.equal(resolveBusClassName(shipped, null, 'On Time Bus'), '')
  assert.equal(resolveBusClassName(shipped, 'فرست كلاس', 'Egypt Bus'), 'فرست كلاس')
})

test('both screens that print a bus class go through the same table', () => {
  // Two places show a bus class: the saved-price rows and the live read from the operator's own endpoint. One table,
  // one rule, or the same class would read in Arabic on one screen and Latin on the other.
  for (const file of ['src/components/TransportPrices.jsx', 'src/components/BusLiveTrips.jsx']) {
    const code = read(file)
    assert.match(code, /resolveBusClassName\(busClassNames\.classes/, `${file} prints the class without the table`)
  }
})
