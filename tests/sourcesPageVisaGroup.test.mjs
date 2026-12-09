import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NEW_VISA_RECORDS } from '../src/data/visaGuidesNov30.js'

// Ahmed, 9 Dec: every source in the app on one page, grouped by service, each with the page it rests on and the day
// it was read. The visas are the first group outside the government services, and their record keeps one reading
// date for the whole record: the page must print that date and never lend a source a day the data does not hold.
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')

test('the visa group is printed above the government services list, one fold per country', () => {
  assert.ok(page.includes("import { NEW_VISA_RECORDS } from '../data/visaGuidesNov30.js'"), 'the records are the source of the group')
  assert.ok(page.indexOf('data-testid="sources-visas"') > -1, 'the group has its own section')
  assert.ok(page.indexOf('data-testid="sources-visas"') < page.indexOf('{shown.map(row => <li key={row.id}'), 'and it sits above the services list')
  assert.ok(page.includes("data-testid={'sources-visa-' + group.id}"), 'each country is its own fold')
  assert.ok(page.includes('visaShown.length'), 'the count is the number of countries shown, not a constant')
})

test('the visa section prints one last-updated day, taken from the records, and none on the countries', () => {
  assert.match(page, /read: isDate\(rec\.readAt\) \? String\(rec\.readAt\) : ''/, 'the date comes from the record')
  assert.ok(page.includes('data-testid="sources-visas-updated"'), 'the section has one date line')
  assert.ok(page.includes("'آخر تحديث '"), 'it is named «آخر تحديث»')
  assert.ok(page.includes('{visaUpdated && '), 'no date in the data prints no line')
  assert.ok(!page.includes('sources-visa-date'), 'no country carries its own date')
  assert.ok(!/20\d\d-\d\d-\d\d/.test(page), 'no date is written into the component itself')
  const days = NEW_VISA_RECORDS.map(r => r.readAt)
  assert.ok(days.every(d => /^\d{4}-\d\d-\d\d$/.test(String(d))), 'every record holds a day, so the one date covers all of them')
})

test('each visa source keeps the kind the record gave it, and an unknown kind prints nothing', () => {
  assert.match(page, /const SOURCE_KINDS = \{ official:/, 'the labels are fixed and local')
  assert.ok(page.includes("const kind = SOURCE_KINDS[src.kind] ? src.kind : ''"), 'a kind the page does not know is dropped')
  assert.ok(page.includes('{src.kind &&'), 'and an empty kind renders no label at all')
})

test('a visa source without a page is named as having none, not printed as text that looks like a link', () => {
  assert.ok(page.includes("const url = /^https:\\/\\//.test(String(src.url || '')) ? String(src.url) : ''"), 'only https becomes a link')
  assert.ok(page.includes("{en ? 'no page' : 'مفيش صفحة'}"), 'the row says so')
})

test('one page listed twice inside a record is one row, and two pages on one host never read alike', () => {
  assert.ok(page.includes('const seen = out.find(row => url && row.url === url)'), 'a repeated URL is folded into the first row')
  assert.ok(page.includes('const urlTail = url =>'), 'the row keeps enough of the path to tell two pages apart')
  assert.ok(page.includes('{src.tail &&'), 'and prints it beside the host')
})

test('the search reaches the visa groups too, and the empty line belongs to the whole page', () => {
  assert.match(page, /const visaShown = term \? visaGroups\.filter/, 'the same term filters the groups')
  assert.ok(page.includes('shown.length === 0 && visaShown.length === 0'), 'nothing matches only when neither list has a row')
})

test('the records behind the group carry a real reading date and a kind the page can name', () => {
  assert.ok(Array.isArray(NEW_VISA_RECORDS) && NEW_VISA_RECORDS.length > 0, 'the group is not empty')
  const known = new Set(['official', 'secondary', 'news'])
  const undated = []
  const unnamed = []
  for (const rec of NEW_VISA_RECORDS) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(rec.readAt || ''))) undated.push(rec.id)
    for (const src of Array.isArray(rec.sources) ? rec.sources : []) {
      if (!/^https:\/\//.test(String(src.url || ''))) unnamed.push(`${rec.id}:${src.id}`)
      if (src.kind && !known.has(src.kind)) unnamed.push(`${rec.id}:${src.id}:${src.kind}`)
    }
  }
  assert.deepEqual(undated, [], 'a visa record with no reading date')
  assert.deepEqual(unnamed, [], 'a visa source with no page or an unknown kind')
})

test('the count on screen is the deduped source count, and the raw count is pinned beside it', () => {
  let raw = 0
  let unique = 0
  for (const rec of NEW_VISA_RECORDS) {
    const urls = (rec.sources || []).map(s => s.url)
    raw += urls.length
    unique += new Set(urls).size
  }
  assert.equal(raw, 42, 'the records list 42 source entries')
  assert.equal(unique, 41, 'one page is listed twice in one record (kuwait), so the page shows 41 distinct sources')
  assert.ok(page.includes('visaShown.reduce((n, group) => n + group.sources.length, 0)'), 'the count adds up the rows the page prints')
})
