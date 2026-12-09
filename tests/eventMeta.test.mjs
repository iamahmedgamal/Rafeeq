import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { eventEnv, eventPlatform, deviceIdFor, eventMeta, eventDocId, downloadOnce } from '../src/utils/eventMeta.js'
import { isDownloadClick } from '../src/admin/eventKinds.js'

const firebase = fs.readFileSync(new URL('../src/firebase.js', import.meta.url), 'utf8')
const landing = fs.readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
const timeline = fs.readFileSync(new URL('../src/admin/ActivityTimeline.jsx', import.meta.url), 'utf8')

const store = () => {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m }
}

// A preview deploy and a localhost run must never be counted as production traffic. That mix-up is what made a
// click count read like app activity.
test('only the canonical site host is production', () => {
  assert.equal(eventEnv('rafeeq-eg.pages.dev', 'rafeeq-eg.pages.dev'), 'prod')
  assert.equal(eventEnv('rafeeq-eg.pages.dev'), 'prod')
  assert.equal(eventEnv('abc123.rafeeq-eg.pages.dev', 'rafeeq-eg.pages.dev'), 'test')
  assert.equal(eventEnv('localhost', 'rafeeq-eg.pages.dev'), 'test')
  assert.equal(eventEnv('127.0.0.1', 'rafeeq-eg.pages.dev'), 'test')
  assert.equal(eventEnv('', 'rafeeq-eg.pages.dev'), 'test')
  assert.equal(eventEnv(undefined, 'rafeeq-eg.pages.dev'), 'test')
})

test('platform is web unless the app is running natively, and the native case splits android from ios', () => {
  assert.equal(eventPlatform({}), 'web')
  assert.equal(eventPlatform({ native: false, userAgent: 'Mozilla/5.0 (Linux; Android 14)' }), 'web')
  assert.equal(eventPlatform({ native: true, userAgent: 'Mozilla/5.0 (Linux; Android 14)' }), 'android')
  assert.equal(eventPlatform({ native: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' }), 'ios')
})

test('a device id is random, stable in the browser, and read from nothing about the device', () => {
  const s = store()
  const first = deviceIdFor(s)
  assert.match(first, /^[a-z0-9-]{16,64}$/)
  assert.equal(deviceIdFor(s), first)
  assert.equal(deviceIdFor(store()).length >= 16, true)
  assert.notEqual(deviceIdFor(store()), deviceIdFor(store()))
  assert.equal(deviceIdFor(null), '')
})

test('eventMeta carries all three fields for a row written now', () => {
  const meta = eventMeta({ storage: store(), hostname: 'rafeeq-eg.pages.dev', userAgent: 'Mozilla/5.0' })
  assert.deepEqual(Object.keys(meta).sort(), ['deviceId', 'env', 'platform'])
  assert.equal(meta.env, 'prod')
  assert.equal(meta.platform, 'web')
  assert.match(meta.deviceId, /^[a-z0-9-]{16,64}$/)
  // The installed app runs in a WebView whose host is not the site; it is production because it is the app.
  const native = eventMeta({ storage: store(), hostname: 'localhost', native: true, userAgent: 'Mozilla/5.0 (Linux; Android 14)' })
  assert.equal(native.env, 'prod')
  assert.equal(native.platform, 'android')
  const debugWeb = eventMeta({ storage: store(), hostname: 'localhost', native: false })
  assert.equal(debugWeb.env, 'test')
})

test('both write paths stamp the row with the meta fields and keep p, ts and u', () => {
  const log = firebase.match(/export const log=async p=>\{[\s\S]*?\}catch\{\}\}/)[0]
  assert.match(log, /\{p,ts:serverTimestamp\(\),u:u\.uid,\.\.\.meta\}/)
  assert.match(log, /eventMeta\(/)
  // One row per account per event: the write is an addressed setDoc, not an addDoc that appends another row.
  assert.match(log, /setDoc\(doc\(db,'events',id\)/)
  const click = landing.match(/export function logDownloadClick[\s\S]*?\n\}/)[0]
  assert.match(click, /\{ p: `landing_download:\$\{v\}`, ts: serverTimestamp\(\), u: uid, \.\.\.meta, v \}/)
  assert.match(click, /setDoc\(doc\(db, 'events', eventDocId\(uid, `landing_download:\$\{v\}`\)\)/)
  assert.match(click, /downloadOnce\(globalThis\.localStorage, v\)/)
})

test('the event id is fixed by the account and the event, so a repeat cannot raise a counter', () => {
  assert.equal(eventDocId('u1', 'install'), 'u1_install')
  assert.equal(eventDocId('u1', 'landing_download:2.10.58'), 'u1_dl_2.10.58')
  assert.equal(eventDocId('u1', 'landing_visit'), '')
  assert.equal(eventDocId('', 'install'), '')
  assert.notEqual(eventDocId('u1', 'install'), eventDocId('u2', 'install'))
})

// Hundreds of rows already exist with only p, ts and u. If the read needed env, platform or deviceId they would
// vanish from the timeline on the day this shipped, so the reader must ignore the new fields entirely.
test('a row written before this change still reads: the timeline asks for nothing the new fields carry', () => {
  assert.doesNotMatch(timeline, /deviceId|\benv\b|platform/)
  const legacy = { p: 'install', ts: { seconds: 1796000000 }, u: 'abcdefgh1234' }
  const fresh = { p: 'install', ts: { seconds: 1796000000 }, u: 'abcdefgh1234', env: 'prod', platform: 'web', deviceId: 'abc-1234567890123456' }
  for (const row of [legacy, fresh]) {
    assert.equal(row.p, 'install')
    assert.equal(isDownloadClick(row.p), false)
    assert.equal(String(row.u).slice(-4), '1234')
  }
  assert.equal(isDownloadClick(legacy.p), isDownloadClick(fresh.p))
})

test('one browser clicking download twice is one event, and a new version is a new event', () => {
  const s = store()
  assert.equal(downloadOnce(s, '2.10.55'), true)
  assert.equal(downloadOnce(s, '2.10.55'), false)
  assert.equal(downloadOnce(s, '2.10.56'), true)
  // Old exact-kind clicks and versioned clicks are both still read as download clicks.
  assert.equal(isDownloadClick('landing_download'), true)
  assert.equal(isDownloadClick('landing_download:2.10.55'), true)
  assert.equal(isDownloadClick('install'), false)
})
