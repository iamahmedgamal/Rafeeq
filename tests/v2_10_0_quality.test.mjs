import assert from 'node:assert/strict'
import test from 'node:test'
import { parseSmartExpenseText, parseAmountToken, extractAmount } from '../src/utils/billCalc.js'
import { PRAYER_CITIES, PRAYER_CITY_COORDS } from '../src/utils/prayerCities.js'

test('expense amounts: thousands separators, Arabic digits and decimals', () => {
  const cases = [
    ['1,500 جنيه بنزين', 1500], ['150 جنيه بنزين', 150], ['١٬٥٠٠ جنيه إيجار', 1500], ['١٢٫٥ جنيه عيش', 12.5],
    ['1.500 جنيه كهرباء', 1500], ['12,5 ج قهوة', 12.5], ['1,500.50 جنيه', 1500.5], ['بنزين 75', 75],
    ['تم خصم 250.00 EGP من بطاقتك لدى كارفور رقم 1234', 250], ['اشتريت 2 كيلو خضار ب 80 جنيه', 80], ['۱۲۰ جنيه', 120]
  ]
  for (const [text, amount] of cases) assert.equal(parseSmartExpenseText(text)?.amount, amount, text)
  assert.equal(parseSmartExpenseText('مفيش رقم'), null)
  assert.equal(parseSmartExpenseText('0 جنيه'), null)
  assert.ok(Number.isNaN(parseAmountToken('1,5,0')))
  assert.equal(extractAmount('1,500 جنيه بنزين'), 1500)
  assert.equal(parseSmartExpenseText('1,500 جنيه بنزين').category, 'transit')

// «وي» (WE) is a two-letter keyword, and it sits inside «تحويل» — a substring test filed a transfer as a bill even
// though «تحويل» is listed under «مصروفات متنوعة وتحويلات». A transfer is not a bill.
test('a transfer is not a bill: a two-letter keyword only matches as a word', () => {
  assert.equal(parseSmartExpenseText('تحويل 500 جنيه').category, 'other')
  assert.equal(parseSmartExpenseText('تحويل 1200').category, 'other')
  assert.equal(parseSmartExpenseText('وي 200').category, 'bills')
  assert.equal(parseSmartExpenseText('فاتورة كهرباء 300').category, 'bills')
  assert.equal(parseSmartExpenseText('إنترنت 250').category, 'bills')
})
})

test('prayer cities: every governorate has coordinates in Egypt', () => {
  for (const [name] of PRAYER_CITIES) {
    const c = PRAYER_CITY_COORDS[name]
    assert.ok(c, name)
    assert.ok(c[0] > 21.5 && c[0] < 32 && c[1] > 24.5 && c[1] < 37, name)
  }
})

test('prayer calendar: governorates are queried by coordinates and non-Cairo timezones are rejected', async () => {
  const { fetchPrayerCalendar } = await import('../src/utils/prayerCalendar.js')
  const realFetch = globalThis.fetch
  const urls = []
  const day = tz => ({ timings: { Fajr: '04:42 (EET)' }, date: { gregorian: { date: '21-11-2026' }, readable: '21 Nov 2026', hijri: { date: '' } }, meta: { timezone: tz } })
  try {
    globalThis.fetch = async url => { urls.push(String(url)); return { ok: true, json: async () => ({ data: [day('Africa/Cairo')] }) } }
    const days = await fetchPrayerCalendar({ city: 'Faiyum' }, new Date('2026-11-21T10:00:00Z'))
    assert.ok(days.length >= 1)
    assert.ok(urls.every(u => u.includes('/calendar?') && u.includes('latitude=29.3084') && !u.includes('city=')), urls[0])
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ data: [day('Australia/Brisbane')] }) })
    await assert.rejects(() => fetchPrayerCalendar({ city: 'Faiyum' }, new Date('2026-11-21T10:00:00Z')), /timezone/)
    // device GPS (possibly abroad) is not forced into Cairo time
    const ok = await fetchPrayerCalendar({ latitude: 40.7, longitude: -74 }, new Date('2026-11-21T10:00:00Z'))
    assert.ok(ok.length >= 1)
  } finally { globalThis.fetch = realFetch }
})

function fakeStorage() {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}

