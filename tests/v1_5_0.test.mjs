import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isAllowedOrigin } from '../server/_cors.js'
import { buildSafeGeminiPrompt, guestKeyFromReq } from '../api/ai.js'
import { POINTS, referralCodeForUid } from '../api/community.js'
import { INTERCITY_BUSES } from '../src/data/transit.js'
import { checkProfanity } from '../src/utils/profanityFilter.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8')

test('v1.5.0: Vault.jsx places all useEffect hooks before early returns', () => {
  const vault = read('src/components/Vault.jsx')
  const firstReturn = vault.indexOf('if(!introDone)return')
  const lastEffect = vault.lastIndexOf('useEffect(')
  assert.ok(firstReturn > 0 && lastEffect > 0 && lastEffect < firstReturn, 'All useEffect hooks must precede early returns')
})

test('v1.5.0: CORS allowlist permits Web & Capacitor origins and rejects arbitrary origins', () => {
  assert.equal(isAllowedOrigin('https://eg.rafeeq.app'), true)
  assert.equal(isAllowedOrigin('https://rafeeq-eg.vercel.app'), false)
  assert.equal(isAllowedOrigin('capacitor://localhost'), true)
  assert.equal(isAllowedOrigin('http://localhost'), true)
  assert.equal(isAllowedOrigin('https://localhost'), true)
  assert.equal(isAllowedOrigin('https://evil-phishing.example'), false)
})

test('v1.5.0: Ask Rafeeq AI prompt builder isolates Vault and Family personal data', () => {
  const prompt = buildSafeGeminiPrompt('ازاي اجدد البطاقة؟', 'تجديد بطاقة الرقم القومي من بوابة مصر الرقمية')
  assert.match(prompt, /بيانات «رفيق» الموثقة/)
  assert.doesNotMatch(prompt, /vault|pin|passport|talia|dosage/i)
  const g1 = guestKeyFromReq({ headers: { 'x-forwarded-for': '1.2.3.4', 'user-agent': 'UA1' } })
  const g2 = guestKeyFromReq({ headers: { 'x-forwarded-for': '5.6.7.8', 'user-agent': 'UA2' } })
  assert.notEqual(g1, g2)
})

test('v1.5.0: Community points remove dislike deduction and support ledger & configurable rules', () => {
  assert.equal(POINTS.dislike, 0)
  const commApi = read('api/community.js')
  assert.match(commApi, /pointsLedger/)
  assert.match(commApi, /loadPointsRules/)
  assert.match(commApi, /pointsReason/)
})

test('v1.5.0: Payments support isTest flag and admin_update_payment audit trail', () => {
  const promoApi = read('api/promo.js')
  assert.match(promoApi, /isTest/)
  assert.match(promoApi, /admin_update_payment/)
  assert.match(promoApi, /proAuditLogs/)
})

test('v1.5.0: Intercity SuperJet buses, Parenting tips, expanded profanity, OLED & SEO exist', () => {
  assert.ok(INTERCITY_BUSES.length >= 10)
  assert.ok(INTERCITY_BUSES.some(b => b.company.includes('جو باص')))
  assert.ok(INTERCITY_BUSES.some(b => b.company.includes('بلو باص')))
  assert.ok(INTERCITY_BUSES.some(b => b.company.includes('سوبر جيت')))
  assert.equal(checkProfanity('كود شحن مجاني').ok, false)
  assert.equal(checkProfanity('شرمطة').ok, false)
  assert.ok(fs.existsSync(path.join(ROOT, 'public/robots.txt')))
  assert.ok(fs.existsSync(path.join(ROOT, 'public/sitemap.xml')))
  assert.ok(fs.existsSync(path.join(ROOT, '.env.example')))
})

test('v1.5.0: Unique referral codes, Metro map image, Family Pro split & Dashboard themes', () => {
  const r1 = referralCodeForUid('user_abc_1')
  const r2 = referralCodeForUid('user_abc_2')
  assert.match(r1, /^RFQ[A-Z0-9]{6}$/)
  assert.notEqual(r1, r2)
  assert.ok(fs.existsSync(path.join(ROOT, 'public/cairo-metro-map-2024.jpg')))
  const proJs = read('src/utils/pro.js')
  assert.match(proJs, /hasFamilyPro/)
  const trJsx = read('src/components/Transit.jsx')
  assert.match(trJsx, /cairo-metro-map-2024\.jpg/)
  assert.doesNotMatch(trJsx, /<TransitMap/)
})

test('v1.5.0: Worship.jsx passes hijri string first to getFastingReminder (no Date.getDay crash)', () => {
  const w = read('src/components/Worship.jsx')
  assert.doesNotMatch(w, /(?:getFastingReminder|fastingForDay)\(\s*now/)
  // The first argument is still the Hijri string, now the one the date line above it resolved (Egypt's announced
  // row in Egypt, the provider's date elsewhere), with the day's settled flag passed alongside it.
  // The card reads fastingForDay since 19 Dec: getFastingReminder stays the message path, which says nothing
  // on a Monday or a Thursday, and the card has to answer for the day itself. Same arguments, same day.
  assert.match(w, /fastingForDay\(todayHijri\.date,\s*prayerClock,\s*prayers\?\.timezone,\s*\{ unresolved: !todayHijri\.resolved \}\)/)
})
