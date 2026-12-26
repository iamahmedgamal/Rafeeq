// The public site introduces the app and hands over the download. It is not a copy of the app: nothing on
// it searches or browses the app's content, and support is two big buttons at the foot of the page.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const landing = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/site/site.css', import.meta.url), 'utf8')
const copy = readFileSync(new URL('../src/site/landingCopy.js', import.meta.url), 'utf8')

test('the site has no guide search and no guide entries', () => {
  assert.ok(!landing.includes('GuideFinder'))
  assert.ok(!landing.includes('SITE_NAV'))
  assert.ok(!/type="search"|role="search"/.test(landing), 'no search field on the public site')
  for (const href of ['/services/', '/transit/', '/schools/', '/support/'])
    assert.ok(!landing.includes(`href="${href}"`), `no ${href} entry on the landing`)
})

test('the hero names the app and its promise, with a clear download', () => {
  assert.ok(copy.includes("'معاك في كل خطوة'"))
  assert.ok(landing.includes("landingCopyLines('landingTitle', lang)"))
  // 23 Dec 2026 (Ahmed): the store button is the way in and the direct APK is the alternative underneath it. The hero
  // used to hand out the APK as the primary button; the rule this test holds is unchanged - the hero carries a clear
  // download - so what it looks for is the store button as the primary and the APK note behind the switch.
  assert.ok(landing.includes('<PlayBadge href={playHref} top={playTop} name={playName} size="rs-play-lg" />'), 'the store button is the hero CTA')
  assert.ok(landing.includes('{playHref && apkNote && <p className="rs-cta-note rs-apk-note">{apkNote}</p>}'), 'and the APK line follows it, behind the switch, when the store button is there')
  // W08 (26 Dec 2026): the two CTA fallbacks handed out the APK whatever the switch said, and the badge vanished when
  // the settings read failed. The listing is live now, so the front page always has a way in, and the APK only ever
  // renders behind the one switch.
  assert.ok(landing.includes('const playHref = playStoreUrl || PLAY_LISTING_URL'), 'a settings read that fails still leaves the listing as the way in')
  const apkButtons = landing.match(/dlUrl \? <a/g) || []
  const guarded = landing.match(/SHOW_DIRECT_APK && dlUrl \? <a/g) || []
  assert.ok(guarded.length >= 2, 'the APK button is gone from both CTAs')
  assert.equal(apkButtons.length, guarded.length, 'an APK button renders without asking the switch')
  assert.ok(landing.includes('SHOW_DIRECT_APK && dlUrl'), 'the APK line reads the one switch')
})

// 26 Dec 2026 (main): «الصفحة الرئيسية هي اللي الناس بتوصلها الأول... من غير JS مفيش أي طريق للتطبيق». The shell the
// server sends has to carry the store link itself - a slow connection, a blocked script or a data-saving browser must
// still find a way in, exactly like /install.
test('the front page carries the store link in the markup, before any script runs', () => {
  const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const PLAY = 'https://play.google.com/store/apps/details?id=eg.rafeeq.app'
  // Both shells: the one shown while the bundle loads, and the one shown when scripts are off.
  const written = shell.match(/<a href="https:\/\/play\.google\.com\/store\/apps\/details\?id=eg\.rafeeq\.app"[^>]*>/g) || []
  assert.equal(written.length, 2, 'the store link is missing from the loading shell or the no-script shell')
  assert.ok(shell.includes('<noscript>'), 'the no-script shell is gone')
  const noScript = shell.slice(shell.indexOf('<noscript>'), shell.indexOf('</noscript>'))
  assert.ok(noScript.includes(PLAY), 'a reader with no JavaScript still has no way into the app')
  const loading = shell.slice(shell.indexOf('id="app-fallback"'), shell.indexOf('<noscript>'))
  assert.ok(loading.includes(PLAY), 'a reader whose bundle is slow still has no way into the app')
  for (const part of [noScript, loading]) assert.doesNotMatch(part, /\bhidden\b/, 'the way in is hidden until a script runs')
  const dist = ['dist-site/index.html', 'dist/index.html'].find(f => existsSync(f))
  if (dist) assert.ok(readFileSync(dist, 'utf8').includes(PLAY), 'the built home page dropped the written store link')
})

test('the five sections are introduced, and no stale screenshot is shown', () => {
  for (const title of ['صلاتك ومصحفك', 'خلّص ورقك', 'مواصلاتك', 'اسأل مجرب', 'مصروفاتك'])
    assert.ok(landing.includes(title), title)
  // Muse 17 Dec: the mockups came off the site until fresh captures exist — the old images were from an earlier
  // build and showing them says the app looks like that today. An empty map switches every mockup off, and no
  // screenshot path may survive in the page or on disk.
  assert.ok(landing.includes('const SHOTS = {}'), 'the mockup map is empty')
  for (const shot of ['home', 'transit', 'worship']) {
    assert.equal(landing.includes(`/landing/screens/${shot}.`), false, shot + ' must not be referenced')
    assert.equal(existsSync(new URL(`../public/landing/screens/${shot}.webp`, import.meta.url)), false, shot + ' file must be gone')
  }
})

test('support is two big buttons at the foot of the page, with the real logos and links', () => {
  assert.ok(landing.includes('id="support"'))
  assert.ok(landing.includes('<InstaPayLogo'))
  assert.ok(landing.includes('<PayPalLogo'))
  // Muse 17 Dec: the buttons keep their real logos, and their destinations now come from the site's own two fields
  // (supportInstapayUrl / supportPaypalUrl). The page stopped resolving a destination from the dashboard's price
  // document, so the old *UrlFor(pricing) call is what must not come back.
  assert.ok(landing.includes('href={supportInstapayUrl}'))
  assert.ok(landing.includes('href={supportPaypalUrl}'))
  assert.ok(landing.indexOf('id="support"') > landing.indexOf('id="faq"'), 'support sits at the foot of the page')
  assert.ok(landing.indexOf('id="support"') < landing.indexOf('rs-footer'), 'support sits above the footer')
})

test('no removed section and no paid-tier wording on the public site', () => {
  assert.ok(!landing.includes('بيتك'))
  assert.ok(!/\bPro\b/.test(landing.replace(/Provider|Proof/g, '')))
  // Ahmed 2026-12-17: no prices and no plans on the public site either
  for (const gone of ['باقات', '34.99', '89.99', '299.99', 'PLAN_PRICES', 'proPrice', 'landingShowPlans', 'id="plans"', '#plans', 'rs-plans'])
    assert.ok(!landing.includes(gone) && !css.includes(gone), gone)
  // 23 Dec 2026: the landing's FAQ and the help page read from one list (src/site/helpFaq.js), so the precise free
  // answer lives there and the landing renders it from that source.
  assert.ok(readFileSync(new URL('../src/site/helpFaq.js', import.meta.url), 'utf8').includes('أيوه، تحميل رفيق واستخدامه الأساسي مجانًا، ومن غير حساب.'))
  assert.ok(landing.includes('landingFaqFor('), 'the landing renders the shared FAQ')
  assert.ok(!/[٠-٩]/.test(landing), 'western digits only')
})

test('motion is calm, ordered, and respects reduced motion', () => {
  assert.ok(css.includes('@media (prefers-reduced-motion: no-preference)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(css.includes('.rs-reveal.rs-in'))
  assert.ok(css.includes('calc(var(--rs-i, 0) * 70ms)'), 'reveals arrive in their numbered order')
})
