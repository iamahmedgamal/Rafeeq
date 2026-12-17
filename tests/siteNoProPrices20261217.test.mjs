// Ahmed 2026-12-17: no prices and no Pro on the public site. The visitor must not
// learn there is a paid tier before downloading the app and discovering it there.
// Support (InstaPay/PayPal), privacy, terms and delete-account are untouched by design.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolveLandingSettings } from '../src/site/settings.js'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const GONE = ['PLAN_PRICES', 'getProPlans', 'proPriceMonthly', 'proPriceYearly', 'proPriceQuarterly',
  'landingShowPlans', 'rs-plans', 'id="plans"', '#plans', '34.99', '89.99', '299.99', '99.99', '339.99']

test('no site source wires plan prices or a plans section', () => {
  const files = readdirSync(new URL('../src/site', import.meta.url))
    .filter(f => /\.(jsx?|css)$/.test(f))
  assert.ok(files.length > 0)
  for (const f of files) {
    const src = read('src/site/' + f)
    for (const gone of GONE) assert.ok(!src.includes(gone), `${f}: ${gone}`)
    assert.ok(!/\bPro\b/.test(src.replace(/Provider|Proof|Promise|process|property/g, '')), `${f}: Pro`)
    assert.ok(!src.includes('باقات'), `${f}: باقات`)
  }
})

test('stored price fields cannot surface through landing settings', () => {
  const result = resolveLandingSettings(
    { proPriceMonthly: 47, proPriceYearly: 400, landingShowPlans: true }, 'ar',
    'https://downloads.example.test/rafeeq.apk')
  assert.deepEqual(Object.keys(result).sort(),
    ['apkUrl', 'copy', 'customFaqs', 'playStoreUrl', 'showMockups'])
})

test('help and about say free with no Pro, in the pages and their generator', () => {
  for (const f of ['public/help/index.html', 'public/about/index.html', 'scripts/gen-seo.mjs']) {
    const src = read(f)
    assert.ok(!/\bPro\b/.test(src), f)
    assert.ok(!src.includes('الخدمات الأساسية مجانية'), f)
  }
  assert.ok(read('public/help/index.html').includes('نعم، رفيق مجاني وبيشتغل من غير حساب.'))
  assert.ok(read('scripts/gen-seo.mjs').includes('نعم، رفيق مجاني وبيشتغل من غير حساب.'),
    'generator carries the same line, so regeneration cannot bring Pro back')
  assert.ok(read('public/about/index.html').includes('رفيق مجاني.'))
  assert.ok(read('scripts/gen-seo.mjs').includes('رفيق مجاني.'))
})

test('support stays: the two donation buttons are not prices', () => {
  const landing = read('src/site/SiteLanding.jsx')
  assert.ok(landing.includes('id="support"'))
  // Muse 17 Dec: the section stays, but its destinations come from the site's own fields now, not from the
  // dashboard's price document — that document is no longer read by the public page at all.
  assert.ok(landing.includes('supportInstapayUrl') && landing.includes('supportPaypalUrl'))
  assert.equal(landing.includes('pricing'), false)
})
