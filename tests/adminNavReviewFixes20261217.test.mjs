import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { findSections, sectionMatches, normalizeSectionSearch } from '../src/admin/sectionSearch.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('sidebar and Ctrl-K share synonyms and normalization', () => {
  const tabs = [['tickets', 'الدعم الفني', 'شغل اليوم'], ['prices', 'أسعار الخدمات', 'المحتوى']]
  // Synonym found by Ctrl-K is found by the sidebar predicate too, and vice versa.
  assert.equal(findSections(tabs, 'تذاكر')[0].id, 'tickets')
  assert.equal(sectionMatches('tickets', 'الدعم الفني', 'تذاكر'), true)
  assert.equal(sectionMatches('prices', 'أسعار الخدمات', 'رسوم'), true)
  // ة folds to ه in both.
  assert.equal(normalizeSectionSearch('خدمة'), 'خدمه')
  assert.equal(sectionMatches('services', 'الخدمات الحكومية', 'حكوميه'), true)
  // Multi-word: every word must land.
  assert.equal(sectionMatches('tickets', 'الدعم الفني', 'تذاكر دعم'), true)
  assert.equal(sectionMatches('tickets', 'الدعم الفني', 'تذاكر قطارات'), false)
  const nav = read('src/admin/AdminNavigation.jsx')
  assert.match(nav, /sectionMatches\(key, label, search\)/)
  assert.doesNotMatch(nav, /catalogSearchKey\(label\)/)
})

test('Ctrl-K rows carry and show their group', () => {
  const tabs = [['tickets', 'الدعم الفني', 'شغل اليوم']]
  assert.equal(findSections(tabs, '')[0].group, 'شغل اليوم')
  assert.match(read('src/Admin.jsx'), /const tabs=NAV\.map\(\(\[k,l,g\]\)=>\[k,l,\(NAV_GROUPS\.find/)
  assert.match(read('src/admin/SectionFinder.jsx'), /\{group&&<span/)
})

test('ui.jsx: zero is data, missing cell says لسه, buttons are type=button, page resets on new rows', () => {
  const ui = read('src/admin/ui.jsx')
  // All-zero chart/bar data no longer renders the no-data empty state.
  assert.doesNotMatch(ui, /data\.every\(d => !d\.y\)/)
  assert.doesNotMatch(ui, /rows\.every\(r => !r\.value\)/)
  // Missing table cell: «لسه», never a dash; 0 is not missing.
  assert.match(ui, /r\[c\.key\] === '' \? adminText\(lang, 'لسه'\)/)
  assert.doesNotMatch(ui, /\?\? '—'/)
  // Clickable Stat tile and shared Button are not submit buttons.
  assert.match(ui, /\.\.\.\(onClick\?\{type:'button'\}:\{\}\)/)
  assert.match(ui, /return <button type="button"/)
  // Pagination resets when the row set changes.
  assert.match(ui, /lastSignature\.current !== rowSignature\) \{ lastSignature\.current = rowSignature; setPage\(0\) \}/)
})

test('AdminCharts and SummaryStrip name loading/error and offer retry; completeness counts the shown opens', () => {
  const charts = read('src/AdminCharts.jsx')
  assert.match(charts, /state === 'loading' \|\| state === 'error'/)
  assert.match(charts, /onRetry/)
  assert.match(charts, /جاري تحميل الرسوم/)
  const strip = read('src/admin/SummaryStrip.jsx')
  // Retry exists even when there is no summary at all.
  assert.match(strip, /if \(!summary\) \{[\s\S]*?onRetry &&/)
  // Completeness uses shownOpens (installsProd when sent), not installs unconditionally.
  assert.match(strip, /readCount\(\[\.\.\.COUNTED\.map\(key => s\[key\]\), shownOpens\]\)/)
  assert.doesNotMatch(strip, /'usersUnsplit', 'installs'\]/)
})

test('AdminHealth transit tile names its real source and rerun is never dead', () => {
  const health = read('src/AdminHealth.jsx')
  assert.match(health, /محطات نقل مدرجة[\s\S]*?src\/data\/transit\.js/)
  // 19 Dec 2026 (Muse's removal list): the source sentence left the four tiles and sits once above them. The tile
  // still names its module by path; the sentence above still says the numbers are bundled, not read from the server.
  assert.match(health, /الأرقام الأربعة من ملفات التطبيق المدمجة، مش قراءة من السيرفر/)
  assert.match(health, /src\/data\/transit\.js/)
  // The session-failure row is not a probe: rerun falls back to the full check.
  assert.match(health, /if\(entry\)await probeOne\(entry\[0\],entry\[1\]\);else await run\(\)/)
})

test('AdminTransit surfaces silent errors, searches stops and counts pending', () => {
  const transit = read('src/AdminTransit.jsx')
  assert.match(transit, /reviewError&&!proposal&&!promoteDecision&&!stopDecision&&<p role="alert"/)
  assert.match(transit, /reportError&&!reportDecision&&<p role="alert"/)
  assert.match(transit, /shownStops=stops\.filter/)
  assert.match(transit, /بحث اقتراحات المحطات المحمّلة/)
  assert.match(transit, /at\(' · مستني مراجعة: \{n\} من المحمّل',\{n:pendingStops\}\)/)
  // A partial read failure is not «ready».
  assert.match(transit, /done\.filter\(v=>v!==undefined\)\.every\(Boolean\)\?'ready':'error'/)
})

test('AdminPrices log shows date and a real source link; filtered governance list has an empty message', () => {
  const prices = read('src/AdminPrices.jsx')
  assert.match(prices, /logDate\(x\.ts,lang\)/)
  assert.match(prices, /<a href=\{String\(x\.source\)\.trim\(\)\} target="_blank" rel="noreferrer"/)
  assert.match(prices, /مفيش خدمات رسومها محتاجة تحقق/)
})

test('AdminAutomation run log names the job, not only its id', () => {
  const automation = read('src/AdminAutomation.jsx')
  assert.match(automation, /AUTOMATION_JOBS\.find\(job=>job\.id===r\.jobId\)\?\.name\|\|r\.jobId/)
})
