import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const strip = fs.readFileSync(new URL('../src/admin/SummaryStrip.jsx', import.meta.url), 'utf8')
const model = fs.readFileSync(new URL('../src/admin/summaryModel.js', import.meta.url), 'utf8')

// Every key the strip reads has to be a key the summary model actually carries. A typo here would render a permanent
// dash in place of a real number, which reads as a broken screen rather than as a missing field.
test('every summary key the strip renders is a key summaryModel carries', () => {
  const keys = new Set([...model.matchAll(/'([A-Za-z][A-Za-z0-9]*)'/g)].map(m => m[1]))
  const block = strip.slice(strip.indexOf('const GROUPS = ['), strip.indexOf('\n]\n// The server counts'))
  const used = [...block.matchAll(/\['([A-Za-z][A-Za-z0-9]*)',/g)].map(m => m[1])
  assert.ok(used.length >= 7, 'the strip still renders every number it did before')
  for (const key of used) assert.ok(keys.has(key), `${key} is not a key summaryModel carries`)
})

test('people and app activity sit in two rows, each number with the line that says what it counts', () => {
  const people = strip.slice(strip.indexOf("title: 'الناس'"), strip.indexOf("title: 'التطبيق والنشاط'"))
  const app = strip.slice(strip.indexOf("title: 'التطبيق والنشاط'"))
  for (const key of ['usersTotal', 'usersGoogle', 'usersAnonymous', 'usersPassword', 'usersUnsplit'])
    assert.ok(people.includes(`'${key}'`), `${key} belongs in the people row`)
  for (const key of ['installs', 'eventsTotal'])
    assert.ok(app.includes(`'${key}'`), `${key} belongs in the app row`)
  assert.ok(/أحداث تثبيت منذ/.test(strip) && /أحداث منذ/.test(strip), 'installs and events each say what they count')
  assert.ok(/بلا حد زمني/.test(strip), 'the users total says it has no time bound')
})

test('a key the server could not count still says why, instead of leaving a dash to interpret', () => {
  // The reason line moved into nullState so the same answer serves every reader; the strip still renders it.
  assert.ok(strip.includes('nullState(s[key], whyOf(key))'))
  assert.ok(strip.includes('{state.line}'))
  // The wording moved into summaryModel so one reason reads the same on every screen; the strip still renders it.
  assert.ok(model.includes('const REASON_WORDS = {'))
  assert.ok(model.includes('export function reasonText('))
})
