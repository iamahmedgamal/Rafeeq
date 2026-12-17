import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const landing = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')

// Support is two big buttons at the foot of the landing page, straight to the payment services. The toggle
// hides that section, and pricing can still hide each method, so the row has three states: a method is open,
// both methods are off, or the pricing read failed and the row cannot say which it is.
// A failed read must never look like «enabled».

test('the support section is what the toggle controls, and pricing can still hide each button', () => {
  assert.ok(!landing.includes('href="/support/"'), 'no support page stands between the visitor and the buttons')
  assert.match(landing, /const showSupport = cfg\.landingShowSupport !== false && \(pricing\?\.instapayEnabled !== false \|\| pricing\?\.paypalEnabled !== false\)/, 'the section needs the toggle and a payment method')
  assert.match(landing, /href=\{instapayUrlFor\(pricing\)\}/, 'the InstaPay button resolves its link from pricing, with the config fallback')
  assert.match(landing, /href=\{paypalUrlFor\(pricing\)\}/, 'the PayPal button resolves its link from pricing, with the config fallback')
  assert.match(landing, /pricing\?\.instapayEnabled !== false && \(/, 'a switched-off InstaPay hides its button')
  assert.match(landing, /pricing\?\.paypalEnabled !== false && \(/, 'a switched-off PayPal hides its button')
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
