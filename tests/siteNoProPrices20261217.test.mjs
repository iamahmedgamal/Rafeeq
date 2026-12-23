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

test('help, about and the services download card state the free claim precisely, with no Pro', () => {
  const ar = 'تحميل رفيق واستخدامه الأساسي مجانًا، ومن غير حساب.'
  const en = 'Downloading Rafeeq and using its basic features are free, with no account needed.'
  for (const f of ['public/help/index.html', 'public/about/index.html', 'public/services/index.html',
    'public/en/help/index.html', 'public/en/about/index.html', 'scripts/gen-seo.mjs']) {
    const src = read(f)
    assert.ok(!/\bPro\b/.test(src), f)
    // 23 Dec 2026: the help page asks its questions in the same Egyptian the landing page uses, so the question is
    // «رفيق مجاني؟» - a question, not the claim - and the answer under it keeps the precise wording. The rule here is
    // unchanged: no absolute free claim anywhere on these pages.
    const asked = src.split('\n').filter(line => /رفيق مجاني\؟|Is Rafeeq free\?/.test(line)).join(' ')
    const withoutQuestions = src.split('رفيق مجاني؟').join('').split('Is Rafeeq free?').join('')
    assert.ok(!withoutQuestions.includes('رفيق مجاني') && !/Rafeeq is free|free app/.test(withoutQuestions), `${f}: absolute free claim`)
    for (const price of ['34.99', '89.99', '299.99', '99.99', '339.99']) assert.ok(!src.includes(price), `${f}: ${price}`)
  }
  assert.ok(read('public/help/index.html').includes(`<h2>رفيق مجاني؟</h2><p>أيوه، ${ar}</p>`), 'the help page asks in the app\'s own voice and keeps the precise claim')
  assert.ok(read('public/about/index.html').includes(`<p>${ar}</p>`))
  assert.ok(read('public/services/index.html').includes(ar), 'services download card carries the claim')
  // The English question follows the Arabic one, which asks it in the app's own voice; the answer keeps the precise claim.
  assert.ok(read('public/en/help/index.html').includes(`<h2>Is Rafeeq free?</h2><p>Yes. ${en}</p>`))
  assert.ok(read('public/en/about/index.html').includes(en))
  const gen = read('scripts/gen-seo.mjs')
  assert.ok(gen.includes(ar) && gen.includes(en), 'generator carries both lines, so regeneration keeps the claim')
})
test('support stays: the two donation buttons are not prices', () => {
  const landing = read('src/site/SiteLanding.jsx')
  assert.ok(landing.includes('id="support"'))
  // Muse 17 Dec: the section stays, but its destinations come from the site's own fields now, not from the
  // dashboard's price document — that document is no longer read by the public page at all.
  assert.ok(landing.includes('supportInstapayUrl') && landing.includes('supportPaypalUrl'))
  assert.equal(landing.includes('pricing'), false)
})
