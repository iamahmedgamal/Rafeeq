// The landing build must not prune what the installed app fetches at runtime.
//
// Measured 19 Dec 2026: /audio/adhan/ahmed_al_imadi.ogg, /audio/adhan/mishary_afasy_fajr.ogg,
// /audio/adhan/dua_after_adhan.ogg and /audio/prayer_fajr.mp3 all answered 404 on https://rafeeq-eg.pages.dev with
// the 404 page (1516 bytes), while the files were tracked in git at their real sizes (2,160,684 · 2,219,948 ·
// 284,343 · 48,945 bytes) and present in dist/. The cause was one word in the landing prune list: public/manifest.json
// has start_url "/" and scope "/", so the installed app runs on the public host, and the landing build deleted
// dist/audio after vite had copied it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const config = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
const pruneList = () => {
  const match = config.match(/const PRUNE_FROM_LANDING=\[([^\]]*)\]/)
  assert.ok(match, 'PRUNE_FROM_LANDING is not in vite.config.js any more')
  return match[1].split(',').map(part => part.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
}

test('the landing build keeps the adhan audio the installed app asks for', () => {
  const list = pruneList()
  assert.ok(!list.includes('audio'), 'audio is pruned from the landing build, so the adhan 404s on the host the app runs on')
  assert.ok(!list.some(entry => entry.startsWith('audio/')), 'a path inside audio/ is pruned')
})

test('the manifest is installed from the same host the audio lives on', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.json', import.meta.url), 'utf8'))
  assert.equal(manifest.start_url, '/')
  assert.equal(manifest.scope, '/')
  // The path the app builds the adhan URL from, pinned to the folder the landing now keeps.
  const prefs = readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8')
  assert.match(prefs, /export const ADHAN_DIR='\/audio\/adhan\/'/)
})
