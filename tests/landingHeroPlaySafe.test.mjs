import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// The public landing page is what a Play reviewer opens first. Its hero line must not mention vaccines,
// whatever the build flag says, and the landing-only build must also drop the family wording from the head.
const landing=fs.readFileSync(new URL('../src/site/SiteLanding.jsx',import.meta.url),'utf8')
const vite=fs.readFileSync(new URL('../vite.config.js',import.meta.url),'utf8')
test('landing hero subtitle has no health or vaccine wording and no build-flag branch',()=>{
  const line=landing.split('\n').find(l=>l.includes('className="rs-sub"'))
  assert.ok(line,'hero subtitle line present')
  assert.ok(!/HEALTH_FEATURES/.test(line),'hero subtitle must not branch on HEALTH_FEATURES')
  assert.ok(!/تطعيم|ولادك|vaccin|medicine|دواء/i.test(line),'hero subtitle must not mention vaccines or medicine')
})
// The hero phones are the current build's own screens (home in front, worship behind). The old card, family
// and ai captures are gone from the site and must not come back.
test('the hero phones use the current build screens only',()=>{
  const back=landing.split('\n').find(l=>l.includes('rs-phone-back'))
  assert.ok(back,'hero back phone present')
  assert.ok(!/SHOTS\.(family|cards|ai|services)\b/.test(landing),'no old capture is referenced anywhere on the site')
  // Muse 17 Dec: the captures were stale and came off the site, so the hero phones render nothing until fresh ones
  // exist. What this test still guards is that no old or drawn capture is referenced anywhere.
  assert.ok(/SHOTS = \{\}/.test(landing),'the mockup map is empty')
  assert.ok(!/landing\/screens\/(home|transit|worship)\./.test(landing),'no capture is referenced')
})
test('the page head carries no family wording for any build to strip',()=>{
  const head=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')
  for(const phrase of ['رعاية الأسرة','تطعيمات الأطفال','الأسرة'])
    assert.ok(!head.includes(phrase),'index.html still advertises '+phrase)
})
test('public landing-only build runs on the Play flag and swaps in the Play policy pages',()=>{
  assert.match(vite,/closeBundle\(\)\{if\(playBuild\)prunePlayPublic\(playOut\);else if\(landingOnly\)prunePlayPublic\(playOut,\{dropMedicalGuides:false\}\)\}/)
})
test('landing-only build drops the family-tab routing (health words) from its service worker copy',()=>{
  assert.match(vite,/line\.includes\('tab=family'\)/)
  const sw=fs.readFileSync(new URL('../public/firebase-messaging-sw.js',import.meta.url),'utf8')
  const kept=sw.split('\n').filter(line=>!line.includes('tab=family')).join('\n')
  for(const word of ['تطعيم','دواء','جرعة','حرارة','أسرتك','بيتك','طفل','ولادك'])assert.ok(!kept.includes(word),`landing service worker still contains ${word}`)
})
test('install guide page exists, is routed, linked from the landing, and carries no health wording',()=>{
  const page=fs.readFileSync(new URL('../public/install.html',import.meta.url),'utf8')
  assert.ok(!/تطعيم|ولادك|دواء|أدوية|الأسرة|رعاية/.test(page))
  assert.ok(/github\.com\/iamahmedgamal\/Rafeeq-eg\/releases/.test(page))
  assert.ok(landing.includes("'/install.html'")&&landing.includes("'/en/install.html'"),'install link follows the site language')
  assert.ok(fs.readFileSync(new URL('../functions/_middleware.js',import.meta.url),'utf8').includes('"/install"'))
})

// Rewritten when the click moved from one-per-session to one-per-browser-per-version: a second click in a later
// session is the same person intending one download, so the guard moved from sessionStorage to localStorage.
test('landing: no visit logging or sign-in on load; one download click per version per browser, never blocks', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes('landing_visit') && !src.includes('rfq_visit_logged'))
  assert.ok(!/ensureAuth|signInAnonymously/.test(src))
  assert.ok(!/sessionStorage/.test(src), 'the click guard no longer resets every session')
  assert.ok(/downloadOnce\(globalThis\.localStorage, v\)/.test(src))
  assert.ok(/landing_download:\$\{v\}/.test(src))
  assert.ok(/auth\.currentUser\?\.uid/.test(src))
  assert.ok(/logDownloadClick\(androidRelease\?\.version\); setInstallHelp\(true\)/.test(src))
})
