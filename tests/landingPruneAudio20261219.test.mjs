// The landing build must not prune anything the installed app asks for at runtime.
//
// Measured 19 Dec 2026: /audio/adhan/ahmed_al_imadi.ogg, /audio/adhan/mishary_afasy_fajr.ogg,
// /audio/adhan/dua_after_adhan.ogg and /audio/prayer_fajr.mp3 all answered 404 on https://rafeeq-eg.pages.dev with
// the 404 page (1516 bytes), while the files were tracked in git at their real sizes (2,160,684 · 2,219,948 ·
// 284,343 · 48,945 bytes) and present in dist/. The cause was the landing prune list: public/manifest.json has
// start_url "/" and scope "/", so the installed app runs on the public host, and the landing build deleted dist/audio
// after vite had copied it. The same list was deleting the avatars, the rank badges, the product and brand logos and
// the open-data archive - every one of them asked for by a screen.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = rel => readFileSync(join(root, rel), 'utf8')

const pruneList = () => {
  const match = read('vite.config.js').match(/const PRUNE_FROM_LANDING=\[([^\]]*)\]/)
  assert.ok(match, 'PRUNE_FROM_LANDING is not in vite.config.js any more')
  return match[1].split(',').map(part => part.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
}

// Every path literal in src/ whose first segment is a real folder or file in public/: those are the paths a screen
// asks the host for, so none of them may be pruned.
function runtimePaths() {
  const found = new Set()
  const walk = dir => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`
      if (entry.isDirectory()) walk(rel)
      else if (/\.(js|jsx|mjs)$/.test(entry.name)) {
        for (const match of read(rel).matchAll(/['"`](\/[A-Za-z0-9._\-/]+)['"`]/g)) {
          const path = match[1]
          const first = path.split('/')[1]
          if (first && existsSync(join(root, 'public', first))) found.add(path)
        }
      }
    }
  }
  walk('src')
  return [...found]
}

const prunedBy = (list, path) => list.find(entry => path === '/' + entry || path.startsWith('/' + entry + '/') || (entry.endsWith('/') && path.startsWith('/' + entry)))

test('no path a screen asks for is pruned from the landing build', () => {
  const list = pruneList()
  const broken = runtimePaths().filter(path => prunedBy(list, path))
  assert.deepEqual(broken, [], `pruned but asked for by a screen: ${broken.join(', ')}`)
})

test('the adhan audio and the manifest that installs the app stay on the same host', () => {
  const list = pruneList()
  assert.ok(!list.some(entry => entry === 'audio' || entry.startsWith('audio/')), 'audio is pruned, so the adhan 404s')
  const manifest = JSON.parse(read('public/manifest.json'))
  assert.equal(manifest.start_url, '/')
  assert.equal(manifest.scope, '/')
  assert.match(read('src/utils/notificationPrefs.js'), /export const ADHAN_DIR='\/audio\/adhan\/'/)
})
