// 2026-12-11: the owner wants the site APK to keep updating itself while the store build never can. That is the one
// build difference left, and it is carried by VITE_STORE_BUILD: the store build gets no installer, no
// REQUEST_INSTALL_PACKAGES and no in-app update check; the APK build keeps all three.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const flavours = read('src/utils/buildFlavours.js')
const updater = read('src/utils/updater.js')
const app = read('src/App.jsx')

test('the flag is read from the build, once, in its own module', () => {
  assert.ok(flavours.includes("import.meta.env?.VITE_STORE_BUILD === '1'"))
  assert.ok(updater.includes("import { STORE_BUILD } from './buildFlavours.js'"))
  assert.ok(!/import\.meta\.env\?\.VITE_STORE_BUILD/.test(updater), 'the updater reads the flag, not the env')
})

test('the store build is off: no check, no install, no OTA, and the link goes to the listing', () => {
  const guards = updater.match(/if \(STORE_BUILD\) return/g) || []
  assert.equal(guards.length, 3, 'checkForAppUpdate, applyOtaOrStoreUpdate and downloadAndInstallApk are each guarded')
  assert.ok(updater.includes('const target = STORE_BUILD ? PLAY_LISTING_URL : url'), 'the opener follows the build')
})

test('the app shows the update row and the prompt only where an update can be installed', () => {
  assert.ok(app.includes('{!STORE_BUILD&&<PfRow icon={RefreshCw}'), 'the profile row is APK-only')
  assert.ok(app.includes('if(STORE_BUILD){openUpdateInBrowser(PLAY_LISTING_URL);return}'), 'the blocking screen sends the store build to the listing')
  assert.ok(app.includes('appUpdate.mode===\'optional\''), 'the APK build still offers the update')
})

test('the store build is built with the flag, and the APK build is not', () => {
  const wf = read('.github/workflows/android-apk.yml')
  assert.ok(/VITE_PLAY_BUILD=1 VITE_STORE_BUILD=1 npm run build/.test(wf), 'the AAB step sets the store flag')
  assert.ok(/VITE_STORE_BUILD/.test(wf))
  const aab = read('scripts/build-play-aab.sh')
  assert.ok(/VITE_PLAY_BUILD=1 VITE_STORE_BUILD=1 npm run build/.test(aab))
})

test('the APK build still carries the installer and its permission; the store build strips both', () => {
  const wf = read('.github/workflows/android-apk.yml')
  assert.ok(wf.includes('cp android-src/eg/rafeeq/app/*.java'), 'the APK build copies the native sources')
  assert.ok(wf.includes('registerPlugin(ApkInstallerPlugin.class);'), 'and registers the installer')
  const perms = read('scripts/direct-apk-permissions.sh')
  assert.ok(perms.includes('REQUEST_INSTALL_PACKAGES'), 'the APK manifest asks for the install permission')
  const strip = read('scripts/play-strip-installer.sh')
  assert.ok(strip.includes('REQUEST_INSTALL_PACKAGES') && strip.includes('ApkInstallerPlugin'), 'and the store build removes it')
  assert.ok(read('scripts/build-play-aab.sh').includes('play-strip-installer.sh apply'))
})
