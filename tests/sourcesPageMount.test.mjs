import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: every source in one page under «حسابي», and nothing left beside a line on the service cards.
// The page answers «مين قال الكلام ده ومن إمتى» in one glance, so the shape of each row is pinned here.
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const shell = readFileSync(new URL('../src/components/PfPage.jsx', import.meta.url), 'utf8')

test('a document line names the host, and the page row above it carries the title and the read date', () => {
  assert.ok(page.includes('<bdi dir="ltr">{hostOf(src.url)}</bdi>'), 'a line prints the host of the page that prints it')
  assert.ok(!page.includes('src.title || hostOf(src.url)'), 'the long page title is not repeated under every line')
  assert.ok(page.includes('String(row.page.title || hostOf(row.page.url))'), 'the title is on the page row')
  // The read date prints in words like every other day on the screen (9 Dec, Ahmed); the assertion still checks that
  // it is the page row's own read date sitting beside the title.
  assert.ok(page.includes("arDate(row.page.readDate)"), 'and the read date sits beside it')
})

test('one undated page gets one sentence, not one per fee read off it', () => {
  assert.ok(page.includes('if (said.has(key)) fee.state = null'), 'the state line is printed against the first fee only')
  assert.ok(page.includes('{fee.state &&'), 'and the fee that owns it still shows it')
})

test('the sources page is its own screen, not a sheet', () => {
  assert.ok(app.includes("import PfPage from './components/PfPage'"), 'the app imports the page shell')
  assert.ok(app.includes("<PfPage open={page==='sources'}"), 'the sources page is a screen')
  assert.ok(!app.includes("sheet==='official'"), 'and no longer a sheet')
  assert.match(app, /<PfPage open=\{page==='sources'\}[\s\S]{0,200}<SourcesPage lang=\{lang\}\/>/, 'with the page inside it')
  assert.ok(app.includes("onClick={()=>setPage('sources')}"), 'reached from a row in حسابي')
  assert.ok(app.includes("en?'All sources':'كل المصادر'"), 'under a name that says it holds every source')
  assert.ok(shell.includes('role="dialog"') && shell.includes("lang === 'en' ? 'Back' : 'رجوع'"), 'the screen has a labelled way back')
  assert.ok(shell.includes('<h1'), 'and a header')
})

test('the merged-references link is gone, because every source is already on the page', () => {
  assert.ok(!page.includes('/official-sources'), 'no second door to the same list')
  assert.ok(!page.includes('جميع المصادر والمراجع المدمجة'))
})

test('the honest totals stay at the top, above the search field, and count the portal pages apart', () => {
  assert.ok(page.indexOf('sources-totals') > -1 && page.indexOf('sources-totals') < page.indexOf('sources-search'), 'the numbers come first')
  assert.ok(page.includes('خدمة ليها صفحة على موقع الجهة') && page.includes('صفحتها على بوابة أو دليل بس') && page.includes('سطر موثّق') && page.includes('رسم ليه صفحة أو تاريخ'), 'and they say what they count')
  assert.ok(!page.includes('totals.pages'), 'no single number that counts a directory page as a service page')
  assert.match(page, /bodyPages: a\.bodyPages \+ \(r\.page && !isCataloguePage\(r\) \? 1 : 0\)/, 'the two counts come from the page host, not from the row')
  assert.match(page, /catalogueName\(hostOf\(row\.page\.url\)\)/, 'and the row names the portal or the directory instead of showing only its host')
})

test('a service marked noPage never renders a link, even when its record carries a URL', () => {
  const services = readFileSync(new URL('../src/data/services.js', import.meta.url), 'utf8')
  assert.match(page, /const page = !service\.noPage && entry\.page/, 'the flag is checked before the URL is')
  assert.ok(page.includes('مفيش صفحة منشورة للخدمة دي'), 'and the row says so in words instead of linking')
  assert.ok(page.includes('مفيش صفحة مسجلة للسطر ده'), 'and so does a document line with no page')
  assert.match(services, /"id": "real-estate-tax",\n\s*"noPage": true/, 'the exception sits on the service record itself')
  assert.match(services, /"noPageNote":/, 'with the sentence that explains it beside the service')
})
