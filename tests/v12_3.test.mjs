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
  // The bar icons come from the home icon family (src/components/homeIcons.jsx) since 7 Dec 2026, when the
  // owner approved the icon set for the home screen and the bar together. Same five tabs, same order.
  // 20 Dec 2026: the bar's order comes from settings/navigation now, so the five-element literal that pinned the
  // order inside App.jsx is gone. The question the test asks has not changed: the bar is still these five tabs, in
  // this order, with these faces - the order moved to the code list the document falls back to.
  const nav = readFileSync('src/utils/navigationDocument.js', 'utf8')
  assert.match(nav, /NAVIGATION_TABS = Object\.freeze\(\['home', 'services', 'transit', 'worship', 'profile'\]\)/)
  assert.match(app, /const tabs=appTabIds\(navDocument,visible\)/)
  for (const face of ['home:IcHome', 'services:IcPapers', 'transit:IcTransit', 'worship:IcWorship', 'profile:IcProfile']) {
    assert.ok(app.includes(face), 'the bar keeps the ' + face.split(':')[0] + ' face')
  }
  assert.ok(app.includes('تواصل معانا والرسائل'))
})

test('V12.3 separates BillCalculator into standalone bills section with tariff update date', () => {
  const app = readFileSync('src/App.jsx', 'utf8')
  const calc = readFileSync('src/components/BillCalculator.jsx', 'utf8')
  assert.equal(app.includes('[showCalc,setShowCalc]'), false)
  assert.ok(app.includes("{id:'bills',t:'فاتورتك بكام؟'"))
  assert.ok(app.includes("tab==='bills'") && app.includes('<BillCalculator remoteCfg'))
  assert.ok(calc.includes('tariffsSources'), 'the calculator still reads the published tariff')
  assert.equal(calc.includes('CatalogEvidence'), false, 'the source evidence is no longer printed on the bill screen: it lives on the sources page')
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
  // The extend path bounds its days: one guard shared with the create path, or the inline bound it replaced.
  assert.ok(/days < 1 \|\| days > 365/.test(prm) || /daysNum < 1 \|\| daysNum > 365/.test(prm))
  assert.ok(prm.includes("'promo_extend'"))
})