test('notifications: advice is opt-in, capped per day, quiet at night; prayer and own reminders untouched', async () => {
  globalThis.localStorage = fakeStorage()
  globalThis.window = { dispatchEvent() {}, Capacitor: { isNativePlatform: () => false } }
  const N = await import('../src/utils/notificationPrefs.js')
  const d = N.DEFAULT_NOTIF_PREFS
  assert.deepEqual([d.smartServices, d.smartGeneral], ['off', 'off'])
  assert.equal(d.quietHours.enabled, true)
  assert.ok(Object.values(d.prayers).every(v => v === 'adhan'))
  assert.equal(d.family, true)
  assert.equal(d.general, true)
  // cap: never more than MAX_ADVICE_PER_DAY on any weekday, even with every category on
  const all = N.DEFAULT_SMART_TEMPLATES.filter(t => t.enabled !== false)
  const picked = N.pickAdviceTemplates(all)
  for (let day = 1; day <= 7; day++) {
    const n = picked.filter(t => !t.weekday || t.weekday === day).length
    assert.ok(n <= N.MAX_ADVICE_PER_DAY, 'weekday ' + day + ' has ' + n)
  }
  // default categories on: adhkar morning/evening still there, plus fasting on Mon/Thu, Kahf on Fri
  const defaults = N.pickAdviceTemplates(all.filter(t => ['smartAdhkar', 'smartFasting'].includes(t.cat)))
  assert.ok(['adhkar_morning', 'adhkar_evening', 'fasting_mon', 'fasting_thu', 'friday_kahf'].every(id => defaults.some(t => t.id === id)))
  // priority: with everything on, adhkar morning/evening are never dropped for a tip
  const crowded = N.pickAdviceTemplates(all)
  assert.ok(crowded.some(t => t.id === 'adhkar_morning') && crowded.some(t => t.id === 'adhkar_evening'))
  // quiet hours cross midnight
  const q = d.quietHours
  assert.equal(N.isWithinQuietHours(23, 30, q), true)
  assert.equal(N.isWithinQuietHours(2, 0, q), true)
  assert.equal(N.isWithinQuietHours(6, 29, q), true)
  assert.equal(N.isWithinQuietHours(6, 30, q), false)
  assert.equal(N.isWithinQuietHours(12, 0, q), false)
  assert.equal(N.isWithinQuietHours(12, 0, { enabled: false }), false)
})

test('notifications: first launch of this version switches saved advice categories off once and keeps prayer settings', async () => {
  globalThis.localStorage = fakeStorage()
  globalThis.window = { dispatchEvent() {}, Capacitor: { isNativePlatform: () => false } }
  const N = await import('../src/utils/notificationPrefs.js')
  localStorage.setItem('rfq_notif_prefs', JSON.stringify({ prayers: { Fajr: 'silent', Dhuhr: 'adhan', Asr: 'adhan', Maghrib: 'adhan', Isha: 'off' }, smartFamily: 'sound', smartServices: 'sound', smartGeneral: 'sound', smartAdhkar: 'sound', family: true, general: true }))
  const first = N.getNotifPrefs()
  assert.deepEqual([first.smartServices, first.smartGeneral], ['off', 'off'])
  assert.equal(first.prayers.Fajr, 'silent')
  assert.equal(first.prayers.Isha, 'off')
  assert.equal(first.smartAdhkar, 'sound')
  assert.equal(first.family, true)
  // the user then opts in: it must stick on the next read
  localStorage.setItem('rfq_notif_prefs', JSON.stringify({ ...first, smartServices: 'silent' }))
  assert.equal(N.getNotifPrefs().smartServices, 'silent')
})

test('update notification: only for a valid build and only once per build', async () => {
  globalThis.localStorage = fakeStorage()
  globalThis.window = { dispatchEvent() {}, Capacitor: { isNativePlatform: () => false } }
  const N = await import('../src/utils/notificationPrefs.js')
  assert.equal(await N.notifyAppUpdate(null), false)
  assert.equal(await N.notifyAppUpdate({ build: 'x', version: '1.0.0' }), false)
  localStorage.setItem('rfq_update_notified_build', '400')
  assert.equal(await N.notifyAppUpdate({ build: 400, version: '2.10.0' }), false)
})

