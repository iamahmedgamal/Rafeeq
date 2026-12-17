import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const landing = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')

// Support is two big buttons at the foot of the landing page, straight to the payment services. The toggle
// hides that section, and pricing can still hide each method, so the row has three states: a method is open,
// both methods are off, or the pricing read failed and the row cannot say which it is.
// A failed read must never look like «enabled».

test('the support section is what the toggle controls, and the price document has nothing to do with it', () => {
  assert.ok(!landing.includes('href="/support/"'), 'no support page stands between the visitor and the buttons')
  // Muse 17 Dec: the section is switched by landingShowSupport alone. It used to need a payment method from the
  // dashboard's price document, and the public page no longer reads or stores that document at all (Ahmed
  // 2026-12-17: no prices and no paid tier on the public site). These assertions ask the new question: the toggle
  // is the only switch, and any surviving reference to the price document turns the test red.
  assert.match(landing, /const showSupport = cfg\.landingShowSupport !== false\n/, 'the toggle alone decides whether the section exists')
  assert.equal(landing.includes('pricing'), false, 'no reference to the price document survives on the public page')
  assert.equal(/\*UrlFor\(pricing\)/.test(landing), false, 'no payment destination is resolved from the price document')
  assert.match(landing, /const supportInstapayUrl = isValidHttpsUrl\(cfg\.supportInstapayUrl\)/, 'the InstaPay destination is a site field')
  assert.match(landing, /const supportPaypalUrl = isValidHttpsUrl\(cfg\.supportPaypalUrl\)/, 'the PayPal destination is a site field')
  assert.match(landing, /href=\{supportInstapayUrl\}/)
  assert.match(landing, /href=\{supportPaypalUrl\}/)
})

test('the public page never reads the price document and never caches it on the device', () => {
  // The guard that stops the leak coming back: the page asked for settings/pricing as a whole document, kept it in
  // localStorage under rfq_site_pricing_v1, and handed a copy to every visitor (found 17 Dec 2026).
  assert.equal(landing.includes("doc(db, 'settings', 'pricing')"), false, 'no read of the price document')
  assert.equal(landing.includes('rfq_site_pricing'), false, 'no price cache key')
  const settings = readFileSync(new URL('../src/site/settings.js', import.meta.url), 'utf8')
  assert.ok(settings.includes('SITE_SETTING_FIELDS'), 'settings/app is read through the allow-list')
  assert.equal(settings.includes("'pricing'"), false, 'the allow-list never forwards a price document')
})

test('the label names the footer link, not a set of buttons', () => {
  assert.match(admin, /\[landingShowSupport,setLandingShowSupport,'قسم «ادعم رفيق» في الموقع'\]/, 'the label says what the switch controls')
  assert.equal(/أزرار الدعم/.test(admin), false, 'the old label is gone')
})

test('the settings screen reads the pricing flags it is judged by, and keeps the read state apart', () => {
  assert.match(admin, /const \[landingPricing,setLandingPricing\]=useState\(null\)/)
  assert.match(admin, /const \[landingPricingState,setLandingPricingState\]=useState\('idle'\)/)
  assert.match(admin, /if\(selectedTab!=='website'\)return undefined;/, 'it reads them only on the website tab')
  assert.match(admin, /getDoc\(doc\(db,'settings','pricing'\)\)/, 'from the same document the landing reads')
  assert.match(admin, /setLandingPricingState\('loading'\)/, 'loading is not success')
  assert.match(admin, /catch\(\(\)=>\{if\(live\)setLandingPricingState\('error'\)\}\)/, 'a failed read is its own state')
})

test('the warning says what the switch now does, and that the page itself stays up', () => {
  assert.match(admin, /landingPricingState==='ok'&&landingPricing&&landingPricing\.instapayEnabled===false&&landingPricing\.paypalEnabled===false&&/, 'only when the read landed and both methods are off')
  assert.match(admin, /المفتاح ده بيخص لينك «ادعمنا» في تذييل الموقع\. اللينك مش بيظهر دلوقتي لأن إنستاباي وباي بال مقفولين في «الاشتراكات والمدفوعات»\. افتح طريقة دفع واحدة على الأقل، واللينك هيظهر في التذييل حسب المفتاح\./, 'the sentence names the link, the reason and the fix')
  assert.equal(/بلوك الدعم مش بيظهر على الموقع/.test(admin), false, 'the old block wording is gone')
  assert.match(admin, /صفحة الدعم نفسها بتفضل شغالة على'\)\} <bdi dir="ltr">\/support\/<\/bdi>/, 'the page staying up is said out loud')
  assert.match(admin, /onClick=\{\(\)=>go\('promos'\)\}>\{at\(at\('افتح الاشتراكات والمدفوعات'\)\)\}<\/Button>/, 'it points at the pricing screen')
})

test('a failed read says it could not confirm instead of leaving the row looking enabled', () => {
  assert.match(admin, /landingPricingState==='error'&&/, 'the third state has its own branch')
  assert.match(admin, /مش قادرين نتأكد إن طريقة دفع مفتوحة، فمش بنقدر نقول إن لينك الدعم بيظهر ولا لأ\./, 'it says it could not confirm')
  assert.match(admin, /onClick=\{\(\)=>setLandingPricingTry\(n=>n\+1\)\}>\{at\(at\('اقرأ الاشتراكات تاني'\)\)\}<\/Button>/, 'and offers the read again')
})
