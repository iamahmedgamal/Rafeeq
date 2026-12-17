// 2026-12-17: a deploy reached build-info.json but the browser kept rendering an older admin chunk, so a shipped
// fix was invisible to anyone who had opened the panel before. Three things have to be true for that not to happen:
// the app shell is never stored by the browser, every cache but the live one is dropped on activate, and build-info
// names the asset files actually running so "which code is live" is answerable without reading a bundle.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const sw = read('public/sw.js')
const headers = read('public/_headers')
const vite = read('vite.config.js')

test('the service worker drops every cache it is not using, not a hand-kept list', () => {
  // A list of previous cache names can only name the releases someone remembered to add. The build number lives in
  // the cache name, so the rule that survives every release is "keep the two live caches, delete the rest".
  assert.ok(!/LEGACY_APP_CACHES/.test(sw), 'the hand-kept legacy cache list is back')
  assert.match(sw, /keys\.filter\(/, 'activate must filter the existing caches')
  assert.match(sw, /startsWith\('rafeeq-'\)/, 'the purge must cover every rafeeq cache')
  assert.match(sw, /key !== APP_CACHE/, 'the live app cache must survive the purge')
  assert.match(sw, /key !== MUSHAF_CACHE/, 'the offline mushaf cache must survive the purge')
  assert.match(sw, /skipWaiting/, 'a new worker must not wait behind the old one')
  assert.match(sw, /clients\.claim/, 'the new worker must take over the open pages')
})

test('the app shell is never stored, so a new deploy is what a phone asks for next', () => {
  // Each block is a path line followed by its rules; read them the way the host does.
  const blocks = headers.split(/\n(?=\/)/).map(block => ({
    path: block.split('\n')[0].trim(),
    rules: block
  }))
  const ruleFor = path => blocks.find(block => block.path === path)
  for (const path of ['/', '/index.html']) {
    const block = ruleFor(path)
    assert.ok(block, `_headers has no block for ${path}`)
    assert.match(block.rules, /Cache-Control:\s*no-store/, `${path} is still stored by the browser`)
  }
})

test('build-info names the asset files that are actually running', () => {
  assert.match(vite, /assetsHash/, 'build-info.json does not carry an assetsHash')
  assert.match(vite, /fileName:'build-info\.json'/)
})
