// Two live defects, checked on the page on 24 Dec 2026 and both still there:
//  - the landing FAQ opened several answers at once (clicking a third left three open), and main's rule is one open
//    at a time;
//  - the dashboard page title at 390px was squeezed into a 56px column inside the icon row, so «الاشتراكات
//    والمدفوعات» printed as four fragments. Main's decision: keep the title, and put it on its own full-width line
//    under the icon bar on narrow screens.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const landing = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the landing FAQ keeps one answer open, not a set', () => {
  assert.match(landing, /const \[faq, setFaq\] = useState\(\[\]\)/, 'the FAQ starts closed rather than with two answers open')
  assert.match(landing, /onClick=\{\(\) => setFaq\(open => open\.includes\((i|q)\) \? \[\] : \[\1\]\)\}/,
    'opening an answer replaces whatever was open: one at a time')
  assert.doesNotMatch(landing, /setFaq\(open => open\.includes\(\w+\) \? open\.filter/, 'no multi-open toggle left behind')
})

test('the dashboard title sits on its own full-width line under the icons on narrow screens', () => {
  const header = admin.slice(admin.indexOf('<header className="sticky top-0'), admin.indexOf('</header>'))
  assert.match(header, /flex-wrap/, 'the header wraps, so the title can take a line of its own')
  const title = header.slice(header.indexOf('aria-label={curNav[1]}') - 120, header.indexOf('</h1>') + 5)
  assert.match(title, /basis-full/, 'the title block takes the full width on a narrow screen')
  assert.match(title, /order-last/, 'and comes after the icons')
  assert.match(title, /lg:basis-auto/, 'while staying inline from lg up')
})
