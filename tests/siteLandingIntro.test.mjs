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
  assert.ok(landing.includes('<DownloadLink {...download} big />'))
})

test('the five sections are introduced, with the current screenshots on disk', () => {
  for (const title of ['صلاتك ومصحفك', 'خلّص ورقك', 'مواصلاتك', 'اسأل مجرب', 'مصروفاتك'])
    assert.ok(landing.includes(title), title)
  for (const shot of ['home', 'waraq', 'transit', 'worship', 'expenses', 'qibla', 'listen', 'account']) {
    const ext = ['home', 'transit', 'worship'].includes(shot) ? 'webp' : 'svg'
    assert.ok(landing.includes(`/landing/screens/${shot}.${ext}`), shot)
    assert.ok(existsSync(new URL(`../public/landing/screens/${shot}.${ext}`, import.meta.url)), `${shot} file`)
  }
})

test('support is two big buttons at the foot of the page, with the real logos and links', () => {
  assert.ok(landing.includes('id="support"'))
  assert.ok(landing.includes('<InstaPayLogo'))
  assert.ok(landing.includes('<PayPalLogo'))
  assert.ok(landing.includes('href={instapayUrlFor(pricing)}'))
  assert.ok(landing.includes('href={paypalUrlFor(pricing)}'))
  assert.ok(landing.indexOf('id="support"') > landing.indexOf('id="faq"'), 'support sits at the foot of the page')
  assert.ok(landing.indexOf('id="support"') < landing.indexOf('rs-footer'), 'support sits above the footer')
})

test('no removed section and no paid-tier wording on the public site', () => {
  assert.ok(!landing.includes('بيتك'))
  assert.ok(!/\bPro\b/.test(landing.replace(/Provider|Proof/g, '')))
  assert.ok(!/[٠-٩]/.test(landing), 'western digits only')
})

test('motion is calm, ordered, and respects reduced motion', () => {
  assert.ok(css.includes('@media (prefers-reduced-motion: no-preference)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(css.includes('.rs-reveal.rs-in'))
  assert.ok(css.includes('calc(var(--rs-i, 0) * 70ms)'), 'reveals arrive in their numbered order')
})
