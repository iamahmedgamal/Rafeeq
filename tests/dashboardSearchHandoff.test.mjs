import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setPendingContentSearch, subscribeContentSearch, takePendingContentSearch } from '../src/admin/contentSearchHandoff.js'
import { VISA_GUIDES } from '../src/data/visaGuides.js'

const nav = readFileSync(new URL('../src/admin/AdminNavigation.jsx', import.meta.url), 'utf8')
const picker = readFileSync(new URL('../src/admin/ContentEditorPicker.jsx', import.meta.url), 'utf8')
const practical = readFileSync(new URL('../src/admin/VisaPracticalEditor.jsx', import.meta.url), 'utf8')

// The sidebar searches sections only. The thirty content editors are not sections, so searching «تأشير» there ended at
// «مفيش أقسام بالاسم ده.» with nowhere to go, even though the content screen's own search returns thirteen results for
// the same word. And the visa cost editor described itself as «نفس 12 نوع تأشيرة» while its picker offered 32.

test('a picker that is not open yet finds the words waiting, once', () => {
  setPendingContentSearch('  تأشير  ')
  assert.equal(takePendingContentSearch(), 'تأشير', 'the query arrives trimmed')
  assert.equal(takePendingContentSearch(), '', 'a second read does not reopen the old search')
})

test('a picker that is already open takes the words straight away', () => {
  const seen = []
  const stop = subscribeContentSearch(text => seen.push(text))
  setPendingContentSearch('رسوم')
  assert.deepEqual(seen, ['رسوم'], 'the open picker is told at once')
  assert.equal(takePendingContentSearch(), '', 'nothing is left waiting for a later visit')
  stop()
  setPendingContentSearch('مكاتب')
  assert.deepEqual(seen, ['رسوم'], 'an unsubscribed picker hears nothing')
  assert.equal(takePendingContentSearch(), 'مكاتب', 'and the words wait for the next mount instead')
})

test('the content picker opens with the sidebar query already typed', () => {
  assert.match(picker, /import \{subscribeContentSearch,takePendingContentSearch\} from '\.\/contentSearchHandoff\.js'/)
  assert.match(picker, /useState\(\(\)=>takePendingContentSearch\(\)\)/, 'the search state is seeded from the handoff')
  assert.match(picker, /useEffect\(\(\)=>subscribeContentSearch\(text=>setSearch\(text\)\),\[\]\)/, 'an already-open picker also takes a later handoff')
})

test('an empty sidebar search names the content screen and carries the query there', () => {
  assert.equal(/مفيش أقسام بالاسم ده\.<\/p>/.test(nav), false, 'the dead-end message is gone')
  assert.match(nav, /at\('مفيش أقسام بالاسم ده\.'\)\}\{canSearchContent \? ' ' \+ at\('جرّب البحث جوه «محتوى التطبيق»\.'\) : ''\}/, 'it names the next step')
  assert.match(nav, /const canSearchContent\s*=\s*NAV\.some\(\(\[key\]\)\s*=>\s*key\s*===\s*'appContent'\)/, 'the offer only appears to a role that can open that screen')
  assert.match(nav, /setPendingContentSearch\(search\);\s*go\('appContent'\)/, 'the button opens the content screen with the query handed over')
  assert.match(nav, /at\('ابحث في محتوى التطبيق عن «\{query\}»', \{ query: search\.trim\(\) \}\)/, 'the button carries the query in its own words')
})

test('the visa cost editor counts the types its picker offers', () => {
  const offered = VISA_GUIDES.reduce((n, g) => n + (g.types?.length || 0), 0)
  assert.equal(offered, 32, 'the guides offer 32 types')
  assert.equal(/نفس 12 نوع تأشيرة/.test(practical), false, 'the fixed twelve is gone')
  assert.match(practical, /const visaTypeCount=VISA_GUIDES\.reduce\(\(n,g\)=>n\+\(g\.types\?\.length\|\|0\),0\)/, 'the count is derived from the same guides the pickers read')
  assert.match(practical, /subtitle=\{at\('نفس \{n\} نوع تأشيرة\.[^']*',\{n:visaTypeCount\}\)\}/, 'the subtitle prints the derived count')
})
