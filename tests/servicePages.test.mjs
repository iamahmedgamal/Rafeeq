import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import { execFileSync } from 'node:child_process'
import { BUILTIN } from '../src/data/services.js'
import { NURSERIES_GIZA_RAW } from '../src/data/nurseriesGiza.js'
import { SCHOOLS } from '../src/data/schools.js'

// The pages are generated, so the checks run against a real generation into a temp directory.
const repo = path.dirname(path.dirname(nativeFilePath(new URL(import.meta.url))))
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'rafeeq-seo-'))
execFileSync(process.execPath, [path.join(repo, 'scripts/gen-seo.mjs')], { cwd: out, encoding: 'utf8' })
const page = id => fs.readFileSync(path.join(out, 'public/services', id, 'index.html'), 'utf8')
// 18 Dec 2026 (Muse, 3a08fa51): the card's title lost «مجاناً» and the free claim moved into the
// paragraph, worded precisely: download and basic use are free, not everything. These two tests locate
// the card by its title, so they follow the title and check the new sentence where it now lives.
const PUSH = 'حمّل تطبيق رفيق'
const FREE = 'تحميل رفيق واستخدامه الأساسي مجانًا'
const simple = id => fs.readFileSync(path.join(out, 'public', id, 'index.html'), 'utf8')
const ids = fs.readdirSync(path.join(out, 'public/services'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
// Two ways a fees slot can carry no figure, and they are not the same page: one says a press report has figures
// the app shows with their date, the other says no tariff is published anywhere.
const NO_NUMBERS = 'مفيش تعريفة رسمية منشورة على صفحة الجهة'
const PRESS_NOTE = 'من تقرير صحفي'
const services = BUILTIN.filter(s => s && s.id && s.name)
const slug = s => String(s.id).replace(/[^a-zA-Z0-9-_]/g, '-')

test('the electricity page states the published tariff instead of saying it shows no numbers', () => {
  const html = page('electricity-tariff')
  assert.doesNotMatch(html, new RegExp(NO_NUMBERS), 'the fees slot still claims it shows no figures')
  assert.match(html, /تعريفة أبريل 2026/)
  assert.match(html, /68 قرشًا للك\.و\.س/, 'the first residential tier is missing')
    // Re-pinned 9 ديسمبر 2026: a date the reader sees is written in words («9 ديسمبر 2026»), so the read date is
  // matched as a day written out rather than as digits.
  assert.match(html, /قرأناه في \d{1,2} [^<]+ \d{4}/, 'the fees slot does not carry the read date')
  assert.match(html, /egyptera\.org/, 'the fees slot does not link its source')
  // 13 Dec, Main: the state moved from one section-level caveat to every row. What the page must still say is that
  // the source page carries no date, and now it says it beside each row that rests on it.
  assert.match(html, /صفحة بلا تاريخ/, 'no row carries the undated-source state')
  const stateRows = (html.match(/<p class="fee-state">/g) || []).length
  assert.ok(stateRows >= 16, 'fewer state sentences than fee rows: ' + stateRows)
  // every one of the sixteen lines reaches the generated page, not only the two spot-checked
  const feesStart = html.indexOf('<h2>الرسوم</h2>')
  const feeItems = html.slice(feesStart, html.indexOf('</ul>', feesStart)).split('<li>').length - 1
  assert.equal(feeItems, 16, 'the generated page lost fee lines: ' + feeItems)
})

test('the fees source line closes the list, under the numbers it vouches for', () => {
  const html = page('electricity-tariff')
  const fees = html.indexOf('<h2>الرسوم</h2>')
  const listEnd = html.indexOf('</ul>', fees)
  const source = html.indexOf('قرأناه في ', fees)
  assert.ok(listEnd > fees && source > listEnd, 'the source line is not below the fee list')
  assert.doesNotMatch(html.slice(fees, listEnd), /قرأناه في/, 'the source line is still above the numbers')
  assert.doesNotMatch(html, /مسجلة في/, 'the page still says the source was «مسجلة في», which reads as the page being saved')
})

test('the passport page prints the ministry fee rows with the page they were read from', () => {
  const html = page('passport')
  // 13 Dec: a fee row now carries its own state under it, so the row is matched up to that sentence.
  assert.match(html, /<li>رسم استخراج جواز السفر المميكن: 705 جنيه<p class="fee-state">/, 'the machine-readable passport row is missing its state')
  assert.match(html, /<li>بدل فاقد أو تالف: 1,155 جنيه<p class="fee-state">/, 'the lost or damaged row is missing its state')
  assert.match(html, /moi\.gov\.eg\/passports\/home\/getpassport\/1/, 'the fees slot does not link the ministry page')
    assert.match(html, /قرأناه في \d{1,2} [^<]+ \d{4}/, 'the source line does not carry the read date')
  assert.match(html, /صفحة بلا تاريخ/, 'the undated-source state is missing beside the passport rows')
  // A row that carries its own provenance must not be replaced by one sentence with nothing to open.
  assert.ok(!fs.readFileSync(path.join(repo, 'src/data/services.js'), 'utf8').includes('الرسم المنشور 705 جنيه'), 'the one-line summary is back in the data and would suppress the rows')
})

test('the id-card page no longer repeats an unofficial press price removed from the bundled record', () => {
  const html = page('id-card')
  assert.doesNotMatch(html, /50\/125\/175\/515\/800|من تقرير صحفي|بتاريخ \d\d\/\d\d\/\d{4}/, 'the removed press price or its report disclosure is still shown')
  // The ministry tariff replaced the no-tariff verdict, so the page prints the form prices it publishes.
  // Re-pinned 19 Dec 2026: four again. The 305 same-day row is printed on the page (the first scan missed it because
  // that line spells the currency «جنية»), so it is back on the card and on the page.
  for (const row of ['الاستمارة العادية', 'الاستمارة المستعجلة', 'استمارة رقم قومى فورية', 'استمارة رقم قومى عاجلة فى نفس اليوم']) {
    assert.ok(html.includes(row), 'the published tariff row is missing: ' + row)
  }
  assert.ok(!html.includes('مفيش تعريفة رسمية منشورة'), 'the old no-tariff verdict is still on the page')
  assert.ok(html.includes('https://cso.moi.gov.eg/about'), 'the tariff rows do not open the ministry page')
})

test('no page both disclaims its numbers and shows them', () => {
  for (const s of services) {
    const html = page(slug(s))
    const publishable = (Array.isArray(s.fees) ? s.fees : []).some(f => f && (f.state === 'current' || f.state === 'undated') && String(f.price || '').trim())
    const pressRows = (Array.isArray(s.fees) ? s.fees : []).filter(f => f && String(f.price || '').trim() && (f.state === 'reported' || f.state === 'unofficial' || f.sourceKind === 'news'))
    const showsNumbers = publishable || String(s.feesLine || '').trim()
    assert.equal(html.includes(NO_NUMBERS) || html.includes(PRESS_NOTE), !showsNumbers, s.id + ': the fees slot and the published figures disagree')
    if (!showsNumbers) assert.equal(html.includes(PRESS_NOTE), pressRows.length > 0, s.id + ': the page does not say what its fees slot actually holds')
  }
})

test('every service page carries a last-checked line under its heading', () => {
  for (const s of services) {
    const html = page(slug(s))
    assert.match(html, /<h1>[^<]*<\/h1>\s*<p class="note">آخر مراجعة: [^<]+<\/p>/, s.id + ': no last-checked line under the H1')
  }
})

test('the footer names the source and says the read date is not the date of the figures', () => {
  for (const s of services) {
    const publishable = (Array.isArray(s.fees) ? s.fees : []).some(f => f && (f.state === 'current' || f.state === 'undated') && String(f.price || '').trim())
    if (publishable || String(s.feesLine || '').trim()) continue
    const html = page(slug(s))
    assert.match(html, /<p class="note">المصدر: /, s.id + ': the footer no longer names the source')
      assert.doesNotMatch(html, /المرجع ده اتقرأ في \d{1,2} [^<]+ \d{4}/, s.id + ': the source footer repeats the review date')
    assert.match(html, /الأرقام اللي جوه المرجع ممكن تكون أقدم من تاريخ المراجعة اللي فوق/, s.id + ': the footer does not say the figures may predate the review date')
    assert.doesNotMatch(html, /المصدر المسجل|تاريخ مسجل/, s.id + ': the footer still says «مسجل», which reads as the page being saved')
  }
})

test('the install push closes the page, below the source line and the disclaimer, and says what the app adds', () => {
  for (const s of services) {
    const html = page(slug(s))
    const card = html.indexOf(PUSH)
    assert.ok(card > 0, s.id + ': no install push')
    assert.match(html, /في التطبيق باقي الخدمات، وأجزاء أساسية منه بتشتغل من غير إنترنت/, s.id + ': the push does not say what the app adds')
    assert.ok(html.includes(FREE), s.id + ': the push does not say the download and basic use are free')
    // Both of these were on the old card and neither is a promise the app keeps across every service:
    // the offices directory exists for 19 service ids with no phone numbers on passport or traffic
    // offices, and the steps half only became true in 2.10.56. The approved line stays as it is, so
    // the guard keeps the old pair from creeping back rather than tracking what the app can now do.
    assert.doesNotMatch(html, /الخطوات كاملة/, s.id + ': the push promises complete steps the app does not show')
    assert.doesNotMatch(html, /مكاتب الخدمة وأرقامها/, s.id + ': the push promises office numbers most services do not have')
    const src = html.indexOf('المصدر: ')
    if (src >= 0) assert.ok(src < card, s.id + ': the push sits above the source line, between the numbers and their source')
    const disclaimer = html.indexOf('رفيق تطبيق مصري مستقل وغير رسمي')
    assert.ok(disclaimer > 0 && disclaimer < card, s.id + ': the push sits above the disclaimer')
    assert.ok(html.indexOf('</main>') > card, s.id + ': the push escaped the page body')
    assert.doesNotMatch(html.split('<main>')[1].split('</main>')[0], /<(input|select|textarea|form|button)\b/, s.id + ': the page carries a control, so it starts being the app')
  }
})

test('the directory keeps its filter and shows the push above the list', () => {
  const html = simple('services')
  assert.match(html, /<input class="svc-filter"/, 'the directory filter is gone')
  const card = html.indexOf(PUSH)
  const firstItem = html.indexOf('<li>')
  assert.ok(card > 0 && card < firstItem, 'the install push is not above the service list')
  assert.match(html, /الدليل هنا بيوصلك للخدمة\. التطبيق فيه نفس الخدمات/, 'the directory push does not say what the app adds beyond the list')
  assert.doesNotMatch(html, /الخطوات كاملة|مكاتب الخدمة وأرقامها/, 'the directory push promises what the app does not deliver')
  // One card per page: the directory already carries its own above the list, so the page footer must not
  // add the service card as well.
  assert.equal(html.split(PUSH).length - 1, 1, 'the directory carries the push twice')
})

test('the directory carries a filter field and keeps every service link', () => {
  const html = fs.readFileSync(path.join(out, 'public/services/index.html'), 'utf8')
  assert.match(html, /<input class="svc-filter" id="svc-filter" type="search"[^>]*aria-label="فلتر الخدمات بالاسم">/)
  assert.match(html, /<ul id="svc-list">/)
  assert.match(html, /<script src="\/services\/filter\.js" defer><\/script>/)
  assert.match(html, /<p class="note" id="svc-none" hidden>/)
  assert.equal(html.split('<li>').length - 1, services.length, 'the list must keep every service')
  assert.ok(fs.existsSync(path.join(repo, 'public/services/filter.js')), 'the filter script is not in public/')
})

// The filter runs on the real script against a minimal stand-in for the generated list.
function filter(names) {
  const input = { value: '', handlers: {}, addEventListener(type, fn) { this.handlers[type] = fn } }
  const list = { children: names.map(name => ({ textContent: name, hidden: false })) }
  const none = { hidden: true }
  const document = { getElementById: id => (id === 'svc-filter' ? input : id === 'svc-list' ? list : id === 'svc-none' ? none : null) }
  vm.runInNewContext(fs.readFileSync(path.join(repo, 'public/services/filter.js'), 'utf8'), { document })
  return {
    none,
    type(query) {
      input.value = query
      input.handlers.input()
      return list.children.filter(row => !row.hidden).map(row => row.textContent)
    }
  }
}

test('the filter narrows on the name and ignores alef and ta-marbuta spelling', () => {
  const list = ['جواز السفر', 'بطاقة الرقم القومي', 'أسعار الكهرباء للمنازل']
  const f = filter(list)
  assert.deepEqual(f.type('جواز'), ['جواز السفر'])
  assert.deepEqual(f.type('بطاقه'), ['بطاقة الرقم القومي'], 'a typed ta-marbuta must match a written one')
  assert.deepEqual(f.type('اسعار'), ['أسعار الكهرباء للمنازل'], 'a typed alef must match a hamza alef')
  assert.deepEqual(f.type('مفيش'), [])
  assert.equal(f.none.hidden, false, 'the empty line must show when nothing matches')
  assert.deepEqual(f.type(''), list, 'clearing the field must restore the whole list')
  assert.equal(f.none.hidden, true)
})

test('the transit and schools pages name the app, not a city directory', () => {
  const pairs = [
    ['transit', 'دليل المواصلات داخل تطبيق رفيق', 'دليل المواصلات داخل تطبيق رفيق'],
    ['schools', 'دليل المدارس داخل تطبيق رفيق', 'دليل المدارس']
  ]
  for (const [id, title, h1] of pairs) {
    const html = simple(id)
    assert.ok(html.includes(`<title>${title} | رفيق</title>`), id + ': the tab title is not ' + title)
    assert.ok(html.includes(`<h1>${h1}</h1>`), id + ': the heading is not ' + h1)
    assert.ok(!/القاهرة والجيزة<\/title>|في مصر<\/title>/.test(html), id + ': the tab title still carries a place name')
  }
})

test('the electricity page carries each published rate once, in the fees slot only', () => {
  // 13 Dec: the note repeats the same rates in Arabic-Indic digits, and the page now prints one numeral system,
  // so a plain "appears once" count sees the note as a second claim. The rule the test protects is that a rate is
  // stated once as a fee and never leaks into another slot, so the count is now taken over the page with the fees
  // list and the note card removed: anything left that names a rate is a rate in the wrong place.
  const html = page('electricity-tariff')
  const fees = (html.match(/<h2>الرسوم<\/h2><ul>[\s\S]*?<\/ul>/) || [''])[0]
  const elsewhere = html
    .replace(fees, '')
    .replace(/<p class="card">[\s\S]*?<\/p>/g, '')
  const count = (haystack, figure) => (haystack.match(new RegExp('(^|[^0-9])' + figure.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length
  assert.ok(fees.length > 0, 'the fees list is missing')
  for (const figure of ['68 قرشًا', '78 قرشًا', '95 قرشًا', '155 قرشًا', '195 قرشًا', '210 قروش', '258 قرشًا', '2.74']) {
    assert.equal(count(fees, figure), 1, figure + ' is not stated exactly once in the fees list')
    assert.equal(count(elsewhere, figure), 0, figure + ' is stated outside the fees list and the note')
  }
})

test('the schools description keeps the substance and drops the place names', () => {
  // 13 Dec, Main: the old one-sentence description ended at «داخل تطبيق» and said nothing about what the page
  // holds. It now names the four things the page actually carries and still keeps place names out.
  const html = simple('schools')
  const desc = html.match(/<meta name="description" content="([^"]*)"/)[1]
  assert.equal(desc, 'دليل المدارس داخل تطبيق رفيق: أنواع المدارس ومراحلها، وشروط التقديم والتحويل، وبوابة التقديم الرسمية، ومصدر كل حقل وتاريخ مراجعته. راجع المدرسة قبل التقديم.')
  assert.ok(!/القاهرة|الجيزة|في مصر/.test(desc), 'the description still names a place')
  for (const part of ['التقديم', 'التحويل', 'بوابة التقديم', 'مصدر']) {
    assert.ok(desc.includes(part), 'the description lost: ' + part)
  }
  assert.ok(desc.length >= 120, 'the description is too short to describe the page: ' + desc.length)
})

test('a nursery row the governorate lists names that list and the day it was read', () => {
  // 13 Dec: the 192 nursery rows that come from the Giza social solidarity pages carried that source in the data
  // but the page printed «مصدر مش منشور» for them, because the governorate host has no https address and only an
  // https URL becomes a link. An official source that reads as unpublished is the same failure as an unverified
  // value that reads as confirmed, so the row now prints the list it was checked against and the day of the read.
  const html = simple('schools/giza')
  const rows = (html.match(/<article>[\s\S]*?<\/article>/g) || [])
  const gov = rows.filter(r => r.includes('قائمة الحضانات — مديرية التضامن الاجتماعي بالجيزة'))
  // 13 Dec: the page now carries the whole published list, 692 rows across eleven administrations, after the 502
  // nurseries the authority publishes and we did not have were added.
  assert.equal(gov.length, 692, 'the rows sourced from the governorate list are not 692: ' + gov.length)
  for (const row of gov) {
    assert.ok(/إدارة \S/.test(row), 'a governorate row does not name its administration')
    assert.ok(row.includes('آخر مراجعة: 13 ديسمبر 2026'), 'a governorate row does not carry the day it was read')
    assert.ok(!row.includes('مصدر مش منشور'), 'a row with an official source still reads as unpublished')
  }
  // 13 Dec, Main: a directory source is named too, and named as a directory. The row must not read as an
  // unpublished source when it has one, and must not read as an official list when it is not one.
  const directory = rows.filter(r => r.includes('دليل حضانتي (Hadanty) — مش في قائمة المحافظات المنشورة'))
  assert.equal(directory.length, 141, 'the rows sourced from the directory are not 141: ' + directory.length)
  for (const row of directory) {
    assert.ok(!row.includes('مديرية التضامن'), 'a directory row claims the governorate list as its source')
    assert.ok(row.includes('آخر مراجعة: 9 ديسمبر 2026'), 'a directory row lost the day it was read')
  }
  const outside = rows.filter(r => r.includes('مصدر مش منشور'))
  assert.equal(outside.length, 6, 'the rows with no published page changed count: ' + outside.length)
})

test('every nursery the governorate publishes appears exactly once, and none of them is lost', () => {
  // 13 Dec, Main: the official Giza list is the spine of this page. A name the authority publishes must be on the
  // page exactly once, a duplicate must never be added as a second row, and nothing may quietly disappear. This is
  // the test that keeps the gap from reopening after the 502 missing nurseries were added.
  const html = simple('schools/giza')
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const names = NURSERIES_GIZA_RAW.map(r => r.name)
  assert.equal(names.length, 833, 'the nursery rows are not 833: ' + names.length)
  // One row per nursery per administration: the same name under two different administrations is two nurseries
  // the authority publishes, not a duplicate.
  const seen = new Map()
  for (const r of NURSERIES_GIZA_RAW) {
    const k = r.name + ' @ ' + r.area
    seen.set(k, (seen.get(k) || 0) + 1)
  }
  const repeated = [...seen].filter(([, c]) => c > 1)
  assert.deepEqual(repeated, [], 'a nursery is stored more than once: ' + JSON.stringify(repeated.slice(0, 3)))
  const byName = new Map()
  for (const r of NURSERIES_GIZA_RAW) byName.set(r.name, (byName.get(r.name) || 0) + 1)
  for (const [n, expected] of byName) {
    const hits = html.split(`<h2>${esc(n)}</h2>`).length - 1
    assert.equal(hits, expected, n + ' appears ' + hits + ' times on the page, expected ' + expected)
  }
  const gov = NURSERIES_GIZA_RAW.filter(r => /مديرية التضامن الاجتماعي بالجيزة/.test(r.source || ''))
  assert.equal(gov.length, 692, 'the rows that come from the governorate list are not 692: ' + gov.length)
  for (const row of gov) assert.ok(row.sourceLabel && row.sourceLabel.includes('إدارة '), row.name + ' lost its administration')
})

test('every school and nursery row starts its area with a governorate', () => {
  // 13 Dec, Main: 19 rows carried a district or a bare neighbourhood in the governorate slot (التجمع الخامس،
  // المعادي، حدائق أكتوبر / 6 أكتوبر …), which broke every per-governorate count and filter in the app. Each row
  // now starts with the real governorate and keeps its original label after it, so nothing was lost.
  const GOV = new Set(['القاهرة','الجيزة','الإسكندرية','الشرقية','الدقهلية','المنوفية','القليوبية','قنا','أسيوط','الإسماعيلية','بورسعيد','دمياط','أسوان','المنيا','السويس','البحيرة','كفر الشيخ','جنوب سيناء','الفيوم','سوهاج','مرسى مطروح','مطروح','الغربية','شمال سيناء','بني سويف','الوادي الجديد','الأقصر','البحر الأحمر'])
  const bad = SCHOOLS.filter(s => !GOV.has(String(s.area || '').split('·')[0].trim())).map(s => s.area)
  assert.deepEqual(bad, [], 'areas that do not start with a governorate: ' + JSON.stringify(bad.slice(0, 5)))
  const kept = SCHOOLS.filter(s => / · (التجمع|المعادي|الشيخ زايد -|مدينة الشروق|زهراء المعادي|حدائق أكتوبر|المريوطية|6 أكتوبر \/|الياسمين|الأندلس|القاهرة الجديدة|أسوان الجديدة|دمياط الجديدة|عتاقة|الأقصر \()/.test(s.area || ''))
  assert.ok(kept.length >= 19, 'the original labels were dropped, only ' + kept.length + ' kept them')
})

test('a source link shared by many rows is printed once under the list, not on every row', () => {
  // 13 Dec, Main: the Cairo page carried the same source link 16 times, once per school. A row still names the host
  // it rests on, and the link itself is one line under the list with the note that says it covers the whole list.
  const html = simple('schools/cairo')
  const counts = new Map()
  for (const m of html.matchAll(/href="(https?:\/\/[^"]+)"/g)) counts.set(m[1], (counts.get(m[1]) || 0) + 1)
  const repeated = [...counts].filter(([, n]) => n >= 3)
  assert.deepEqual(repeated, [], 'a link is repeated on the page: ' + JSON.stringify(repeated.slice(0, 2)))
  assert.ok(html.includes('المصدر لكل صفوف الجدول ما لم يُذكر غيره'), 'the shared-source line is missing')
  assert.ok(/<bdi dir="ltr">ejs4students\.moe\.gov\.eg<\/bdi>/.test(html), 'the rows no longer name the host they rest on')
})

test('no service page carries an internal changelog line', () => {
  // 13 Dec, Main: «إضافة 26 نوفمبر 2026: …» is an internal edit log, not something a reader needs. The facts it
  // carried stay in the note; the frame goes. A date survives only where it names a fact, next to that fact.
  const bad = []
  for (const s of BUILTIN) {
    const texts = [s.note, ...(Array.isArray(s.notes) ? s.notes : []), ...(s.fees || []).map(f => f && f.note)].filter(Boolean)
    for (const t of texts) if (/(إضافة|تحديث) [0-9٠-٩]{1,2} /.test(t)) bad.push(s.id)
  }
  assert.deepEqual(bad, [], 'a service note still reads as a changelog: ' + JSON.stringify(bad.slice(0, 3)))
})

test('the generated reference and help pages carry their own description and canonical', () => {
  // 13 Dec, Main: these pages are generated, so an edit to the HTML is reverted by the next generation. The head
  // fields live in the generators, and this test reads the generated output, which is what ships.
  const simple = id => fs.readFileSync(path.join(out, 'public', id, 'index.html'), 'utf8')
  const read = rel => fs.readFileSync(path.join(out, 'public', rel), 'utf8')
  for (const [label, html] of [['help', simple('help')], ['support', simple('support')]]) {
    const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [null, ''])[1]
    assert.ok(desc.length >= 100, label + ' description is too short: ' + desc.length)
    assert.ok(/<link rel="canonical" href="https:\/\/rafeeq-eg\.pages\.dev\//.test(html), label + ' has no canonical')
  }
  execFileSync(process.execPath, [path.join(repo, 'scripts/gen-government-sources.mjs')], { cwd: out, encoding: 'utf8' })
  const sources = read('official-sources.html')
  const desc = (sources.match(/<meta name="description" content="([^"]*)"/) || [null, ''])[1]
  assert.ok(desc.length >= 100, 'official-sources description is too short: ' + desc.length)
  assert.ok(sources.includes('<link rel="canonical" href="https://rafeeq-eg.pages.dev/official-sources">'), 'official-sources has no canonical')
})
