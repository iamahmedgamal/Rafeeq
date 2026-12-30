// Ahmed 2026-12-17: full English site, zero mistakes — a language switcher, real LTR,
// every site text translated, no Arabic leaking into the English rendering, and still
// no prices and no paid tier anywhere on the site.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { resolveLandingSettings } from '../src/site/settings.js'
import { landingCopyDefault, landingCopyLines } from '../src/site/landingCopy.js'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const ARABIC = /[\u0600-\u06FF]/

test('landing reads the saved language and offers a switcher', () => {
  const src = read('src/site/SiteLanding.jsx')
  // 19 Dec: on the public site the address decides the language (/ is Arabic, /en is English) and the saved choice is
  // what the switcher writes back, so the landing keeps both halves of the preference.
  assert.ok(src.includes('useState(pathLang)'), 'language comes from the address')
  assert.ok(src.includes('setSavedLang(next)'), 'the switcher still remembers the choice')
  assert.ok(!src.includes("const lang='ar'"), 'language is no longer pinned to Arabic')
  assert.ok(src.includes('rs-lang-btn'), 'switcher button renders in the nav')
  assert.ok(src.includes("dir={en ? 'ltr' : 'rtl'}"), 'direction flips with the language')
})

test('every tx pair on the landing has a non-Arabic English side', () => {
  const src = read('src/site/SiteLanding.jsx')
  const pairs = [...src.matchAll(/tx\('((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'\)/g)]
  // The «ادعم رفيق» section left with its eight strings (29 Dec 2026), so the floor is 90.
  assert.ok(pairs.length >= 90, `expected 90+ translated strings, found ${pairs.length}`)
  for (const [, ar, en] of pairs) {
    assert.ok(en.trim(), `empty English for: ${ar}`)
    // The switcher names the target language in that language, by design.
    if (en === 'التبديل للعربية') continue
    assert.ok(!ARABIC.test(en), `Arabic leaked into English: ${en}`)
  }
})

test('default landing copy exists in English with no Arabic', () => {
  for (const key of ['landingTitle', 'landingSubtitle', 'landingCta']) {
    const lines = landingCopyLines(key, 'en')
    assert.ok(lines.length && lines.every(l => l && !ARABIC.test(l)), key)
  }
  assert.ok(!ARABIC.test(landingCopyDefault('landingSubtitle', 'en')))
})

test('dashboard Arabic copy never leaks into the English site', () => {
  const cfg = {
    landingTitle: 'عنوان عربي', landingSubtitle: 'نص عربي', landingCta: 'حمّل',
    landingNotice: 'تنبيه عربي', landingBadge: 'شارة عربية',
    customFaqs: [{ q: 'سؤال؟', a: 'جواب' }, { qEn: 'Question?', aEn: 'Answer' }]
  }
  const en = resolveLandingSettings(cfg, 'en', 'https://downloads.example.test/rafeeq.apk')
  for (const [key, value] of Object.entries(en.copy)) {
    assert.ok(!ARABIC.test(value), `${key} leaked Arabic: ${value}`)
  }
  assert.deepEqual(en.customFaqs, [['Question?', 'Answer']])
  const ar = resolveLandingSettings(cfg, 'ar', 'https://downloads.example.test/rafeeq.apk')
  assert.equal(ar.copy.landingTitle, 'عنوان عربي')
})

test('English static pages exist, are LTR, and carry no Arabic beyond the switcher word', () => {
  const pages = ['public/en/install.html', 'public/en/privacy.html', 'public/en/terms.html',
    'public/en/help/index.html', 'public/en/about/index.html', 'public/en/support/index.html',
    'public/en/transit/index.html', 'public/en/schools/index.html']
  for (const f of pages) {
    assert.ok(existsSync(new URL('../' + f, import.meta.url)), f)
    const html = read(f)
    assert.ok(html.includes('<html lang="en" dir="ltr">'), `${f} is English LTR`)
    const withoutSwitcher = html.replaceAll('العربية', '')
    assert.ok(!ARABIC.test(withoutSwitcher), `${f} leaked Arabic`)
    assert.ok(!/\bPro\b/.test(html.replace(/Protect|product|provided|properly/g, '')) || f.includes('privacy'),
      `${f}: no paid tier on the site (privacy legal disclosure excepted)`)
    for (const price of ['34.99', '89.99', '299.99', '99.99', '339.99']) {
      assert.ok(!html.includes(price), `${f}: ${price}`)
    }
  }
})

test('Arabic static pages link to their English twin', () => {
  for (const [f, href] of [['public/install.html', '/en/install.html'],
    ['public/privacy.html', '/en/privacy.html'], ['public/terms.html', '/en/terms.html']]) {
    assert.ok(read(f).includes(`href="${href}"`), f)
  }
})

test('English static pages link within the English site and declare canonical alternates', () => {
  for (const f of ['public/en/install.html', 'public/en/privacy.html', 'public/en/terms.html']) {
    const html = read(f)
    assert.ok(!html.includes('href="/"'), `${f}: home links stay in English`)
    assert.ok(!html.includes('href="/delete-account'), `${f}: deletion links stay in English`)
    assert.ok(!html.includes('href="/en/privacy.html"'), `${f}: clean privacy URL`)
    assert.ok(!html.includes('href="/en/terms.html"'), `${f}: clean terms URL`)
    assert.ok(html.includes('href="/en/delete-account"'), `${f}: English deletion page`)
    assert.ok(html.includes('lang="ar"'), `${f}: Arabic switcher kept`)
  }
  for (const [f, slug] of [['public/en/privacy.html', 'privacy'], ['public/en/terms.html', 'terms']]) {
    const html = read(f)
    assert.ok(html.includes(`<link rel="canonical" href="https://rafeeq-eg.pages.dev/en/${slug}">`), `${f}: canonical`)
    assert.ok(html.includes(`hreflang="en" href="https://rafeeq-eg.pages.dev/en/${slug}"`), `${f}: English alternate`)
    assert.ok(html.includes(`hreflang="x-default" href="https://rafeeq-eg.pages.dev/${slug}"`), `${f}: x-default alternate`)
  }
  // 19 Dec: /en is the English version of the same landing, served by the app shell, so the pair is declared on that
  // shell (index.html, with %SITE_ORIGIN% substituted at build time) instead of on a generated English home page.
  const shell = read('index.html')
  assert.ok(shell.includes('hreflang="ar" href="%SITE_ORIGIN%/"'), 'home: Arabic alternate')
  assert.ok(shell.includes('hreflang="en" href="%SITE_ORIGIN%/en/"'), 'home: English alternate')
  assert.ok(shell.includes('hreflang="x-default" href="%SITE_ORIGIN%/"'), 'home: x-default alternate')
  assert.ok(read('public/privacy-style.css').includes(
    '.site-footer nav a{display:inline-flex;align-items:center;min-height:44px}'),
    'footer links keep a 44px touch target')
})
