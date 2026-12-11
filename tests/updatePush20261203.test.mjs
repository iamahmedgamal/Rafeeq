// New-version server push (FCM topic «updates», feature approved by Ahmed 2026-12-03):
//   app side subscribes only after a granted registration, creates its own
//   channel, and guards external deep links. The sender workflow runs as the
//   last publish step with fixed approved strings (Ahmed, 2026-12-03) and no
//   Play link: the tap opens the app, where the in-app updater takes over.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const fb = readFileSync(new URL('../src/firebase.js', import.meta.url), 'utf8')
const ns = readFileSync(new URL('../src/utils/nativeSystem.js', import.meta.url), 'utf8')
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const java = readFileSync(new URL('../android-src/eg/rafeeq/app/RafeeqSystemPlugin.java', import.meta.url), 'utf8')

test('native plugin exposes subscribeUpdatesTopic bound to the updates topic', () => {
  assert.match(java, /public void subscribeUpdatesTopic\(final PluginCall call\)/)
  assert.match(java, /subscribeToTopic\("updates"\)/)
})
test('web bridge never throws and resolves a boolean', () => {
  assert.match(ns, /export const subscribeUpdatesTopic = \(\) => safe\(/)
})
test('topic subscription happens only inside the granted-registration success path', () => {
  const listener = fb.slice(fb.indexOf("addListener('registration'"), fb.indexOf("addListener('registrationError'"))
  assert.match(listener, /setDoc\(doc\(db,'fcmTokens'/)
  assert.match(listener, /subscribeUpdatesTopic/)
  assert.ok(listener.indexOf('setDoc') < listener.indexOf('subscribeUpdatesTopic'), 'subscribe after the token write')
  // never subscribed on the web path or before permission
  const enablePush = fb.slice(fb.indexOf('export const enablePush'))
  assert.doesNotMatch(enablePush, /subscribeUpdatesTopic/)
})
test('update pushes get their own low-priority channel', () => {
  assert.match(fb, /id:'rafeeq_updates',name:'تحديثات رفيق'/)
  const ch = fb.slice(fb.indexOf("id:'rafeeq_updates'"))
  assert.match(ch, /importance:3/)
})
test('tap opens only a play.google.com listing, nothing else external', () => {
  assert.match(app, /extra\?\.openUrl&&\/\^https:\\\/\\\/play\\.google\\.com\\\/\//)
  // 2026-12-11: the opener takes no URL from the payload any more - it opens the store listing or nothing.
  assert.match(app, /openPlayListing\(\)/)
  assert.doesNotMatch(app, /openUpdateInBrowser/)
})
test('sign-out still tears down everything (unregister removes the topic)', () => {
  assert.match(fb, /PushNotifications\.unregister\(\)/)
})

test('sender carries only Ahmed-approved fixed strings and no Play link', () => {
  const sc = readFileSync(new URL('../scripts/notify-update-push.mjs', import.meta.url), 'utf8')
  assert.match(sc, /const TITLE = 'رفيق اتحدّث 🎉'/)
  assert.match(sc, /const BODY = 'في تحديث جديد لرفيق. افتح التطبيق وحدّث دلوقتي'/)
  assert.doesNotMatch(sc, /PENDING_COPY|TITLE_TEMPLATE|whatsnew/)
  assert.doesNotMatch(sc, /PLAY_URL|openUrl|play\.google\.com/)
  assert.match(sc, /topic: TOPIC/)
  // Re-pinned: the sender now holds the channel name in one constant and passes it to channel_id, so the
  // assertion reads the constant and the field that consumes it. It still fails if the value changes, because
  // the constant itself is pinned here. Same channel, same value, one hop.
  assert.match(sc, /const CHANNEL = 'rafeeq_updates'/)
  assert.match(sc, /channel_id: CHANNEL/)
  assert.match(sc, /rafeeq-22196/)
})
test('publish job sends the push only after the public APK is verified live', () => {
  const wf = readFileSync(new URL('../.github/workflows/android-apk.yml', import.meta.url), 'utf8')
  const job = wf.slice(wf.indexOf('publish:'))
  assert.ok(job.indexOf('publish-android-release.sh') < job.indexOf('notify-update-push.mjs'), 'push step after the verified publish')
  assert.match(job, /FCM_SERVICE_ACCOUNT_JSON: \$\{\{ secrets\.FCM_SERVICE_ACCOUNT_JSON \}\}/)
  assert.doesNotMatch(job, /whatsnew-ar\.txt/)
})
