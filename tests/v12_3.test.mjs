import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('V12.3 enforces Google-only login without email/password form', () => {
  const app = readFileSync('src/App.jsx', 'utf8')
  assert.ok(app.includes('signInWithGoogle'))
  assert.ok(app.includes('المتابعة بجوجل'))
  assert.equal(app.includes('signInWithEmailAndPassword'), false)
  assert.equal(app.includes('createUserWithEmailAndPassword'), false)
  assert.equal(app.includes('أو سجّل بالبريد الإلكتروني وكلمة المرور'), false)
})

test('V12.3 uses 5-tab bottom bar (home, services, worship, family, profile) and unified account hub', () => {
  const app = readFileSync('src/App.jsx', 'utf8')
  assert.ok(app.includes("['home',lbl('home',t('home')),Home],['services',lbl('services',t('services')),Landmark],['transit',lbl('transit',t('transit')),Train],['worship',lbl('worship',t('worship')),BookOpen],...(HEALTH_FEATURES?[['family',lbl('family',t('family')),Baby]]:[]),['profile',lbl('profile',t('profile')),User]"))
  assert.ok(app.includes('تواصل معانا والرسائل'))
})

test('V12.3 separates BillCalculator into standalone bills section with tariff update date', () => {
  const app = readFileSync('src/App.jsx', 'utf8')
  const calc = readFileSync('src/components/BillCalculator.jsx', 'utf8')
  assert.equal(app.includes('[showCalc,setShowCalc]'), false)
  assert.ok(app.includes("{id:'bills',t:'فاتورتك بكام؟'"))
  assert.ok(app.includes("tab==='bills'") && app.includes('<BillCalculator remoteCfg'))
  assert.ok(calc.includes('tariffsSources') && calc.includes('CatalogEvidence record={tariff}'))
})

test('V12.3 Vault includes first-time onboarding intro before PIN/Biometric setup', () => {
  const vlt = readFileSync('src/components/Vault.jsx', 'utf8')
  assert.ok(vlt.includes('أهلاً بيك في الخزنة المحلية'))
  assert.ok(vlt.includes('ابدأ إعداد الخزنة'))
})

test('V12.3 bumps sw.js app cache, enhances AdminRadar/Admin remote config, and validates promo admin_extend', () => {
  const sw = readFileSync('public/sw.js', 'utf8')
  const rad = readFileSync('src/AdminRadar.jsx', 'utf8')
  const adm = readFileSync('src/Admin.jsx', 'utf8')
  const prm = readFileSync('api/promo.js', 'utf8')
  assert.match(sw, /APP_CACHE = 'rafeeq-v\d+_\d+-app'/)
  assert.ok(sw.includes("MUSHAF_CACHE = 'rafeeq-mushaf-v12_1'"))
  assert.ok(rad.includes('isVerifiedSource'))
  assert.ok(adm.includes('radioStreamOverride'))
  assert.ok(prm.includes('daysNum < 1 || daysNum > 365'))
  assert.ok(prm.includes("'promo_extend'"))
})
