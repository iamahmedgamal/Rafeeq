// A dashboard edit has to reach a device that is already open, without paying a Firestore read for it.
//
// publishedConfig asks the pack manifest again when the app comes back to the foreground: the stored copy is inside
// the six-hour window, but the pack path is the one that costs no Firestore read. The manifest is cached for five
// minutes, so a check inside that window costs nothing, and a check after it costs one small manifest request - the
// pack itself is only fetched when its version actually changed. That is the whole cost claim, and it is what this
// test pins: an unchanged manifest must not re-fetch the pack.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MANIFEST_KEY } from '../src/utils/packManifest.js'
import { createPackClient, PACK_TTL_MS } from '../src/utils/packClient.js'

const mem = () => { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } }
const fakeCaches = () => {
  const files = new Map()
  const cache = {
    async match(key) { const hit = files.get(String(key)); return hit === undefined ? undefined : { ok: true, text: async () => hit } },
    async put(key, response) { files.set(String(key), await response.text()) },
    async delete(key) { return files.delete(key) },
    async keys() { return [...files.keys()].map(url => ({ url })) }
  }
  return { files, async open() { return cache }, async delete() { files.clear(); return true } }
}

const MANIFEST_URL = '/api/account?action=pack_manifest'
const packUrl = (name, version) => `/api/account?action=pack&name=${name}&v=${version}`
const V1 = 'aaaaaaaaaaaaaaaa'
const manifest = packs => ({ ok: true, status: 200, json: async () => ({ schemaVersion: 1, publishedAt: '2026-12-06T12:00:00.000Z', packs }) })
const packBody = (name, version, document) => ({ ok: true, status: 200, json: async () => ({ schemaVersion: 1, class: name, version, publishedAt: '2026-12-06T12:00:00.000Z', document }) })

test('a foreground re-check inside the manifest window costs no request at all', async () => {
  const calls = []
  const fetch = async url => {
    calls.push(String(url))
    if (String(url) === MANIFEST_URL) return manifest({ appContent: V1 })
    if (String(url) === packUrl('appContent', V1)) return packBody('appContent', V1, { version: 'doc-1' })
    return { ok: false, status: 404, json: async () => ({ error: 'Not found' }) }
  }
  let clock = 1000
  const client = createPackClient({ fetch, storage: mem(), cachesRef: fakeCaches(), now: () => clock })
  await client.load('appContent')
  const afterFirst = calls.length
  clock += 60e3
  const again = await client.load('appContent')
  assert.equal(calls.length, afterFirst, 'a check inside the five-minute window must not touch the network')
  assert.equal(again.value.document.version, 'doc-1')
})

test('a check after the window reads the manifest once and fetches no pack while the version is unchanged', async () => {
  const calls = []
  const fetch = async url => {
    calls.push(String(url))
    if (String(url) === MANIFEST_URL) return manifest({ appContent: V1 })
    if (String(url) === packUrl('appContent', V1)) return packBody('appContent', V1, { version: 'doc-1' })
    return { ok: false, status: 404, json: async () => ({ error: 'Not found' }) }
  }
  let clock = 1000
  const client = createPackClient({ fetch, storage: mem(), cachesRef: fakeCaches(), now: () => clock })
  await client.load('appContent')
  const afterFirst = calls.length
  clock += 6 * 60e3
  await client.load('appContent')
  const added = calls.slice(afterFirst)
  assert.deepEqual(added, [MANIFEST_URL], 'the re-check must cost one manifest read, not a pack read')
})

test('the app re-checks packed documents when it comes back to the foreground', () => {
  const source = readFileSync(new URL('../src/utils/publishedConfig.js', import.meta.url), 'utf8')
  const at = source.indexOf('if(ONE_SHOT_KINDS.includes(kind))')
  const block = source.slice(at, source.indexOf('const unsubscribe=subscribeConfig(kind', at))
  assert.ok(block.includes('readPackDocument(kind).then(packed=>{'), 'the one-shot branch reads the pack')
  assert.ok(block.includes('const recheckPack=()=>{'), 'the foreground re-check exists')
  assert.ok(/watchLiveControlTriggers\(\{[^}]*onChange:recheckPack/.test(block), 'the re-check is wired to the foreground triggers')
  assert.ok(!/recheckPack[\s\S]{0,400}getDoc\(/.test(block.slice(block.indexOf('const recheckPack'))), 'the re-check must not repeat the Firestore read')
  assert.equal(MANIFEST_KEY.length > 0, true)
  assert.equal(PACK_TTL_MS.appContent, 6 * 3600e3)
})

test('a device may not re-check more than once every five minutes, however many events it fires', () => {
  const source = readFileSync(new URL('../src/utils/publishedConfig.js', import.meta.url), 'utf8')
  // publishedConfig pulls React and the Firebase client in, so the floor is read from the source rather than imported.
  assert.ok(source.includes('export const PACK_RECHECK_FLOOR_MS = 5 * 60e3'), 'the floor is five minutes')
  const at = source.indexOf('const recheckPack=()=>{')
  const body = source.slice(at, source.indexOf('const detachPackTriggers', at))
  // The floor is read before the request, and the request only happens when the floor has passed.
  assert.ok(/const at=Date\.now\(\),last=lastPackCheck\.get\(kind\)\|\|0/.test(body), 'the re-check reads when it last asked')
  assert.ok(/if\(at-last<PACK_RECHECK_FLOOR_MS\)return/.test(body), 'an event inside the floor does nothing')
  assert.ok(body.indexOf('PACK_RECHECK_FLOOR_MS') < body.indexOf('readPackDocument(kind)'), 'the floor is checked before the read')
  // The first read marks the floor as used, so opening the app and focusing it in the same second asks once.
  const first = source.indexOf('lastPackCheck.set(kind,Date.now())')
  const initial = source.indexOf('readPackDocument(kind).then(packed=>{')
  assert.ok(first > 0 && first < initial, 'the launch read marks the floor before it reads')
})
