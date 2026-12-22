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
  // The day follows the screen language, so the assertion asks for the page row's own read date rather than one
  // spelling of the call (22 Dec 2026).
  assert.match(page, /arDate\(row\.page\.readDate(?:, lang)?\)/, 'and the read date sits beside it')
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
  assert.ok(app.includes('en?\'All sources\':homeProfileText(lang, "كل المصادر")'), 'under a name that says it holds every source')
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

test('a service marked noPage never offers its URL as the service page, and never hides the page it did read', () => {
  const services = readFileSync(new URL('../src/data/services.js', import.meta.url), 'utf8')
  assert.match(page, /const page = !service\.noPage && entry\.page/, 'the flag is checked before the URL is')
  assert.ok(page.includes('مفيش صفحة مسجلة للسطر ده'), 'a document line with no page says so')
  // 9 Dec: the row said «مفيش صفحة منشورة للخدمة دي» over five fees that each linked their own page, and the page
  // the record had read was hidden while the note quoted its read date. The absence sentence now names what is
  // missing, the page that was read is shown as what it is, and a row with no page never claims a source it has.
  assert.ok(page.includes('مفيش صفحة منشورة بتشرح الخدمة دي. كل رقم تحت معاه الصفحة اللي اتقرأ منها.'), 'the absence sentence is scoped to the service page')
  assert.ok(page.includes('data-testid="sources-read-page"'), 'the page that was read is still shown')
  assert.ok(page.includes('sourced: lines.some(l => l.sources.length > 0) || fees.some(f => f.url)'), 'the row knows whether it shows a source of its own')
  assert.ok(!services.includes('"noPage": true'), 'no service carries the flag while its record holds a page or sourced fees')
  const map = JSON.parse(readFileSync(new URL('../src/data/serviceSourceMap.json', import.meta.url), 'utf8'))
  const row = map.services['real-estate-tax']
  assert.equal(row.page.url, 'https://www.rta.gov.eg/', 'the real-estate-tax row points at the authority page that was read')
  assert.match(row.page.readDate, /^\d{4}-\d{2}-\d{2}$/, 'with the day it was read')
  assert.ok(!row.noPublishedPage, 'and no longer claims the service has no published page')
})

// 9 Dec: a search that only matched a brand printed «مفيش حاجة بالبحث ده» over the brand list that had just found it,
// because the sentence counted the service rows and the other groups but not the products and the brands. It now
// reads one answer, and that answer counts every section on the page.
test('the empty sentence waits for the brands too', () => {
  // 21 Dec 2026: the sentence gained the gold and exchange sections, so this asks the rule - every section on the page
  // is named in it - instead of pinning the line that happened to be there.
  const line = page.match(/const nothingMatches = [^\n]+/)[0]
  for (const section of ['shown', 'visaShown', 'schoolShown', 'transitShown', 'abroadShown', 'goldShown', 'fxShown', 'govTariffShown', 'prodProducts', 'prodBrands'])
    assert.ok(line.includes(section + '.length === 0'), section + ' is counted in the empty sentence')
  assert.ok(page.includes('{nothingMatches && <p data-testid="sources-empty">'), 'the sentence reads that one answer')
  assert.equal(page.split('shown.length === 0').length - 1, 1, 'and no second copy of the test is left to drift')
})
