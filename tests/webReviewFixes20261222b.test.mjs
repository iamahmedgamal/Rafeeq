import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8')
const sheet = read('../src/components/ProductSheet.jsx')
const directory = read('../src/components/ProductsDirectory.jsx')
const offices = read('../src/components/OfficesDirectory.jsx')
const places = read('../src/components/Places.jsx')
const gold = read('../src/components/LocalGold.jsx')
const mushaf = read('../src/components/MushafOfflineBar.jsx')
const suggestions = read('../src/components/SuggestionSheet.jsx')
const schools = read('../src/components/Schools.jsx')

// The dashboard review of 22 Dec 2026 (items 1-9 of the first pass, plus the suggestion P0 of the second). Each
// assertion below is a defect that shipped: a nameless alternative, a cursor that stepped back, a sheet that left an
// empty back press, a network blip that erased the prices, and a re-sent suggestion that erased a review.

test('an alternative prints its own name, not only the reason it was named', () => {
  assert.match(sheet, /items\.map\(item => <li key=\{item\.name \+ item\.source\}>\s*\n\s*\{\/\*[^]*?\*\/\}\s*\n\s*<span className="font-semibold[^"]*">\{item\.name\}<\/span>/)
  assert.match(directory, /items\.map\(item=><li key=\{item\.name\+item\.source\}><span className="font-semibold">\{item\.name\}<\/span>/)
})

test('the office page cursor follows the documents read, not the visible rows', () => {
  assert.match(offices, /const docs=snap\.docs\.slice\(0,OFFICE_PAGE_LIMIT\)/)
  assert.match(offices, /const page=docs\.map\(/)
  assert.match(offices, /cursor\.current=docs\.length\?docs\[docs\.length-1\]:null/)
  assert.doesNotMatch(offices, /cursor\.current=snap\.docs\.length\?snap\.docs\[Math\.min\(page\.length/)
  // An empty first page means the server holds nothing; a page whose rows are all hidden is not that.
  assert.match(offices, /if\(!docs\.length&&!append\)\{/)
})

test('a governorate change is read with its own value and is not dropped mid-read', () => {
  assert.match(offices, /const loadSlice=async\(append=false,nextGroup\)=>\{\s*\n\s*if\(!cat\|\|\(append&&\(lock\.current\|\|!cursor\.current\)\)\)return/)
  assert.match(offices, /const wantedGroup=nextGroup===undefined\?group:nextGroup/)
  assert.match(offices, /officeSliceFilters\(\{cat,governorate:wantedGroup\}\)/)
  assert.match(offices, /onChange=\{e=>\{const next=e\.target\.value;setGroup\(next\);loadSlice\(false,next\)\}\}/)
})

test('the failed-read fallback hides deleted offices, and a failed section can be retried', () => {
  assert.match(offices, /setRows\(\(all\|\|\[\]\)\.filter\(r=>r\.cat===cat&&!r\.hidden&&officeRowVisible\(r\)\)\)/)
  assert.match(offices, /const load=e=>\{if\(!e\.target\.open\)return;if\(state==='idle'\|\|state==='failed'\)loadSlice\(false\)\}/)
})

test('closing a place sheet takes back the history entry it pushed', () => {
  assert.match(places, /const sheetPushed=useRef\(false\)/)
  assert.match(places, /const closeSheet=\(\)=>\{if\(sheetPushed\.current\)\{sheetPushed\.current=false;try\{window\.history\.back\(\);return\}catch\{\}\}setSheet\(null\)\}/)
  assert.match(places, /pushState\(\{rfqSheet:true\},''\);sheetPushed\.current=true/)
  assert.match(places, /\{sheet&&createPortal\(<div onClick=\{closeSheet\}/)
  assert.match(places, /<button onClick=\{closeSheet\} className="rounded-xl bg-slate-100/)
})

test('every hook runs before the empty-list return', () => {
  const returnAt = places.indexOf('if(!list?.length)return null')
  const lastHook = places.indexOf('useEffect(()=>{if(autoLocate)locate()},[autoLocate])')
  assert.ok(returnAt > 0 && lastHook > 0)
  assert.ok(returnAt > lastHook, 'the early return must come after the last hook')
})

test('place rows are keyed by their id and the coordinate note is not printed when there is none', () => {
  assert.match(places, /return <div key=\{p\.id\} onClick=\{\(\)=>\{haptic\(8\);setSheet\(p\)\}\}/)
  assert.doesNotMatch(places, /\(sheet\.coordinateNote\|\|true\)/)
  assert.match(places, /\{sheet\.coordinateNote&&<details data-testid="place-coordinate-why-verified"/)
})

test('no English string is passed in the trEn values slot', () => {
  for (const [name, source] of [['Places', places], ['Schools', schools]]) {
    const threeArg = [...source.matchAll(/trEn\(\s*'[^']*',\s*lang,\s*'/g)]
    assert.equal(threeArg.length, 0, `${name}: ${threeArg.length} trEn calls pass an English string as values`)
  }
  assert.match(places, /\{trEn\('الرقم مش من الجهة نفسها — اتصل وتأكد', lang\)\}/)
})

test('a failed gold refresh keeps the prices on screen and marks them stale', () => {
  assert.doesNotMatch(gold, /catch\{if\(live&&controller===current\)setValue\(null\)\}/)
  assert.match(gold, /setValue\(previous=>previous\?\{\.\.\.previous,stale:true\}:null\)/)
})

test('dismissing the mushaf progress belongs to one download, not the session', () => {
  assert.match(mushaf, /useEffect\(\(\) => \{ if \(!run\.busy\) setDismissed\(false\) \}, \[run\.busy\]\)/)
})

test('re-sending a suggestion leaves an existing row, and its review, alone', () => {
  assert.match(suggestions, /createOnlySuggestion\(\{\s*create: \(\) => setDoc\(ref, payload\),\s*existingOnServer: async \(\) => \(await getDocFromServer\(ref\)\).exists\(\)/)
  assert.doesNotMatch(suggestions, /setDoc\(ref, payload, \{ merge: true \}\)/)
  const intake = read('../src/utils/suggestionIntake.js')
  assert.match(intake, /bounded\(Promise.resolve\(\).then\(create\)/)
  assert.match(intake, /permission-denied.*already-exists/)
  assert.match(intake, /exists === true \? 'already' : 'failed'/)
})

// P0 of the second review: the fingerprint stored the vault key itself in IndexedDB, which handed any script on the
// origin a usable key. The key is non-extractable and PIN-derived, so it cannot be wrapped by anything the
// authenticator holds; the fingerprint now confirms the person and the PIN opens the vault.
const vault = read('../src/components/Vault.jsx')
// The comments in Vault.jsx name the helpers that were removed; the assertions are about the code that runs.
const vaultCode = vault.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
test('the vault key is never stored on the device', () => {
  assert.doesNotMatch(vaultCode, /keyPut\(/)
  assert.doesNotMatch(vaultCode, /keyGet\(/)
  assert.match(vault, /const keyPurge=\(\)=>vaultTransaction\(KEYS,'readwrite',s=>\{s\.delete\('bio'\)\}\)\.catch\(\(\)=>\{\}\)/)
  assert.match(vault, /useEffect\(\(\)=>\{void keyPurge\(\)\},\[\]\)/)
  // Biometric success hands over to the PIN field instead of unlocking.
  const unlock = vault.slice(vault.indexOf('const unlockBioBody=async'), vault.indexOf('const openNextPage='))
  // No red alert after a successful check: the field is focused and nothing is put in the error line.
  assert.match(unlock, /setErr\(''\)/)
  assert.doesNotMatch(unlock, /setErr\('أدخل الرقم السري'\)/)
  assert.match(unlock, /pinRef\.current\?\.focus\(\)/)
  assert.doesNotMatch(unlock, /finishUnlock\(/)
  assert.doesNotMatch(unlock, /keyPurge|keyDel/)
  // Linking a fingerprint writes the credential id only.
  const register = vault.slice(vault.indexOf('const registerBioBody=async'), vault.indexOf('const unlockBioBody=async'))
  assert.doesNotMatch(register, /keyPut|keyGet/)
  assert.match(register, /localStorage\.setItem\(VK\.bio,id\)/)
})

test('the deploy check waits for its own bundle instead of failing on the first 404', () => {
  const script = read('../scripts/check-deploy.mjs')
  assert.match(script, /async function getWhenReady\(path\)/)
  assert.match(script, /while \(!response\.ok && ifLive && Date\.now\(\) < deadline\)/)
  assert.match(script, /const asset = await getWhenReady\(/)
})

// The third review's three P1s: an anonymous report the tickets rule refuses, a governorate default that matched no
// row in English, and a budget goal that could not be typed.
const abroad = read('../src/components/Abroad.jsx')
const govTariff = read('../src/components/GovTariffCard.jsx')
const budget = read('../src/components/BudgetPanel.jsx')
test('an anonymous price report carries the id the tickets rule checks', () => {
  assert.match(abroad, /if \(u\.isAnonymous\) await writeTicket\(\{ db, payload: row, anonUid: u\.uid \+ '_' \+ Math\.floor\(Date\.now\(\) \/ 864e5\) \}\)/)
  assert.match(abroad, /else await writeTicket\(\{ db, payload: row \}\)/)
})
test('the tariff card starts on a governorate that exists in the list', () => {
  assert.doesNotMatch(govTariff, /ts\('القاهرة'\)/)
  assert.match(govTariff, /return saved && GOVS\.includes\(saved\) \? saved : 'القاهرة'/)
})
test('the budget goal can be typed and is clamped when the field is left', () => {
  assert.doesNotMatch(budget, /Math\.max\(500,Number\(raw\)\|\|10000\)/)
  assert.match(budget, /const n=Number\(raw\);if\(!Number\.isFinite\(n\)\)return;setMonthlyLimit\(n\);if\(n>=500\)saveBudgetLimit\(n\)/)
  assert.match(budget, /onBlur=\{\(\)=>\{const n=Number\(monthlyLimit\);const v=Number\.isFinite\(n\)&&n>=500\?n:500;/)
})

test('the monthly budget limit and its alert travel with the account', () => {
  const shape = read('../src/utils/syncShape.js')
  const sync = read('../src/utils/userSync.js')
  for (const [name, source] of [['syncShape', shape], ['userSync', sync]]) {
    assert.match(source, /rfq_budget_limit/, `${name}: the key the limit is saved under`)
    assert.match(source, /rfq_monthly_budget_limit/, `${name}: the pre-migration key`)
    assert.match(source, /rfq_budget_alert/, `${name}: the alert choice`)
    assert.doesNotMatch(source, /'rfq_bill_calc_last'/, `${name}: calculator scratch stays on the device`)
  }
  assert.match(shape, /`rfq_bill_calc_last` is the scratch input of the bill calculator on one device/)
  assert.match(sync, /'budget-alert'/)
})

test('the time field follows a value that arrives after the first render', () => {
  const dti = read('../src/components/ui/DateTimeInput.jsx')
  assert.match(dti, /const lastValue = useRef\(String\(value \|\| ''\)\)/)
  assert.match(dti, /if \(next === lastValue\.current\) return/)
  assert.match(dti, /setTime\(next\.split\('T'\)\[1\] \|\| ''\)/)
})

test('the today button picks today, not the earliest allowed day', () => {
  const picker = read('../src/components/ui/DatePicker.jsx')
  assert.doesNotMatch(picker, /onClick=\{\(\) => pick\(min\)\}/)
  assert.match(picker, /const todayIso = \(\) => \{ const d = new Date\(\); return `\$\{d\.getFullYear\(\)\}-/)
  assert.match(picker, /onClick=\{\(\) => pick\(outOfRange\(todayIso\(\)\) \? min : todayIso\(\)\)\}/)
})

test('the fingerprint button says what it now does', () => {
  const i18n = read('../src/utils/vaultI18n.js')
  assert.match(vault, /\{vt\('تأكيد ببصمة الجهاز'\)\}/)
  assert.doesNotMatch(vault, /\{vt\('فتح ببصمة الجهاز'\)\}/)
  assert.match(i18n, /"تأكيد ببصمة الجهاز": "Confirm with Biometrics"/)
  // The native mirror is generated from this dictionary and may carry native-only keys, so the gate asks coverage.
  const mirrorTest = read('../tests/vaultEnglish20261217.test.mjs')
  assert.doesNotMatch(mirrorTest, /assert\.equal\(pairs\.length, Object\.keys\(EN_VAULT\)\.length\)/)
  assert.match(mirrorTest, /const missing = Object\.keys\(EN_VAULT\)\.filter\(ar => !native\.has\(ar\)\)/)
})

// The second review's P1s, second slice.
const prices = read('../src/components/TransportPrices.jsx')
const sourcesPage = read('../src/components/SourcesPage.jsx')
const visa = read('../src/components/VisaGuide.jsx')
test('a failed transport index read can be retried by reopening the section', () => {
  assert.match(prices, /const load=async e=>\{if\(!e\.target\.open\|\|index\)return\s*\n\s*setErr\(false\)/)
})
test('the offline notice is outside the day label and shows for a single-day index too', () => {
  const noticeAt = prices.indexOf('data-testid="transport-index-source"')
  const labelAt = prices.indexOf('{(dates.days||[]).length>1&&<label className="flex items-center gap-2">')
  assert.ok(noticeAt > 0 && labelAt > 0)
  assert.ok(noticeAt < labelAt, 'the notice must be drawn before, and outside, the label')
  const label = prices.slice(labelAt, prices.indexOf('</label>', labelAt))
  assert.ok(!label.includes('transport-index-source'), 'the notice is not inside the <label>')
})
test('one unreadable date cannot take the sources screen down', () => {
  assert.match(sourcesPage, /const parts = days\.map\(d => arDate\(d, lang\)\)\.filter\(p => typeof p === 'string' && p\.trim\(\)\)/)
  assert.match(sourcesPage, /const lead = p => \(p\.match\(/)
  assert.doesNotMatch(sourcesPage, /p\.match\(\/\^\\d\+\/\)\[0\]: p\)/)
})

test('per-line visa citations stay off the screen by design', () => {
  // The review read Srcs() returning null as a defect. The code's own gate says the opposite: citations were moved to
  // one control at the bottom of the screen (tests/appReviewPresentation.test.mjs), so the stub is the decision.
  assert.match(visa, /function Srcs\(\) \{ return null \}/)
  assert.ok(read('../tests/appReviewPresentation.test.mjs').includes('Srcs'))
})
test('a visa contact without hours or email does not throw', () => {
  assert.doesNotMatch(visa, /contact\.appointmentHours\.map/)
  assert.match(visa, /\(contact\.appointmentHours \|\| \[\]\)\.map/)
  assert.match(visa, /\{contact\.email && <p>/)
})

// The second review's SubscriptionCard items.
const sub = read('../src/components/SubscriptionCard.jsx')
test('subscription dates follow the screen language', () => {
  assert.match(sub, /const fmtDate = \(iso, lang = 'ar'\) => \{/)
  assert.match(sub, /return arDate\(day, lang\)/)
  assert.match(sub, /arDateTime\(expiresAt, \{ lang \}\)/)
  assert.doesNotMatch(sub, /\{fmtDate\(expiresAt\)\}/)
  assert.doesNotMatch(sub, /untilOf\(r\?\.expiresAt\)/)
})
test('a failed Play plans read says so instead of loading forever', () => {
  assert.match(sub, /const \[playPlansState, setPlayPlansState\] = useState\(''\)/)
  assert.match(sub, /catch\(\(\) => \{ if \(live\) setPlayPlansState\('failed'\) \}\)/)
  assert.match(sub, /playPlans\.length === 0 && playPlansState === 'failed'/)
})

// Arabic in an English screen: the dates and the fare labels.
const transit = read('../src/components/Transit.jsx')
const i18n = read('../src/utils/i18nContent.js')
const everyDateFollowsTheScreen = (source, name) => {
  for (const m of source.matchAll(/arDate\(([^()]*)\)/g)) {
    assert.ok(m[1].trim().endsWith(', lang'), `${name}: arDate(${m[1]}) does not follow the screen language`)
  }
}
test('every date on the sources and transit screens follows the screen language', () => {
  everyDateFollowsTheScreen(sourcesPage, 'SourcesPage')
  everyDateFollowsTheScreen(transit, 'Transit')
  assert.match(sourcesPage, /const joinDays = \(days, lang = 'ar'\) => \{/)
  assert.match(sourcesPage, /joinDays\(r\.earlier, lang\)/)
})
test('the sources empty sentence counts the bus lines and the portals, and the portals follow the search', () => {
  assert.match(sourcesPage, /const portalShown = term \? officialPortals\.filter/)
  assert.match(sourcesPage, /&& ctaShown\.length === 0 && portalShown\.length === 0/)
  assert.match(sourcesPage, /\{portalShown\.map\(\(\[d, ar, english, source\]\)/)
  assert.match(sourcesPage, /if \(prodErr\) setProdErr\(false\)/)
})
test('the transit fare labels are translated, not Arabic literals', () => {
  for (const label of ['الجمهور', 'كبار السن (60–70 سنة)', 'أصحاب الهمم', 'الخط الأول', 'كل الخطوط', 'الأجرة موثقة', 'عريض', 'ستوري']) {
    assert.match(transit, new RegExp(`ts\\('${label.replace(/[()–]/g, m => '\\' + m)}'\\)`), label)
    assert.ok(i18n.includes(`'${label}':`), `no English entry for ${label}`)
  }
})

test('the intercity note and the push prompts are not Arabic on an English screen', () => {
  // The Super Jet note: one dictionary sentence per shape, no Arabic template literal left in the screen.
  assert.doesNotMatch(transit, /const txt=n\.k==='quote'\?`/)
  assert.match(transit, /n\.k==='quote'\?ts\('في موقع الحجز الرسمي يوم \{travelDate\}/)
  assert.match(transit, /n\.k==='multi'\?ts\('البحث في موقع الحجز الرسمي ليوم \{travelDate\}/)
  for (const key of ['{lo} ج.م', '{to}: مفيش نتائج', '{to}: مش مسجلة كمدينة في الموقع']) {
    assert.ok(i18n.includes(`'${key}'`), `no English entry for ${key}`)
  }
  const app = read('../src/App.jsx')
  assert.doesNotMatch(app, /failureText\(err, 'ar'\)/)
  assert.doesNotMatch(app, /failureText\(e, 'ar'/)
  assert.doesNotMatch(app, /setPushStatus\('جاري طلب صلاحية الإشعارات\.\.\.'\)/)
  assert.doesNotMatch(app, /\{pushBusy\?'جاري التفعيل\.\.\.':'اسمح بالإشعارات'\}/)
})

test('the suggestion chips and the two sources labels are not Arabic on an English screen', () => {
  const sug = read('../src/components/SuggestionSheet.jsx')
  assert.match(sug, /const TYPE_LABELS_EN = \{ product: 'Missing product'/)
  assert.match(sug, /\{tr\(SUGGESTION_TYPES\[key\], TYPE_LABELS_EN\[key\]/)
  assert.match(sourcesPage, /\(en \? 'Governorate tariff ' : 'تعريفة محافظة '\) \+ g\.gov/)
  assert.match(sourcesPage, /\{en \? 'Products data source' : UI_TEXT\['products-data-source'\]\}/)
})

// The dashboard review's P2s, first two.
const adminUsers = read('../src/admin/AdminUsers.jsx')
test('the users screen does not page the whole collection in by itself', () => {
  // What goes is the silent 40-page read on open. The Google default stays: it is Ahmed's own instruction of 9 Dec 2026,
  // and the 23 Dec review's empty-table problem is answered by the banner over the table instead.
  assert.match(adminUsers, /const \[prov, setProv\] = useState\('google\.com'\)/)
  assert.doesNotMatch(adminUsers, /if \(autoLoadRef\.current >= 40\) return/)
  assert.doesNotMatch(adminUsers, /onLoadMore\('users'\)\n  \}, \[prov, onLoadMore, paging/)
  assert.match(adminUsers, /\{!usersPage\.done && onLoadMore && <button type="button" disabled=\{paging\} onClick=\{\(\) => onLoadMore\('users'\)\}/)
  assert.match(adminUsers, /at\('حمّل 50 كمان'\)/)
})
test('the users export says it carries no personal data', () => {
  const admin = read('../src/Admin.jsx')
  assert.match(admin, /\{at\('تصدير ملخص بلا بيانات شخصية \(CSV\)'\)\}/)
  assert.doesNotMatch(admin, /\{at\('تصدير ملخص المستخدمين \(CSV\)'\)\}/)
  assert.ok(read('../src/admin/adminI18nShellOverview.js').includes("'تصدير ملخص بلا بيانات شخصية (CSV)': 'Export a summary without personal data (CSV)'"))
})

test('the day joiner follows the reader: و in Arabic, commas and «and» in English', () => {
  // Verified by running the function on the reported cases: ['5 December 2026','6 December 2026'] used to print
  // «5 و6 December 2026» on an English screen.
  assert.match(sourcesPage, /if \(lang !== 'en'\) return said\.join\(' و'\)/)
  assert.match(sourcesPage, /if \(said\.length === 2\) return said\[0\] \+ ' and ' \+ said\[1\]/)
  assert.match(sourcesPage, /return said\.slice\(0, -1\)\.join\(', '\) \+ ' and ' \+ said\[said\.length - 1\]/)
})

test('the data-review strip names the lists its total adds up', () => {
  const radar = read('../src/AdminRadar.jsx')
  assert.match(radar, /at\('سجل محمّل في طابور المراجعة والمصادر، مش إجمالي التاريخ'\)/)
  assert.ok(read('../src/admin/adminI18nRadar.js').includes('"سجل محمّل في طابور المراجعة والمصادر، مش إجمالي التاريخ"'))
})
test('a dropped pack row says how to find out why the app refuses it', () => {
  const text = read('../src/admin/packPublishText.js')
  assert.match(text, /Open the screen each row belongs to and search for its id to see why the app refuses it\./)
  assert.match(text, /افتح شاشة كل صف وابحث بالمعرف اللي فوق عشان تشوف التطبيق بيرفضه ليه\./)
})

test('the dashboard header does not print the screen name twice, and the attention card counts suggestions', () => {
  const admin = read('../src/Admin.jsx')
  assert.match(admin, /const curSection=\(NAV_SECTIONS\.find\(\(\[,keys\]\)=>keys\.includes\(curNav\[2\]\)\)\|\|\[\]\)\[0\]\|\|curGroup/)
  assert.match(admin, /lg:block">\{curSection\}<\/p>/)
  const overview = read('../src/admin/AdminOverview.jsx')
  assert.match(overview, /\{ tab: 'suggestions', collection: 'suggestions', status: 'pending', label: 'اقتراحات مستنية المراجعة'/)
  assert.ok(read('../src/admin/adminI18nOverview.js').includes('"اقتراحات مستنية المراجعة": "Suggestions waiting for review"'))
})

// The first API P0: the shared-family feature is frozen, not deleted.
const familyApi = read('../api/family.js')
const rules = read('../firestore.rules')
test('every family action answers 410 and nothing new can be created', () => {
  assert.match(familyApi, /const FAMILY_FROZEN = true/)
  assert.match(familyApi, /if \(FAMILY_FROZEN\) return res\.status\(410\)\.json\(\{ error: 'family_frozen', code: 'family_frozen' \}\)/)
  assert.match(rules, /match \/families\/\{fid\} \{\s*\n\s*allow create: if false;/)
  assert.match(rules, /allow get: if false;\s*\n\s*allow list: if false;\s*\n\s*allow create: if false;\s*\n\s*allow update, delete: if false;\s*\n\s*\}/)
})
test('no new child dose is written, and family/meds left the sync list', () => {
  assert.match(rules, /match \/medLogs\/\{lid\} \{\s*\n\s*allow read: if isFamilyMember\(fid\);\s*\n(?:\s*\/\/[^\n]*\n)*\s*allow create: if false;/)
  assert.match(rules, /&& syncCollection in \['expenses','budgets','khatma'\]/)
  assert.doesNotMatch(rules, /syncCollection in \['expenses','budgets','khatma','family','meds'\]/)
})
test('redeeming a code no longer reports a family sync that cannot happen', () => {
  const pro = read('../src/utils/pro.js')
  assert.match(pro, /const FAMILY_SYNC_ENABLED = false/)
  assert.match(pro, /if \(fid && FAMILY_SYNC_ENABLED\) \{/)
})
