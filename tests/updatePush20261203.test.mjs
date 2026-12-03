// New-version server push (FCM topic «updates», feature approved by Ahmed 2026-12-03):
//   app side subscribes only after a granted registration, creates its own
//   channel, and opens only the Play listing on tap. The sender workflow lives
//   in the public releases repo and reads the approved store whatsnew file.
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
  assert.match(app, /openUpdateInBrowser\(String\(extra\.openUrl\)\)/)
})
test('sign-out still tears down everything (unregister removes the topic)', () => {
  assert.match(fb, /PushNotifications\.unregister\(\)/)
})
