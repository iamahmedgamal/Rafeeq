import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { accountSplit } from '../src/admin/summaryModel.js'

const strip = fs.readFileSync(new URL('../src/admin/SummaryStrip.jsx', import.meta.url), 'utf8')
const model = fs.readFileSync(new URL('../src/admin/summaryModel.js', import.meta.url), 'utf8')

// Every key the strip reads has to be a key the summary model actually carries. A typo here would render a permanent
// dash in place of a real number, which reads as a broken screen rather than as a missing field.
test('every summary key the strip renders is a key summaryModel carries', () => {
  const keys = new Set([...model.matchAll(/'([A-Za-z][A-Za-z0-9]*)'/g)].map(m => m[1]))
  const countedAt = strip.indexOf('const COUNTED = [')
  const counted = strip.slice(countedAt, strip.indexOf('\n', countedAt))
  const used = [...strip.matchAll(/(?<![\w.])s\.([A-Za-z][A-Za-z0-9]*)/g)].map(m => m[1])
    .concat([...counted.matchAll(/'([A-Za-z][A-Za-z0-9]*)'/g)].map(m => m[1]))
  // Fields every summary carries and no screen counts: live, cutoff, the reason map and the payload time.
  const fields = ['live', 'cutoff', 'reason', 'asOf']
  const numbers = used.filter(key => !fields.includes(key))
  assert.ok(numbers.length >= 7, 'the strip still renders every number it did before')
  for (const key of numbers) assert.ok(keys.has(key), `${key} is not a key summaryModel carries`)
  for (const field of fields) assert.ok(new RegExp(`\\b${field}\\b`).test(model), `${field} is a field summaryModel carries`)
})

test('every number appears once, and the heading names what the big number actually holds', () => {
  const people = strip.slice(strip.indexOf('الاستخدام'), strip.indexOf('التطبيق والنشاط'))
  // 464 of the 520 opens carry no account at all, so the heading says opens, not accounts.
  assert.ok(people.includes('فتحات التطبيق'), 'the total is named for what it counts')
  assert.ok(!strip.includes('الناس'), 'the section header no longer calls app opens people')
  assert.ok(!strip.includes("'سجلات الحساب'"), 'the heading no longer claims a category the number does not hold')
  assert.ok(!strip.includes('accountSplit'), 'the line that repeated 464 under the total is gone')
  for (const key of ['usersTotal', 'usersGoogle', 'usersAnonymous', 'usersPassword', 'usersUnsplit'])
    assert.ok(people.includes(`s.${key}`), `${key} belongs in the people half`)
  // The unsplit count sits on its own line, so it cannot read as a sub-count of Google.
  const unsplitLine = people.slice(people.indexOf('مش محدد'))
  assert.ok(unsplitLine.includes('سجلات قديمة قبل ما يتسجل نوع الحساب'), 'the unsplit line carries its own explanation')
  assert.ok(unsplitLine.indexOf('usersUnsplit') > unsplitLine.indexOf('مش محدد'), 'it renders below its own label, outside the Google column')
  assert.ok(unsplitLine.includes('منها'), 'the line opens with «منها» so the 51 reads as part of the 520 above the rule')
})

test('the installs count is stated inside the events number instead of as a second total', () => {
  const app = strip.slice(strip.indexOf('التطبيق والنشاط'))
  assert.ok(app.includes('s.eventsTotal'), 'the events number stays')
  assert.ok(app.includes('منها {fmt(s.installs)} تثبيتات'), 'installs reads as part of the events number')
  assert.ok(!app.includes("'التثبيتات'"), 'no installs cell of its own, so 7 cannot look like a second total beside 478')
  assert.ok(/أحداث منذ/.test(strip), 'the events cell still says which window it covers')
})

test('a key the server could not count still says why, instead of leaving a dash to interpret', () => {
  // One line per cell: the state is the cell's line, and the cause travels as its tooltip.
  assert.ok(strip.includes('nullState(value, why)'))
  assert.ok(strip.includes('title={st.detail || undefined}'), 'the cause is still there, on hover')
  assert.ok(!strip.includes('.line}'), 'no second line repeats the state')
  // The wording moved into summaryModel so one reason reads the same on every screen.
  assert.ok(model.includes('const REASON_WORDS = {'))
  assert.ok(model.includes('export function reasonText('))
})

test('the users total says what it is made of, so it cannot read as a count of people', () => {
  assert.equal(accountSplit({ usersTotal: 520, usersAnonymous: 464 }), 'منها 464 فتحة بلا تسجيل دخول')
  assert.equal(accountSplit({ usersTotal: 520, usersAnonymous: null }), '', 'a split with an unread part says nothing rather than half of it')
  assert.equal(accountSplit({ usersTotal: null, usersAnonymous: 464 }), '')
  assert.equal(accountSplit(null), '')
  assert.ok(!accountSplit({ usersTotal: 520, usersAnonymous: 464 }).includes('بحساب مسجل'), 'the legacy rows with no provider are never counted as registered accounts')
})
