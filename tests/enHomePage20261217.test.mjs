// 17 Dec (Muse's call, passed through Ahmed): /en must answer with English chrome, never the Arabic 404.
// 19 Dec (the owner's acceptance list): it must be the English version of the SAME landing, not a separate small page,
// and the language button must change the address. So /en serves the app's own shell, withEnglishShell() rewrites its
// language and head, and the React landing takes its language from the path. This test pins that arrangement and the
// absence of the old generated page.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const mw = fs.readFileSync('functions/_middleware.js', 'utf8')
const landing = fs.readFileSync('src/site/SiteLanding.jsx', 'utf8')
const shell = fs.readFileSync('index.html', 'utf8')

test('/en is answered by the app shell, and no separate page can answer it instead', () => {
  assert.ok(!fs.existsSync('public/en/index.html'), 'public/en/index.html is back: /en would serve a different page from /')
  assert.match(mw, /if \(path === "\/en"\) \{\s*const shell = await context\.env\.ASSETS\.fetch\(new URL\("\/index\.html", url\)\)/, '/en must fetch the app shell')
  assert.match(mw, /path === "\/en" \? await withEnglishShell\(handled\)/, 'the shell is rewritten to English for /en')
  const generator = fs.readFileSync('scripts/gen-seo.mjs', 'utf8')
  assert.ok(!generator.includes("['/en/',"), 'the generator must stop writing a page for /en')
  assert.ok(generator.includes("urls.push('/en/')"), '/en is still a real address and stays in the sitemap')
})

test('the shell carries the pair, so a crawler reads both languages from either address', () => {
  for (const [lang, href] of [['ar', '%SITE_ORIGIN%/'], ['en', '%SITE_ORIGIN%/en/'], ['x-default', '%SITE_ORIGIN%/']]) {
    assert.ok(shell.includes(`hreflang="${lang}" href="${href}"`), 'missing hreflang ' + lang)
  }
  assert.ok(shell.includes('<link rel="canonical" href="%SITE_ORIGIN%/"/>'), 'the Arabic canonical stays')
})

test('the landing reads its language from the address and the button moves the address', () => {
  assert.match(landing, /function pathLang\(\)/, 'the landing decides from the path')
  assert.match(landing, /useState\(pathLang\)/, 'the initial language comes from the path, not the saved preference alone')
  assert.match(landing, /history\.pushState\(\{ lang: next \}, '', url\)/, 'the toggle moves the URL')
  assert.match(landing, /const url = next === 'en' \? '\/en\/' : '\/'/, 'the two addresses are / and /en/')
  assert.match(landing, /addEventListener\('popstate'/, 'the back button re-reads the path')
  assert.match(landing, /setSavedLang\(next\)/, 'the choice is still remembered for the app')
})
