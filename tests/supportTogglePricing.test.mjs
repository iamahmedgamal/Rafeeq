import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const landing = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')

// The landing hides the support block when both payment methods are off, whatever the «إظهار الدعم في اللاندنج» toggle
// says. The toggle then looks dead while pricing did the hiding, so that row now says which of the two it is.

test('the footer support link is what the toggle controls, and pricing can still hide it', () => {
  assert.equal(/rs-support-block/.test(landing), false, 'the old landing block is gone')
  assert.match(landing, /\{cfg\.landingShowSupport !== false && \(pricing\?\.instapayEnabled !== false \|\| pricing\?\.paypalEnabled !== false\) && <li><a href="\/support\/">\{tx\('ادعمنا','Support us'\)\}<\/a><\/li>\}/, 'the link needs the toggle and a payment method')
})

test('the settings screen reads the pricing flags it is judged by', () => {
  assert.match(admin, /const \[landingPricing,setLandingPricing\]=useState\(null\)/)
  assert.match(admin, /if\(selectedTab!=='website'\)return undefined;/, 'it reads them only on the website tab')
  assert.match(admin, /getDoc\(doc\(db,'settings','pricing'\)\)/, 'from the same document the landing reads')
})

test('the row says the toggle has no effect today, and why', () => {
  assert.match(admin, /landingPricing\.instapayEnabled===false&&landingPricing\.paypalEnabled===false&&/, 'only when both methods are off')
  assert.match(admin, /المفتاح ده مالوش أثر دلوقتي: بلوك الدعم مش بيظهر على الموقع لأن إنستاباي وباي بال مقفولين في «الاشتراكات والمدفوعات»\. افتح طريقة دفع واحدة على الأقل، والبلوك هيظهر على الموقع حسب المفتاح\./, 'the sentence names the reason and the fix')
  assert.match(admin, /onClick=\{\(\)=>go\('promos'\)\}>افتح الاشتراكات والمدفوعات</, 'it points at the pricing screen')
})