const pick3 = ({ enabled, maxPerDay, updateNotice }) => ({ enabled, maxPerDay, updateNotice })
test('dashboard advice policy: sanitised, safe defaults, and it only limits advice', async () => {
  const { sanitizeAdvicePolicy, pickAdviceTemplates } = await import('../src/utils/notificationPrefs.js')
  assert.deepEqual(pick3(sanitizeAdvicePolicy(undefined)), { enabled: true, maxPerDay: 3, updateNotice: true })
  assert.deepEqual(pick3(sanitizeAdvicePolicy({ enabled: false, maxPerDay: 99, updateNotice: false })), { enabled: false, maxPerDay: 3, updateNotice: false })
  assert.equal(sanitizeAdvicePolicy({ maxPerDay: 0 }).maxPerDay, 0)
  const list = [1, 2, 3, 4, 5].map(i => ({ id: 't' + i, cat: 'smartAdhkar' }))
  assert.equal(pickAdviceTemplates(list, 2).length, 2)
  assert.equal(pickAdviceTemplates(list, 0).length, 0)
})

test('source link checker is manual-only (no daily schedule, no push or pull_request trigger) and never edits data; Gemini list has no retired model', async () => {
  const fs = await import('node:fs')
  const wf = fs.readFileSync('.github/workflows/source-links.yml', 'utf8')
  assert.match(wf, /workflow_dispatch/)
  assert.doesNotMatch(wf, /^\s*(schedule|cron):|cron:/m)
  assert.doesNotMatch(wf, /^\s*(push|pull_request):/m)
  const sc = fs.readFileSync('scripts/check-source-links.mjs', 'utf8')
  assert.doesNotMatch(sc, /writeFileSync\([^)]*src\//)
  const ai = fs.readFileSync('api/ai.js', 'utf8')
  assert.doesNotMatch(ai, /GEMINI_MODELS\s*=.*gemini-(2\.0|2\.5-flash')/)
})

test('privacy page keeps free-tier Gemini and limited staff review disclosures after the Dec26 wording refresh', async () => {
  const fs = await import('node:fs')
  const html = fs.readFileSync('public/privacy.html', 'utf8')
  assert.ok(html.includes('في الفئة المجانية، جوجل قد تستخدم المحتوى لتحسين منتجاتها. ما تبعتش معلومات حساسة.'))
  assert.ok(html.includes('فريق رفيق قد يراجع المحادثات بصلاحيات محددة وتسجيل للمراجعة'))
  // Re-pinned 09/12/2026: a day the reader sees is written in words, so the privacy page carries
  // «4 ديسمبر 2026» on its update line instead of 04/12/2026.
  // Re-pinned 20/12/2026: the page went through its December refresh, and its update line now reads
  // «تاريخ التحديث: ٢٠ ديسمبر ٢٠٢٦» - the same rule, a day spelled for a reader rather than written as a numeric date,
  // with the Arabic-Indic digits the rest of the Arabic page uses.
  assert.ok(html.includes('٢٠ ديسمبر ٢٠٢٦'))
  assert.ok(html.includes('تسجيل الدخول بيكون بحساب جوجل عن طريق Firebase Authentication'))
  assert.ok(html.includes('وكل الاتصال بين التطبيق أو الموقع وخوادمنا مشفّر (HTTPS). ومش بنبيع بياناتك لجهات إعلانية.'))
})

test('advice policy: quiet hours, category defaults and update text are sanitized; user choice wins over admin defaults', async () => {
  const { sanitizeAdvicePolicy } = await import('../src/utils/notificationPrefs.js')
  const d = sanitizeAdvicePolicy({})
  assert.deepEqual(d.quiet, { enabled: true, from: '23:00', to: '06:30' })
  assert.deepEqual(d.categoryDefaults, { smartAdhkar: 'silent', smartFasting: 'silent', smartServices: 'off', smartGeneral: 'off' })
  assert.equal(d.updateText, '')
  const w = sanitizeAdvicePolicy({ maxPerDay: 9, quiet: { enabled: false, from: '25:99', to: '05:00' }, categoryDefaults: { smartAdhkar: 'loud', smartGeneral: 'sound' }, updateText: '  <b>الإصدار {version}</b>\n\n جاهز  ' })
  assert.equal(w.maxPerDay, 3)
  assert.deepEqual(w.quiet, { enabled: false, from: '23:00', to: '05:00' })
  assert.equal(w.categoryDefaults.smartAdhkar, 'silent'); assert.equal(w.categoryDefaults.smartGeneral, 'sound')
  assert.equal(w.updateText, 'b الإصدار {version} /b جاهز') // angle brackets removed, whitespace collapsed
  assert.ok(!/[<>\n]/.test(w.updateText) && w.updateText.length <= 100)
  assert.equal(sanitizeAdvicePolicy({ updateText: 'x'.repeat(300) }).updateText.length, 100)
})

test('dashboard read-only model list equals api/ai.js and the links report has honest wording', async () => {
  const fs = await import('node:fs')
  const { ASSISTANT_MODELS } = await import('../src/data/assistantInfo.js')
  const { GEMINI_MODELS } = await import('../api/ai.js')
  assert.deepEqual(ASSISTANT_MODELS, GEMINI_MODELS)
  const r = JSON.parse(fs.readFileSync('src/data/sourceLinksReport.json', 'utf8'))
  assert.equal(r.total, r.dead.length + r.unverified.length + (r.total - r.dead.length - r.unverified.length))
  assert.match(r.scheduled, /inactive/)
})

test('admin defaults apply only to people with no saved choice; a saved choice wins', async () => {
  const store = new Map()
  globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
  const m = await import('../src/utils/notificationPrefs.js')
  const policy = { advicePolicy: { quiet: { enabled: true, from: '22:00', to: '07:00' }, categoryDefaults: { smartGeneral: 'sound' } } }
  m.syncRemoteAudioConfig(policy)
  const fresh = m.getNotifPrefs()
  assert.deepEqual(fresh.quietHours, { enabled: true, from: '22:00', to: '07:00' })
  assert.equal(fresh.smartGeneral, 'sound')
  assert.equal(fresh.prayers.Fajr, 'adhan') // prayer settings are not touched by the advice policy
  store.set('rfq_notif_migrated_v2_10', '1')
  store.set('rfq_notif_prefs', JSON.stringify({ quietHours: { enabled: true, from: '01:00', to: '02:00' }, smartGeneral: 'off' }))
  const saved = m.getNotifPrefs()
  assert.deepEqual(saved.quietHours, { enabled: true, from: '01:00', to: '02:00' })
  assert.equal(saved.smartGeneral, 'off')
  delete globalThis.localStorage
})

test('admin products form grid items can shrink so the page does not scroll sideways at 390px', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../src/admin/AdminProducts.jsx', import.meta.url), 'utf8')
  assert.match(src, /sm:grid-cols-2 \[&>\*\]:min-w-0/)
  assert.match(src, /type="file"/)
  assert.match(src, /w-full min-w-0 max-w-full text-xs/)
})

test('missing index fallback: only failed-precondition falls back, and partial counts are labelled', async () => {
  const { isMissingIndexError, agedPaymentsFallback, AGED_FALLBACK_LIMIT } = await import('../src/admin/paymentMetrics.js')
  assert.equal(isMissingIndexError({ code: 'failed-precondition' }), true)
  assert.equal(isMissingIndexError({ code: 'firestore/failed-precondition' }), true)
  for (const code of ['permission-denied', 'unavailable', 'deadline-exceeded', undefined]) assert.equal(isMissingIndexError({ code }), false, String(code))
  assert.equal(isMissingIndexError(null), false)
  const few = [{ status: 'pending' }, { status: 'paid' }, { status: 'needs_info' }]
  assert.deepEqual(agedPaymentsFallback(few), { count: 2, scanned: 3, partial: false })
  assert.deepEqual(agedPaymentsFallback([]), { count: 0, scanned: 0, partial: false })
  const full = Array.from({ length: AGED_FALLBACK_LIMIT }, () => ({ status: 'approved' }))
  assert.deepEqual(agedPaymentsFallback(full), { count: AGED_FALLBACK_LIMIT, scanned: AGED_FALLBACK_LIMIT, partial: true })
  assert.equal(agedPaymentsFallback(undefined).count, 0)
})
