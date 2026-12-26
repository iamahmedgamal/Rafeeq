// The install page must not name a version the button no longer hands over.
//
// 19 Dec 2026: /install said «2.10.56 · بناء 398» while releases/latest/download/rafeeq.apk already served 2.11.1 build
// 458. The page is generated at build time, so a release that lands after a build leaves the page naming an older file
// than the one it downloads - a button that hands over one thing and says another. The page now reads the published
// release when it opens, from the same endpoint the button and the app's update check use, and the built text is only
// the fallback - labelled as such, so a failed read cannot pass for the latest version.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const reader = readFileSync(new URL('../public/install-release.js', import.meta.url), 'utf8')
const ar = readFileSync(new URL('../public/install.html', import.meta.url), 'utf8')
const en = readFileSync(new URL('../public/en/install.html', import.meta.url), 'utf8')

test('both install pages load the reader', () => {
  assert.match(ar, /<script src="\/install-release\.js" defer><\/script>/)
  assert.match(en, /<script src="\/install-release\.js" defer><\/script>/)
})

test('it reads the same endpoint the button uses, and validates the answer before printing it', () => {
  assert.match(reader, /\/api\/account\?action=android_release/)
  assert.match(reader, /d\.packageName === 'eg\.rafeeq\.app'/)
  assert.match(reader, /Number\.isSafeInteger\(d\.build\)/)
  assert.match(reader, /setAttribute\('href', d\.apkUrl\)/)
})

test('a failed or invalid read is labelled, never passed off as the latest version', () => {
  assert.match(reader, /تعذّر التحقق من إصدار الموقع الحالي/)
  assert.match(reader, /no version or file fingerprint is confirmed/)
  assert.match(reader, /return markFallback\(\)/, 'an invalid payload takes the fallback path')
})

test('the page keeps a working download when the read never happens', () => {
  // 23 Dec 2026: the store button is the way in and the APK is the alternative link under it, so the built link is
  // no longer a primary button - it is still in the markup, which is what this guards: a failed read cannot leave the
  // page with no way to download the file.
  assert.match(ar, /<a class="apk-dl" href="<!--APK_URL-->">/, 'the built link stays in the markup')
  assert.match(reader, /if \(!window\.fetch\) return markFallback\(\)/)
})

test('the verification section follows the file that is actually served', () => {
  assert.match(reader, /d\.apkSha256/, 'the served hash is read')
  assert.match(reader, /hashRow\(d\.apkSha256\)/, 'the printed hash is rebuilt from the receipt')
  assert.match(reader, /verification\.hidden = true/, 'no visible hash beats a hash for another build')
})
